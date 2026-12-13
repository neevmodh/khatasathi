import { useEffect, useState } from 'react'
import type { EntryType } from './parser'

export interface Txn {
  id: string
  name: string
  amount: number
  type: EntryType
  note: string
  at: number // epoch ms
  source: 'voice' | 'text' | 'manual'
}

export interface Customer {
  name: string
  phone: string
}

export interface Settings {
  shopName: string
  upiId: string
  lang: Lang
}

export type Lang = 'hi' | 'gu' | 'en'

export interface State {
  txns: Txn[]
  customers: Record<string, Customer>
  settings: Settings
}

const KEY = 'khatasathi:v1'

const EMPTY: State = {
  txns: [],
  customers: {},
  settings: { shopName: '', upiId: '', lang: 'hi' },
}

function load(): State {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return EMPTY
    const s = JSON.parse(raw) as State
    return { ...EMPTY, ...s, settings: { ...EMPTY.settings, ...s.settings } }
  } catch {
    return EMPTY
  }
}

let state: State = load()
const listeners = new Set<() => void>()

function commit(next: State) {
  state = next
  localStorage.setItem(KEY, JSON.stringify(state))
  listeners.forEach((l) => l())
}

export function useStore(): State {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  }, [])
  return state
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

export function addTxn(t: Omit<Txn, 'id' | 'at'> & { at?: number }): Txn {
  const txn: Txn = { ...t, id: uid(), at: t.at ?? Date.now() }
  const customers = { ...state.customers }
  if (!customers[t.name]) customers[t.name] = { name: t.name, phone: '' }
  commit({ ...state, txns: [txn, ...state.txns], customers })
  return txn
}

export function deleteTxn(id: string) {
  commit({ ...state, txns: state.txns.filter((t) => t.id !== id) })
}

/** What makes two entries the same entry, so an imported file can be added twice safely. */
function sameTxn(t: Pick<Txn, 'at' | 'name' | 'type' | 'amount' | 'note'>): string {
  return [t.at, t.name, t.type, t.amount, t.note].join('|')
}

/** Merge rows read from a CSV file into the ledger, skipping ones already saved.
    Returns how many entries were actually added. */
export function importTxns(rows: Omit<Txn, 'id' | 'source'>[]): number {
  const seen = new Set(state.txns.map(sameTxn))
  const customers = { ...state.customers }
  const added: Txn[] = []
  for (const r of rows) {
    const key = sameTxn(r)
    if (seen.has(key)) continue
    seen.add(key)
    added.push({ ...r, id: uid(), source: 'manual' })
    if (!customers[r.name]) customers[r.name] = { name: r.name, phone: '' }
  }
  if (!added.length) return 0
  const txns = [...added, ...state.txns].sort((a, b) => b.at - a.at)
  commit({ ...state, txns, customers })
  return added.length
}

export function setPhone(name: string, phone: string) {
  commit({
    ...state,
    customers: { ...state.customers, [name]: { ...(state.customers[name] ?? { name }), phone } },
  })
}

export function updateSettings(s: Partial<Settings>) {
  commit({ ...state, settings: { ...state.settings, ...s } })
}

export function replaceAll(next: State) {
  commit(next)
}

export function resetAll() {
  commit({ ...EMPTY, settings: state.settings })
}

export interface Balance {
  name: string
  phone: string
  balance: number
  lastPaymentAt: number | null
  firstDueAt: number | null
  lastActivityAt: number
  txCount: number
  daysDue: number
  priority: number
}

const DAY = 86_400_000

export function balances(s: State, now = Date.now()): Balance[] {
  const map = new Map<string, Balance>()
  const sorted = [...s.txns].sort((a, b) => a.at - b.at)
  for (const t of sorted) {
    let b = map.get(t.name)
    if (!b) {
      b = {
        name: t.name,
        phone: s.customers[t.name]?.phone ?? '',
        balance: 0,
        lastPaymentAt: null,
        firstDueAt: null,
        lastActivityAt: t.at,
        txCount: 0,
        daysDue: 0,
        priority: 0,
      }
      map.set(t.name, b)
    }
    const before = b.balance
    b.balance += t.type === 'credit' ? t.amount : -t.amount
    if (t.type === 'payment') b.lastPaymentAt = t.at
    if (before <= 0 && b.balance > 0) b.firstDueAt = t.at
    if (b.balance <= 0) b.firstDueAt = null
    b.lastActivityAt = t.at
    b.txCount++
  }
  for (const b of map.values()) {
    b.daysDue = b.firstDueAt ? Math.floor((now - b.firstDueAt) / DAY) : 0
    // Collect-first score: big dues that have been waiting longest come first.
    b.priority = b.balance > 0 ? b.balance * (1 + b.daysDue / 7) : 0
  }
  return [...map.values()].sort((a, b) => b.priority - a.priority || b.balance - a.balance)
}

