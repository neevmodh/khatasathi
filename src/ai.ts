import type { ParsedEntry } from './parser'

// Asks the server-side model to read a sentence the offline parser was unsure about.
// Returns null when no model is configured or the call fails, so the app never depends on it.
export async function aiParse(text: string, knownNames: string[]): Promise<ParsedEntry | null> {
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 6000)
    const res = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, knownNames: knownNames.slice(0, 200) }),
      signal: ctrl.signal,
    })
    clearTimeout(timer)
    if (!res.ok) return null
    const j = await res.json()
    if (!j || typeof j.amount !== 'number' || !j.name) return null
    return {
      name: String(j.name),
      amount: Math.round(j.amount),
      type: j.type === 'payment' ? 'payment' : 'credit',
      note: String(j.note ?? ''),
      confidence: 0.9,
    }
  } catch {
    return null
  }
}
