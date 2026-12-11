// Largest remainder: hasil integer yang jumlahnya persis = total
export function allocate(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!sum) return weights.map(() => 0);
  const exact = weights.map((w) => (total * w) / sum);
  const out = exact.map((x) => Math.floor(x + 1e-7));
  const rest = total - out.reduce((a, b) => a + b, 0);
  exact
    .map((x, i) => ({ i, r: Math.round((x - out[i]) * 1e6) }))
    .sort((a, b) => b.r - a.r || a.i - b.i)
    .slice(0, rest)
    .forEach(({ i }) => out[i]++);
  return out;
}

const check = (ok, msg) => { if (!ok) throw new Error(msg); };

function charge(c, base, label) {
  const value = Number(c?.value || 0);
  check(Number.isFinite(value) && value >= 0, `${label} tidak boleh negatif`);
  if (c?.type === 'percent') return Math.round((base * value) / 100);
  check(Number.isInteger(value), `${label} harus Rupiah bulat`);
  return value;
}

export function calculate({ participants = [], items = [], tax, service, discount }) {
  check(participants.length, 'Tambahkan minimal satu peserta');
  const ids = participants.map((p) => p.id);
  const raw = ids.map(() => 0);
  let subtotal = 0;
  for (const it of items) {
    const who = [...new Set(it.participantIds)];
    check(Number.isInteger(it.price) && it.price >= 0, `Harga ${it.name} tidak valid`);
    check(Number.isInteger(it.qty) && it.qty > 0, `Jumlah ${it.name} minimal 1`);
    check(who.length, `Pilih siapa yang makan ${it.name}`);
    check(who.every((id) => ids.includes(id)), `Peserta di ${it.name} tidak dikenal`);
    const amount = it.price * it.qty;
    subtotal += amount;
    who.forEach((id) => { raw[ids.indexOf(id)] += amount / who.length; });
  }
  check(subtotal > 0, 'Subtotal masih nol, isi item dulu');

  const taxTotal = charge(tax, subtotal, 'Pajak');
  const serviceTotal = charge(service, subtotal, 'Service');
  const discountTotal = charge(discount, subtotal, 'Diskon');
  const grandTotal = subtotal + taxTotal + serviceTotal - discountTotal;
  check(grandTotal >= 0, 'Diskon melebihi total tagihan');

  const subs = allocate(subtotal, raw);
  const taxes = allocate(taxTotal, raw);
  const services = allocate(serviceTotal, raw);
  const gross = subs.map((s, i) => s + taxes[i] + services[i]);
  // bobot gross (sebanding dgn subtotal) supaya tidak ada total minus
  const discounts = allocate(discountTotal, gross);

  return {
    subtotal, taxTotal, serviceTotal, discountTotal, grandTotal,
    people: participants.map((p, i) => ({
      ...p, subtotal: subs[i], tax: taxes[i], service: services[i],
      discount: discounts[i], total: gross[i] - discounts[i],
    })),
  };
}
