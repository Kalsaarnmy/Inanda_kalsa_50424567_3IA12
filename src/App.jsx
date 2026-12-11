import { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';

const rp = (n) => 'Rp' + n.toLocaleString('id-ID');
const uid = () => Date.now() + Math.random();
const CHARGES = [['tax', 'Pajak'], ['service', 'Service'], ['discount', 'Diskon']];
const emptyCharges = () => Object.fromEntries(CHARGES.map(([k]) => [k, { type: 'percent', value: '' }]));
const today = () => new Date().toLocaleDateString('en-CA');

async function api(url, method = 'GET', body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  }).catch(() => { throw new Error('Server tidak bisa dihubungi'); });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || 'Server tidak bisa dihubungi');
  return data;
}

export default function App() {
  const [title, setTitle] = useState('');
  const [people, setPeople] = useState([]);
  const [name, setName] = useState('');
  const [items, setItems] = useState([]);
  const [charges, setCharges] = useState(emptyCharges);
  const [billId, setBillId] = useState(null);
  const [info, setInfo] = useState({ place: '', date: today(), notes: '' });
  const [bills, setBills] = useState([]);
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // setiap perubahan input membuat hasil lama tidak berlaku
  const edit = (setter) => (v) => { setter(v); setResult(null); setError(''); };
  const changePeople = edit(setPeople);
  const changeItems = edit(setItems);
  const changeCharges = edit(setCharges);
  const patch = (id, data) => changeItems(items.map((i) => (i.id === id ? { ...i, ...data } : i)));

  function addPerson(e) {
    e.preventDefault();
    if (!name.trim()) return;
    changePeople([...people, { id: uid(), name: name.trim() }]);
    setName('');
  }

  function removePerson(id) {
    if (items.some((i) => i.participantIds.includes(id))) {
      return setError('Lepas dulu peserta ini dari item sebelum dihapus');
    }
    changePeople(people.filter((p) => p.id !== id));
  }

  const payload = () => ({
    title, ...info, participants: people,
    items: items.map((i) => ({ ...i, name: i.name || 'item', price: Number(i.price), qty: Number(i.qty) })),
    ...charges,
  });

  async function run(fn) {
    setError(''); setStatus('');
    try { await fn(); } catch (e) { setError(e.message); }
  }
  const refresh = async () => setBills(await api(`/api/bills?${new URLSearchParams({ q, from, to })}`));
  useEffect(() => { run(refresh); }, [q, from, to]);

  const submit = () => run(async () => setResult(await api('/api/calculate', 'POST', payload())));

  function fill(b) {
    setBillId(b?.id ?? null);
    setTitle(b?.title ?? '');
    setInfo({ place: b?.place ?? '', date: b?.date ?? today(), notes: b?.notes ?? '' });
    setPeople(b?.participants ?? []);
    setItems(b?.items ?? []);
    setCharges(b ? { tax: b.tax, service: b.service, discount: b.discount } : emptyCharges());
    setResult(null); setError(''); setStatus(''); setName('');
  }

  const open = (id) => run(async () => {
    const bill = await api(`/api/bills/${id}`);
    fill(bill);
    setResult(await api('/api/calculate', 'POST', bill));
  });

  const save = () => run(async () => {
    const { id } = await api(billId ? `/api/bills/${billId}` : '/api/bills', billId ? 'PUT' : 'POST', payload());
    await open(id);
    await refresh();
    setStatus('Bill tersimpan');
  });

  const remove = (b) => window.confirm(`Hapus bill "${b.title}"?`) && run(async () => {
    await api(`/api/bills/${b.id}`, 'DELETE');
    if (b.id === billId) fill(null);
    await refresh();
  });

  // rincian lengkap, dipakai untuk salin, bagikan, dan PDF
  const summary = () => [
    title || 'Split bill',
    [info.place, info.date].filter(Boolean).join(', '),
    '',
    ...result.people.flatMap((p) => [
      `${p.name}: ${rp(p.total)}`,
      ...items.filter((i) => i.participantIds.includes(p.id))
        .map((i) => `  - ${i.name || 'item'} (${i.qty} x ${rp(Number(i.price))}), dibagi ${i.participantIds.length}`),
      `  Subtotal ${rp(p.subtotal)}, pajak ${rp(p.tax)}, service ${rp(p.service)}, diskon ${rp(p.discount)}`,
    ]),
    '',
    `Total: ${rp(result.grandTotal)}`,
  ].join('\n');

  const copy = () => run(async () => {
    await navigator.clipboard.writeText(summary());
    setStatus('Ringkasan disalin');
  });

  const share = () => run(async () => {
    if (!navigator.share) {
      await navigator.clipboard.writeText(summary());
      return setStatus('Browser ini tidak mendukung bagikan, ringkasan disalin');
    }
    await navigator.share({ title: title || 'Split bill', text: summary() })
      .catch((e) => { if (e.name !== 'AbortError') throw e; });
  });

  function exportPdf() {
    const doc = new jsPDF();
    let y = 20;
    for (const line of doc.splitTextToSize(summary(), 180)) {
      if (y > 280) { doc.addPage(); y = 20; }
      doc.text(line, 15, y);
      y += 7;
    }
    doc.save(`${(title || 'split-bill').replace(/[^a-z0-9]+/gi, '-')}.pdf`);
  }

  return (
    <main>
      <section>
        <h1>SplitMate</h1>
        <input aria-label="Judul bill" placeholder="Judul bill, mis. Makan malam" value={title} onChange={(e) => setTitle(e.target.value)} />

        <div className="row">
          <input aria-label="Tempat" placeholder="Tempat (opsional)" value={info.place} onChange={(e) => setInfo({ ...info, place: e.target.value })} />
          <input aria-label="Tanggal" type="date" value={info.date} onChange={(e) => setInfo({ ...info, date: e.target.value })} />
        </div>
        <input aria-label="Catatan" placeholder="Catatan (opsional)" value={info.notes} onChange={(e) => setInfo({ ...info, notes: e.target.value })} />

        <h2>Siapa saja?</h2>
        <form className="row" onSubmit={addPerson}>
          <input aria-label="Nama peserta" placeholder="Nama" value={name} onChange={(e) => setName(e.target.value)} />
          <button>Tambah</button>
        </form>
        <div className="chips">
          {people.map((p) => (
            <span className="row" key={p.id}>
              <input aria-label="Ubah nama" className="num" value={p.name}
                onChange={(e) => changePeople(people.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x)))} />
              <button className="chip" aria-label={`Hapus ${p.name}`} onClick={() => removePerson(p.id)}>×</button>
            </span>
          ))}
        </div>

        <h2>Pesanan</h2>
        {items.map((it) => (
          <div className="item" key={it.id}>
            <div className="row">
              <input aria-label="Nama item" placeholder="Item" value={it.name} onChange={(e) => patch(it.id, { name: e.target.value })} />
              <input aria-label="Harga satuan" className="num" type="number" min="0" placeholder="Harga" value={it.price} onChange={(e) => patch(it.id, { price: e.target.value })} />
              <input aria-label="Jumlah" className="qty" type="number" min="1" value={it.qty} onChange={(e) => patch(it.id, { qty: e.target.value })} />
              <button className="chip" aria-label="Hapus item" onClick={() => changeItems(items.filter((x) => x.id !== it.id))}>×</button>
            </div>
            <div className="chips">
              {people.map((p) => {
                const on = it.participantIds.includes(p.id);
                return (
                  <button key={p.id} className={on ? 'chip on' : 'chip'} aria-pressed={on}
                    onClick={() => patch(it.id, { participantIds: on ? it.participantIds.filter((x) => x !== p.id) : [...it.participantIds, p.id] })}>
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <button onClick={() => changeItems([...items, { id: uid(), name: '', price: '', qty: 1, participantIds: [] }])}>Tambah item</button>

        <h2>Biaya dan diskon</h2>
        {CHARGES.map(([key, label]) => (
          <label className="row" key={key}>
            <span>{label}</span>
            <input className="num" type="number" min="0" value={charges[key].value}
              onChange={(e) => changeCharges({ ...charges, [key]: { ...charges[key], value: e.target.value } })} />
            <select value={charges[key].type} onChange={(e) => changeCharges({ ...charges, [key]: { ...charges[key], type: e.target.value } })}>
              <option value="percent">%</option>
              <option value="nominal">Rp</option>
            </select>
          </label>
        ))}
        <button className="primary" onClick={submit}>Hitung split</button>
        <button className="primary" onClick={save}>{billId ? 'Simpan perubahan' : 'Simpan bill'}</button>
        {status && <p role="status">{status}</p>}
        {error && <p role="alert">{error}</p>}

        <h2>Riwayat bill</h2>
        <div className="row">
          <input aria-label="Cari judul" placeholder="Cari judul" value={q} onChange={(e) => setQ(e.target.value)} />
          <button onClick={() => fill(null)}>Bill baru</button>
        </div>
        <div className="row">
          <input type="date" aria-label="Dari tanggal" value={from} onChange={(e) => setFrom(e.target.value)} />
          <input type="date" aria-label="Sampai tanggal" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        {!bills.length && <p>Belum ada bill.</p>}
        {bills.map((b) => (
          <div className="row line" key={b.id}>
            <span className="grow">{b.title} ({b.billDate.slice(0, 10)})</span>
            <button onClick={() => open(b.id)}>Buka</button>
            <button onClick={() => remove(b)}>Hapus</button>
          </div>
        ))}
      </section>

      <aside>
        <h2>{title || 'Struk patungan'}</h2>
        {!result && <p>Isi peserta dan pesanan, lalu tekan Hitung split.</p>}
        {result && (
          <>
            {result.people.map((p) => (
              <div className="person" key={p.id}>
                <div className="line"><b>{p.name}</b><b>{rp(p.total)}</b></div>
                {items.filter((i) => i.participantIds.includes(p.id)).map((i) => (
                  <small key={i.id}>{i.name || 'item'} ({i.qty}×){i.participantIds.length > 1 && `, dibagi ${i.participantIds.length}`}</small>
                ))}
                <small>Subtotal {rp(p.subtotal)}, pajak {rp(p.tax)}, service {rp(p.service)}, diskon {rp(p.discount)}</small>
              </div>
            ))}
            <div className="line"><b>Total</b><b>{rp(result.grandTotal)}</b></div>
            <div className="chips">
              <button onClick={copy}>Salin ringkasan</button>
              <button onClick={share}>Bagikan</button>
              <button onClick={exportPdf}>Unduh PDF</button>
            </div>
            {status && <p role="status">{status}</p>}
          </>
        )}
      </aside>
    </main>
  );
}
