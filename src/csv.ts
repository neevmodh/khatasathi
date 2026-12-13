import type { EntryType } from './parser'

/** One ledger entry read back from a CSV file, in the same shape the app saves. */
export interface CsvRow {
  at: number
  name: string
  type: EntryType
  amount: number
  note: string
}

const HEADER = ['date', 'name', 'type', 'amount', 'note']

/**
 * Split CSV text into records of fields. Handles the quoting the export writes:
 * fields wrapped in "…", inner quotes doubled, and both LF and CRLF line ends.
 */
function records(text: string): string[][] {
  const src = text.replace(/^\uFEFF/, '')
  const out: string[][] = []
  let record: string[] = []
  let field = ''
  let quoted = false
  for (let i = 0; i < src.length; i++) {
    const c = src[i]
    if (quoted) {
      if (c !== '"') field += c
      else if (src[i + 1] === '"') {
        field += '"'
        i++
      } else quoted = false
      continue
    }
    if (c === '"') quoted = true
    else if (c === ',') {
      record.push(field)
      field = ''
    } else if (c === '\n') {
      record.push(field)
      out.push(record)
      record = []
      field = ''
    } else if (c !== '\r') field += c
  }
  if (field !== '' || record.length) {
    record.push(field)
    out.push(record)
  }
  return out.filter((r) => r.some((v) => v.trim() !== ''))
}

/** Money as written in a CSV cell: "1850", "1,850" or "₹1850" all read as 1850. */
function money(cell: string): number {
  const n = Number(cell.replace(/[^\d.-]/g, ''))
  return Number.isFinite(n) ? Math.round(n) : 0
}

/**
 * Read the CSV that "Download CSV" writes: `date,name,type,amount,note`.
 * Rows with no usable name, amount or date are skipped rather than guessed at,
 * so a half-edited file imports the rows it can and leaves the rest alone.
 */
export function parseCsv(text: string): CsvRow[] {
  const all = records(text)
  if (!all.length) return []
  const first = all[0].map((v) => v.trim().toLowerCase())
  const rows = HEADER.every((h, i) => first[i] === h) ? all.slice(1) : all
  const out: CsvRow[] = []
  for (const r of rows) {
    const [date = '', name = '', type = '', amount = '', note = ''] = r.map((v) => v.trim())
    const at = Date.parse(date)
    const kind = type.toLowerCase()
    const value = money(amount)
    if (!name || !value || !Number.isFinite(at)) continue
    if (kind !== 'credit' && kind !== 'payment') continue
    out.push({ at, name, type: kind, amount: value, note })
  }
  return out
}
