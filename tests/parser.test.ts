import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseEntry, extractAmount } from '../src/parser.ts'

const known = ['Ramesh', 'Sunita Ben', 'Mahesh Patel', 'Ramesh Kaka']
const cases: [string, string, number, 'credit' | 'payment'][] = [
  ['Ramesh ko 250 udhaar', 'Ramesh', 250, 'credit'],
  ['ramesh ne 500 jama kiye', 'Ramesh', 500, 'payment'],
  ['Sunita ben 1,200 ka saaman le gayi', 'Sunita Ben', 1200, 'credit'],
  ['Mahesh ne do hazaar paanch sau wapas diye', 'Mahesh Patel', 2500, 'payment'],
  ['रमेश को ३५० रुपये उधार', 'Ramesh', 350, 'credit'],
  ['रमेश काका को 350 रुपये दूध उधार', 'Ramesh Kaka', 350, 'credit'],
  ['રમેશ ને ૧૦૦ જમા', 'Ramesh', 100, 'payment'],
  ['सुनील ने 200 जमा किए', 'सुनील', 200, 'payment'],
  ['કિરણ ને ૪૦૦ ઉધાર', 'કિરણ', 400, 'credit'],
  ['કિરણ 150 જમા', 'કિરણ', 150, 'payment'],
  ['Pooja dedh sau doodh udhaar', 'Pooja', 150, 'credit'],
  ['Arjun paid 1.5k on gpay', 'Arjun', 1500, 'payment'],
  ['Rameshko 80 rupaye', 'Ramesh', 80, 'credit'],
]
for (const [input, name, amount, type] of cases) {
  test(input, () => {
    const r = parseEntry(input, known)
    assert.ok(r)
    assert.equal(r.name, name)
    assert.equal(r.amount, amount)
    assert.equal(r.type, type)
  })
}
test('note picks items', () => assert.equal(parseEntry('Pooja 60 doodh udhaar')?.note, 'doodh'))
test('teen sau', () => assert.equal(extractAmount('teen sau').amount, 300))
test('hazaar alone', () => assert.equal(extractAmount('ek hazaar').amount, 1000))
import { toLatin } from '../src/parser.ts'
test('translit', () => {
  assert.equal(toLatin('रमेश'), 'ramesh')
  assert.equal(toLatin('સુનીતા'), 'sunita')
  assert.equal(toLatin('महेश पटेल'), 'mahesh patel')
})
test('saadhe/sava/paune', () => {
  assert.equal(extractAmount('साढ़े तीन सौ').amount, 350)
  assert.equal(extractAmount('sava do sau').amount, 225)
  assert.equal(extractAmount('paune do hazaar').amount, 1750)
  assert.equal(extractAmount('saadhe 3 sau').amount, 350)
  assert.equal(parseEntry('रमेश काका को साढ़े तीन सौ रुपये दूध उधार', ['Ramesh Kaka'])?.amount, 350)
})
