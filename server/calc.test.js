import test from 'node:test';
import assert from 'node:assert';
import { calculate } from './calc.js';

const participants = [{ id: 1, name: 'A' }, { id: 2, name: 'B' }];
const item = (price, participantIds, qty = 1) => ({ name: 'x', price, qty, participantIds });

test('contoh PRD 7.5', () => {
  const r = calculate({
    participants,
    items: [item(40000, [1]), item(50000, [2]), item(30000, [1, 2])],
    tax: { type: 'percent', value: 10 },
    service: { type: 'percent', value: 5 },
  });
  assert.deepStrictEqual(r.people.map((p) => p.total), [63250, 74750]);
  assert.strictEqual(r.grandTotal, 138000);
});

test('pecahan rupiah tetap pas', () => {
  const r = calculate({ participants: [...participants, { id: 3, name: 'C' }], items: [item(10000, [1, 2, 3])] });
  assert.deepStrictEqual(r.people.map((p) => p.total), [3334, 3333, 3333]);
});

test('peserta asing ditolak', () => {
  assert.throws(() => calculate({ participants, items: [item(1000, [9])] }));
});
