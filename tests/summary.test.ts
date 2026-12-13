import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dailySummary, startOfDay, type State, type Txn } from '../src/store.ts'

const DAY = 86_400_000
const HOUR = 3_600_000
// Any fixed moment: startOfDay normalises it, so the test does not depend on the timezone.
const today = startOfDay(Date.parse('2026-12-13T10:30:00'))
const yesterday = today - DAY

function txn(name: string, amount: number, type: Txn['type'], at: number): Txn {
  return { id: `${name}-${type}-${amount}-${at}`, name, amount, type, note: '', at, source: 'manual' }
}

function state(txns: Txn[]): State {
  const customers: State['customers'] = {}
  for (const t of txns) customers[t.name] = { name: t.name, phone: '' }
  return { txns, customers, settings: { shopName: 'Shree Ganesh Kirana', upiId: '', lang: 'hi' } }
}

test('empty day', () => {
  const s = dailySummary(state([]), today)
  assert.equal(s.day, today)
  assert.equal(s.credit, 0)
  assert.equal(s.payment, 0)
  assert.equal(s.count, 0)
  assert.deepEqual(s.topDue, [])
  assert.deepEqual(s.paid, [])
})

test('mixed day', () => {
  const s = state([
    txn('Mahesh Patel', 5000, 'credit', yesterday + 10 * HOUR),
    txn('Ramesh Kaka', 500, 'credit', today + 9 * HOUR),
    txn('Ramesh Kaka', 200, 'payment', today + 11 * HOUR),
    txn('Sunita Ben', 900, 'credit', today + 10 * HOUR),
    txn('Imran Bhai', 1200, 'credit', today + 12 * HOUR),
    txn('Pooja', 150, 'credit', today + 13 * HOUR),
    txn('Pooja', 50, 'payment', today + 14 * HOUR),
    // One millisecond before midnight yesterday: it belongs to the previous day.
    txn('Kiran', 60, 'credit', today - 1),
  ])
  const summary = dailySummary(s, today)
  assert.equal(summary.day, today)
  assert.equal(summary.credit, 2750) // 500 + 900 + 1200 + 150, without Kiran or Mahesh
  assert.equal(summary.payment, 250) // 200 + 50
  assert.equal(summary.count, 6)
  // Still due at close, biggest first: the 5000 from yesterday counts, it is still unpaid.
  assert.deepEqual(summary.topDue, [
    { name: 'Mahesh Patel', balance: 5000 },
    { name: 'Imran Bhai', balance: 1200 },
    { name: 'Sunita Ben', balance: 900 },
  ])
  assert.deepEqual(summary.paid, [
    { name: 'Ramesh Kaka', amount: 200 },
    { name: 'Pooja', amount: 50 },
  ])
})

test('a customer who settled in full is paid, not due', () => {
  const s = state([
    txn('Ramesh Kaka', 400, 'credit', today + 9 * HOUR),
    txn('Ramesh Kaka', 250, 'payment', today + 10 * HOUR),
    txn('Ramesh Kaka', 150, 'payment', today + 11 * HOUR),
    txn('Sunita Ben', 300, 'credit', today + 12 * HOUR),
  ])
  const summary = dailySummary(s, today)
  assert.equal(summary.credit, 700)
  assert.equal(summary.payment, 400)
  assert.equal(summary.count, 4)
  assert.deepEqual(summary.topDue, [{ name: 'Sunita Ben', balance: 300 }])
  // Both payments of the day are added up for one customer.
  assert.deepEqual(summary.paid, [{ name: 'Ramesh Kaka', amount: 400 }])
})