export function startOfDay(t = Date.now()) {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function dailySeries(s: State, days = 7, now = Date.now()) {
  const start = startOfDay(now) - (days - 1) * DAY
  const out = Array.from({ length: days }, (_, i) => ({ day: start + i * DAY, credit: 0, payment: 0 }))
  for (const t of s.txns) {
    if (t.at < start) continue
    const i = Math.floor((startOfDay(t.at) - start) / DAY)
    if (out[i]) out[i][t.type] += t.amount
  }
  return out
}

export interface DailySummary {
  /** Start of the day the summary covers, epoch ms. */
  day: number
  /** Credit given that day. */
  credit: number
  /** Payments collected that day. */
  payment: number
  /** How many entries were written that day. */
  count: number
  /** The three biggest dues still open at the end of that day. */
  topDue: { name: string; balance: number }[]
  /** Everyone who paid something that day, biggest payment first. */
  paid: { name: string; amount: number }[]
}

/** The closing figures for one day: what went out on credit, what came in, who still owes. */
export function dailySummary(s: State, day: number): DailySummary {
  const start = startOfDay(day)
  const end = start + DAY
  let credit = 0
  let payment = 0
  let count = 0
  const paid = new Map<string, number>()
  for (const t of s.txns) {
    if (t.at < start || t.at >= end) continue
    count++
    if (t.type === 'credit') credit += t.amount
    else {
      payment += t.amount
      paid.set(t.name, (paid.get(t.name) ?? 0) + t.amount)
    }
  }
  // Balances as they stood when the shop closed, so the list matches the day being summarised.
  const topDue = balances({ ...s, txns: s.txns.filter((t) => t.at < end) }, end)
    .filter((b) => b.balance > 0)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 3)
    .map((b) => ({ name: b.name, balance: b.balance }))
  return {
    day: start,
    credit,
    payment,
    count,
    topDue,
    paid: [...paid].map(([name, amount]) => ({ name, amount })).sort((a, b) => b.amount - a.amount),
  }
}

export interface ItemRow {
  item: string
  count: number
  total: number
}

/** What the shop gives away on credit, read from the item notes. A note like "tel, dal"
    splits its amount across both items, so the item totals still add up to the credit given. */
export function topItems(s: State, limit = 5): ItemRow[] {
  const map = new Map<string, ItemRow>()
  for (const t of s.txns) {
    if (t.type !== 'credit') continue
    const parts = t.note
      .split(/[,/]/)
      .map((p) => p.trim())
      .filter(Boolean)
    if (!parts.length) continue
    const share = t.amount / parts.length
    for (const item of parts) {
      const key = item.toLowerCase()
      const row = map.get(key) ?? { item, count: 0, total: 0 }
      row.count++
      row.total += share
      map.set(key, row)
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total || b.count - a.count).slice(0, limit)
}

export function demoState(now = Date.now()): State {
  const d = (days: number, h = 10) => startOfDay(now) - days * DAY + h * 3_600_000
  const rows: [string, number, EntryType, string, number][] = [
    ['Ramesh Kaka', 1850, 'credit', 'rashan', 41],
    ['Ramesh Kaka', 500, 'payment', '', 26],
    ['Ramesh Kaka', 640, 'credit', 'tel, dal', 12],
    ['Sunita Ben', 320, 'credit', 'doodh', 9],
    ['Sunita Ben', 320, 'payment', '', 2],
    ['Sunita Ben', 180, 'credit', 'bread, eggs', 0],
    ['Imran Bhai', 2400, 'credit', 'gas cylinder', 33],
    ['Imran Bhai', 450, 'credit', 'atta', 15],
    ['Pooja', 150, 'credit', 'doodh', 4],
    ['Pooja', 90, 'credit', 'biscuit', 1],
    ['Mahesh Patel', 3200, 'credit', 'rashan', 20],
    ['Mahesh Patel', 2000, 'payment', '', 6],
    ['Kiran', 760, 'credit', 'masala, chai', 3],
    ['Arjun', 1200, 'credit', 'recharge', 8],
    ['Arjun', 1200, 'payment', '', 0],
  ]
  const txns: Txn[] = rows
    .map(([name, amount, type, note, ago], i) => ({
      id: uid(),
      name,
      amount,
      type,
      note,
      at: d(ago, 9 + (i % 9)),
      source: 'manual' as const,
    }))
    .sort((a, b) => b.at - a.at)
  const customers: Record<string, Customer> = {}
  const phones: Record<string, string> = {
    'Ramesh Kaka': '9876543210',
    'Imran Bhai': '9898012345',
    'Mahesh Patel': '9824011122',
  }
  for (const t of txns) customers[t.name] = { name: t.name, phone: phones[t.name] ?? '' }
  return {
    txns,
    customers,
    settings: { shopName: 'Shree Ganesh Kirana', upiId: 'shreeganesh@upi', lang: state.settings.lang },
  }
}
