import express from 'express';
import { PrismaClient } from '@prisma/client';
import { calculate } from './calc.js';

const db = new PrismaClient();
const app = express();
app.use(express.json());

const fail = (status, message) => Object.assign(new Error(message), { status });
const route = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ error: e.message });
    console.error(e);
    res.status(500).json({ error: 'Server atau database bermasalah, cek terminal' });
  }
};
const valid = (body) => {
  try { return calculate(body); } catch (e) { throw fail(400, e.message); }
};
const idOf = (req) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) throw fail(404, 'Bill tidak ditemukan');
  return id;
};

function billData(b) {
  if (!b.title?.trim()) throw fail(400, 'Judul bill wajib diisi');
  const date = new Date(b.date);
  if (Number.isNaN(date.getTime())) throw fail(400, 'Tanggal wajib diisi');
  const data = { title: b.title.trim(), place: b.place || null, notes: b.notes || null, billDate: date };
  for (const k of ['tax', 'service', 'discount']) {
    data[`${k}Type`] = b[k]?.type === 'nominal' ? 'nominal' : 'percent';
    data[`${k}Value`] = Number(b[k]?.value || 0);
  }
  return data;
}

// simpan peserta, item, assignment; id sementara dari frontend dipetakan ke id database
async function saveChildren(tx, billId, b) {
  const ids = new Map();
  for (const p of b.participants) {
    if (!p.name?.trim()) throw fail(400, 'Nama peserta tidak boleh kosong');
    const row = await tx.participant.create({ data: { billId, name: p.name.trim() } });
    ids.set(p.id, row.id);
  }
  for (const i of b.items) {
    await tx.item.create({
      data: {
        billId, name: i.name || 'item', price: i.price, qty: i.qty,
        assignments: { create: [...new Set(i.participantIds)].map((p) => ({ participantId: ids.get(p) })) },
      },
    });
  }
}

app.post('/api/calculate', route((req, res) => res.json(valid(req.body))));

app.get('/api/bills', route(async (req, res) => {
  res.json(await db.bill.findMany({
    where: {
      title: { contains: String(req.query.q || ''), mode: 'insensitive' },
      billDate: {
        gte: req.query.from ? new Date(req.query.from) : undefined,
        lte: req.query.to ? new Date(req.query.to) : undefined,
      },
    },
    orderBy: { createdAt: 'desc' },
    select: { id: true, title: true, billDate: true },
  }));
}));

app.get('/api/bills/:id', route(async (req, res) => {
  const b = await db.bill.findUnique({
    where: { id: idOf(req) },
    include: {
      participants: { orderBy: { id: 'asc' } },
      items: { orderBy: { id: 'asc' }, include: { assignments: true } },
    },
  });
  if (!b) throw fail(404, 'Bill tidak ditemukan');
  res.json({
    id: b.id, title: b.title, place: b.place || '', notes: b.notes || '',
    date: b.billDate.toISOString().slice(0, 10),
    participants: b.participants.map(({ id, name }) => ({ id, name })),
    items: b.items.map((i) => ({
      id: i.id, name: i.name, price: i.price, qty: i.qty,
      participantIds: i.assignments.map((a) => a.participantId),
    })),
    tax: { type: b.taxType, value: b.taxValue },
    service: { type: b.serviceType, value: b.serviceValue },
    discount: { type: b.discountType, value: b.discountValue },
  });
}));

app.post('/api/bills', route(async (req, res) => {
  valid(req.body);
  const data = billData(req.body);
  const bill = await db.$transaction(async (tx) => {
    const row = await tx.bill.create({ data });
    await saveChildren(tx, row.id, req.body);
    return row;
  });
  res.status(201).json({ id: bill.id });
}));

app.put('/api/bills/:id', route(async (req, res) => {
  const id = idOf(req);
  valid(req.body);
  const data = billData(req.body);
  await db.$transaction(async (tx) => {
    if (!(await tx.bill.findUnique({ where: { id } }))) throw fail(404, 'Bill tidak ditemukan');
    await tx.bill.update({ where: { id }, data });
    await tx.item.deleteMany({ where: { billId: id } });
    await tx.participant.deleteMany({ where: { billId: id } });
    await saveChildren(tx, id, req.body);
  });
  res.json({ id });
}));

app.delete('/api/bills/:id', route(async (req, res) => {
  const { count } = await db.bill.deleteMany({ where: { id: idOf(req) } });
  if (!count) throw fail(404, 'Bill tidak ditemukan');
  res.status(204).end();
}));

app.listen(3001, () => console.log('API di http://localhost:3001'));
