// Vercel serverless function: optional AI fallback for sentences the offline parser can't read.
// Set GEMINI_API_KEY in the Vercel project to turn it on. Without it, the app still works offline.

const PROMPT = `You read one spoken entry from an Indian kirana shop's credit ledger (khata).
The sentence may be Hindi, Gujarati, Hinglish or English, in any script, and may contain speech-recognition errors.
Return JSON only: {"name": string, "amount": number, "type": "credit" | "payment", "note": string}.
- "credit" means the shop gave goods on credit (udhaar, baki, le gaya, liya).
- "payment" means the customer paid money back (jama, diye, wapas, paid, UPI).
- amount is in rupees as a plain number. Convert number words ("dedh sau" = 150, "do hazaar" = 2000).
- name is the customer's name only, without honorifics like ko/ne/ji. If it matches one of the known names, return that exact spelling.
- note is the goods mentioned (e.g. "doodh, atta"), or "".`

export async function POST(req: Request): Promise<Response> {
  const key = process.env.GEMINI_API_KEY
  if (!key) return json({ error: 'AI not configured' }, 503)

  let body: { text?: string; knownNames?: string[] }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'bad json' }, 400)
  }
  const text = String(body.text ?? '').slice(0, 300)
  if (!text) return json({ error: 'empty' }, 400)
  const known = (body.knownNames ?? []).slice(0, 200).map(String)

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash'
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: `${PROMPT}\nKnown names: ${known.join(', ') || 'none'}\nSentence: ${text}` }],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', temperature: 0 },
      }),
    },
  )
  if (!r.ok) return json({ error: 'model error' }, 502)
  const data = await r.json()
  const out = data?.candidates?.[0]?.content?.parts?.[0]?.text
  try {
    const parsed = JSON.parse(out)
    return json(parsed, 200)
  } catch {
    return json({ error: 'unreadable model output' }, 502)
  }
}

function json(obj: unknown, status: number) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  })
}
