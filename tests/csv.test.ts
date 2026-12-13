import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseCsv } from '../src/csv.ts'

test('reads the file that Download CSV writes', () => {
  const csv = [
    'date,name,type,amount,note',
    '"2026-12-13T04:30:00.000Z","Ramesh Kaka","credit","1850","rashan"',
    '"2026-12-12T04:30:00.000Z","Sunita Ben","payment","320",""',
  ].join('\n')
  assert.deepEqual(parseCsv(csv), [
    { at: Date.parse('2026-12-13T04:30:00.000Z'), name: 'Ramesh Kaka', type: 'credit', amount: 1850, note: 'rashan' },
    { at: Date.parse('2026-12-12T04:30:00.000Z'), name: 'Sunita Ben', type: 'payment', amount: 320, note: '' },
  ])
})

test('keeps commas and quotes that sit inside a quoted field', () => {
  const csv = 'date,name,type,amount,note\n"2026-12-13T04:30:00.000Z","Imran Bhai","credit","2400","tel, dal, ""taza"""'
  const [row] = parseCsv(csv)
  assert.equal(row.note, 'tel, dal, "taza"')
  assert.equal(row.amount, 2400)
})

test('takes a file with CRLF line ends, a BOM and no header', () => {
  const csv = '\uFEFF"2026-12-13T04:30:00.000Z","Pooja","credit","150","doodh"\r\n"2026-12-12T04:30:00.000Z","Kiran","payment","760",""\r\n'
  const rows = parseCsv(csv)
  assert.equal(rows.length, 2)
  assert.deepEqual(rows.map((r) => r.name), ['Pooja', 'Kiran'])
  assert.equal(rows[1].type, 'payment')
})

test('skips a row it cannot trust instead of guessing', () => {
  const csv = [
    'date,name,type,amount,note',
    '"2026-12-13T04:30:00.000Z","Arjun","credit","1200","recharge"',
    '"not a date","Mahesh","credit","300","atta"',
    '"2026-12-13T04:30:00.000Z","","credit","300","atta"',
    '"2026-12-13T04:30:00.000Z","Mahesh","udhaar","300","atta"',
    '"2026-12-13T04:30:00.000Z","Mahesh","credit","0","atta"',
  ].join('\n')
  const rows = parseCsv(csv)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].name, 'Arjun')
})

test('an empty file adds nothing', () => {
  assert.deepEqual(parseCsv(''), [])
  assert.deepEqual(parseCsv('date,name,type,amount,note\n'), [])
})
