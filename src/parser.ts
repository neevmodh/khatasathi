// Turns a spoken or typed sentence into a ledger entry.
// Works fully offline: Hindi, Gujarati, Hinglish and English, in any script.

export type EntryType = 'credit' | 'payment'

export interface ParsedEntry {
  name: string
  amount: number
  type: EntryType
  note: string
  confidence: number // 0..1
}

const DEVANAGARI_DIGITS = '०१२३४५६७८९'
const GUJARATI_DIGITS = '૦૧૨૩૪૫૬૭૮૯'

export function normaliseDigits(s: string): string {
  return s.replace(/[०-९૦-૯]/g, (d) => {
    const i = DEVANAGARI_DIGITS.indexOf(d)
    return String(i >= 0 ? i : GUJARATI_DIGITS.indexOf(d))
  })
}

// Small number words, in roman, Devanagari and Gujarati spellings.
const UNITS: Record<string, number> = {}
const addWords = (n: number, ...words: string[]) => words.forEach((w) => (UNITS[w] = n))
addWords(1, 'one', 'ek', 'એક', 'एक')
addWords(2, 'two', 'do', 'be', 'બે', 'दो')
addWords(3, 'three', 'teen', 'tran', 'ત્રણ', 'तीन')
addWords(4, 'four', 'char', 'chaar', 'ચાર', 'चार')
addWords(5, 'five', 'paanch', 'panch', 'pach', 'પાંચ', 'पांच', 'पाँच')
addWords(6, 'six', 'chhe', 'chah', 'chhah', 'છ', 'छह', 'छः')
addWords(7, 'seven', 'saat', 'sat', 'સાત', 'सात')
addWords(8, 'eight', 'aath', 'aath', 'આઠ', 'आठ')
addWords(9, 'nine', 'nau', 'nav', 'નવ', 'नौ')
addWords(10, 'ten', 'das', 'dus', 'દસ', 'दस')
addWords(11, 'eleven', 'gyarah', 'agiyar', 'અગિયાર', 'ग्यारह')
addWords(12, 'twelve', 'barah', 'baar', 'બાર', 'बारह')
addWords(15, 'fifteen', 'pandrah', 'pandar', 'પંદર', 'पंद्रह')
addWords(20, 'twenty', 'bees', 'vees', 'વીસ', 'बीस')
addWords(25, 'twenty-five', 'pachchis', 'pachees', 'pachis', 'પચીસ', 'पच्चीस')
addWords(30, 'thirty', 'tees', 'tris', 'ત્રીસ', 'तीस')
addWords(40, 'forty', 'chalis', 'chaalis', 'ચાલીસ', 'चालीस')
addWords(50, 'fifty', 'pachas', 'pachaas', 'pachaas', 'પચાસ', 'पचास')
addWords(60, 'sixty', 'saath', 'sath', 'સાઠ', 'साठ')
addWords(70, 'seventy', 'sattar', 'sitter', 'સિત્તેર', 'सत्तर')
addWords(75, 'pachattar', 'પંચોતેર', 'पचहत्तर')
addWords(80, 'eighty', 'assi', 'ainshi', 'એંસી', 'अस्सी')
addWords(90, 'ninety', 'nabbe', 'navvu', 'નેવું', 'नब्बे')

const MULTIPLIERS: Record<string, number> = {}
const addMult = (n: number, ...words: string[]) => words.forEach((w) => (MULTIPLIERS[w] = n))
addMult(100, 'hundred', 'sau', 'so', 'સો', 'सौ')
addMult(1000, 'thousand', 'hazaar', 'hazar', 'hajar', 'k', 'હજાર', 'हज़ार', 'हजार')
addMult(100000, 'lakh', 'lac', 'lakh', 'લાખ', 'लाख')

const HALF: Record<string, number> = {
  dedh: 1.5, dedth: 1.5, 'डेढ़': 1.5, 'डेढ': 1.5, 'દોઢ': 1.5,
  dhai: 2.5, dhaai: 2.5, 'ढाई': 2.5, 'અઢી': 2.5,
}
// "saadhe teen sau" = 350, "sava do sau" = 225, "paune do sau" = 175: they adjust the next number.
const ADJUST: Record<string, number> = {
  saadhe: 0.5, sadhe: 0.5, saade: 0.5, sade: 0.5, 'साढ़े': 0.5, 'साढे': 0.5, 'સાડા': 0.5,
  sava: 0.25, savaa: 0.25, sawa: 0.25, 'सवा': 0.25, 'સવા': 0.25,
  paune: -0.25, pone: -0.25, 'पौने': -0.25, 'પોણા': -0.25,
}

// Words that mean the shopkeeper gave goods on credit.
const CREDIT_WORDS = [
  'udhaar', 'udhar', 'udhari', 'credit', 'baki', 'baaki', 'bakki', 'le gaya', 'le gayi', 'liya', 'lia',
  'saaman', 'saman', 'diya', 'dia', 'gave', 'given', 'owes', 'due',
  'उधार', 'बाकी', 'ले गया', 'ले गई', 'लिया', 'दिया', 'सामान',
  'ઉધાર', 'બાકી', 'લઈ ગયા', 'લીધું', 'લીધા', 'આપ્યું', 'આપ્યા',
]
// Words that mean the customer paid back.
const PAYMENT_WORDS = [
  'jama', 'jma', 'paid', 'pay', 'payment', 'received', 'wapas', 'vapas', 'chukaya', 'chuka', 'de gaya',
  'de gayi', 'diye', 'returned', 'cleared', 'mila', 'mile', 'upi', 'gpay', 'phonepe', 'paytm',
  'जमा', 'वापस', 'चुकाया', 'दे गया', 'दे गई', 'दिए', 'मिले', 'मिला',
  'જમા', 'પાછા', 'ચૂકવ્યા', 'આપી ગયા', 'મળ્યા', 'ભર્યા',
]

const STOPWORDS = new Set([
  'ko', 'ne', 'ka', 'ki', 'ke', 'se', 'ka', 'hai', 'he', 'tha', 'the', 'thi', 'aur', 'and', 'ne', 'rs',
  'rupaye', 'rupaiye', 'rupay', 'rupees', 'rupee', 'rupiya', 'rupiye', 'ru', 'inr', 'to', 'of', 'for',
  'by', 'from', 'a', 'an', 'is', 'has', 'have', 'bhai', 'ben', 'behen', 'ji', 'kaka', 'kaki', 'aaj', 'today',
  'abhi', 'now', 'ka', 'na', 'ne', 'nu', 'ni', 'no', 'thi', 'ma', 'paisa', 'paise', 'please', 'add',
  'को', 'ने', 'का', 'की', 'के', 'से', 'है', 'था', 'रुपये', 'रुपए', 'रूपये', 'रुपया', 'और', 'आज', 'भाई', 'जी',
  'ને', 'નો', 'ની', 'નું', 'થી', 'રૂપિયા', 'રૂ', 'આજે', 'ભાઈ', 'બેન', 'છે',
  'kiye', 'kiya', 'kie', 'kar', 'karo', 'on', 'via', 'in', 'through', 'cash', 'nakad', 'online',
  'किए', 'किये', 'किया', 'कर', 'नकद', 'કર્યા', 'કર્યું', 'રોકડા',
  'mein', 'me', 'wala', 'wale', 'wali', 'dukaan', 'customer', 'naam', 'name',
])

// Suffixes Indian speech engines glue onto names ("rameshko", "રમેશને").
const NAME_SUFFIXES = ['ko', 'ne', 'bhai', 'ben', 'को', 'ने', 'ને', 'ભાઈ', 'બેન']

// Items people say alongside the amount; kept as the note.
const ITEM_WORDS = [
  'doodh', 'dudh', 'milk', 'atta', 'aata', 'chawal', 'rice', 'dal', 'daal', 'tel', 'oil', 'sugar', 'cheeni',
  'chini', 'sabzi', 'sabji', 'masala', 'soap', 'sabun', 'biscuit', 'bread', 'eggs', 'ande', 'anda', 'chai',
  'patti', 'namak', 'ghee', 'paneer', 'cylinder', 'gas', 'recharge', 'kirana', 'rashan', 'ration',
  'दूध', 'आटा', 'चावल', 'दाल', 'तेल', 'चीनी', 'सब्ज़ी', 'सब्जी', 'मसाला', 'साबुन', 'राशन', 'घी',
  'દૂધ', 'લોટ', 'ચોખા', 'દાળ', 'તેલ', 'ખાંડ', 'શાક', 'મસાલો', 'સાબુ', 'ઘી', 'રાશન',
]

function tokenize(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/₹/g, ' ₹ ')
    .replace(/(\d)([a-zA-Zऀ-૿])/g, '$1 $2')
    .replace(/([a-zA-Zऀ-૿])(\d)/g, '$1 $2')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/[,!?;:"'()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

// Reads the amount: digits ("250", "1,200", "1.5k") or spoken words ("dedh sau", "do hazaar paanch sau").
export function extractAmount(text: string): { amount: number; used: Set<number> } {
  const clean = normaliseDigits(text).replace(/(\d),(\d)/g, '$1$2')
  const tokens = tokenize(clean)
  const used = new Set<number>()
  let best = 0

  // Pass 1: numeric tokens, possibly followed by a multiplier ("2 hazaar", "1.5k").
  for (let i = 0; i < tokens.length; i++) {
    const m = tokens[i].match(/^(\d+(?:\.\d+)?)(k)?$/)
    if (!m) continue
    let v = parseFloat(m[1])
    used.add(i)
    const prev = tokens[i - 1]
    if (prev && prev in ADJUST && v < 100) {
      v += ADJUST[prev]
      used.add(i - 1)
    }
    if (m[2]) v *= 1000
    const next = tokens[i + 1]
    if (next && MULTIPLIERS[next]) {
      v *= MULTIPLIERS[next]
      used.add(i + 1)
    }
    if (v > best) best = v
  }
  if (best > 0) return { amount: Math.round(best), used }

  // Pass 2: number words.
  let total = 0
  let current = 0
  let seen = false
  let adjust = 0
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t in ADJUST) {
      adjust = ADJUST[t]
      used.add(i)
    } else if (t in HALF) {
      current += HALF[t]
      seen = true
      used.add(i)
    } else if (t in UNITS) {
      current += UNITS[t] + adjust
      adjust = 0
      seen = true
      used.add(i)
    } else if (t in MULTIPLIERS && (seen || current > 0)) {
      const mult = MULTIPLIERS[t]
      if (mult >= 1000) {
        total += (current || 1) * mult
        current = 0
      } else {
        current = (current || 1) * mult
      }
      used.add(i)
    } else if (t in MULTIPLIERS && !seen && t !== 'k' && t !== 'so') {
      // "sau rupaye" = 100, "hazaar" = 1000
      total += MULTIPLIERS[t]
      seen = true
      used.add(i)
    }
  }
  return { amount: Math.round(total + current), used }
}

function containsAny(haystack: string, words: string[]): number {
  let hits = 0
  for (const w of words) {
    if (w.includes(' ')) {
      if (haystack.includes(w)) hits += 2
    } else if (new RegExp(`(^|[\\s])${escapeRe(w)}($|[\\s])`, 'u').test(haystack)) {
      hits += 1
    }
  }
  return hits
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripSuffix(word: string): string {
  for (const suf of NAME_SUFFIXES) {
    if (word.length > suf.length + 2 && word.endsWith(suf)) return word.slice(0, -suf.length)
  }
  return word
}

export function titleCase(s: string): string {
  return s.replace(/(^|\s)([a-z])/g, (_, a, b) => a + b.toUpperCase())
}

export function parseEntry(input: string, knownNames: string[] = []): ParsedEntry | null {
  const text = normaliseDigits(input.trim())
  if (!text) return null
  const lower = ' ' + tokenize(text).join(' ') + ' '

  const { amount, used } = extractAmount(text)
  const creditHits = containsAny(lower, CREDIT_WORDS)
  const paymentHits = containsAny(lower, PAYMENT_WORDS)
  // "de gaya"/"diye" are payments, but "diya" alone is credit; multi-word matches weigh double.
  const type: EntryType = paymentHits > creditHits ? 'payment' : 'credit'

  const tokens = tokenize(text)
  const allTypeWords = new Set(
    [...CREDIT_WORDS, ...PAYMENT_WORDS].flatMap((w) => w.split(' ')),
  )
  const notes: string[] = []
  const nameParts: string[] = []
  tokens.forEach((t, i) => {
    if (used.has(i) || t === '₹') return
    if (/^\d/.test(t)) return
    if (ITEM_WORDS.includes(t)) {
      notes.push(t)
      return
    }
    if (allTypeWords.has(t) || STOPWORDS.has(t) || t in UNITS || t in MULTIPLIERS || t in HALF || t in ADJUST) return
    nameParts.push(stripSuffix(t))
  })

  // Names come first in Indian speech ("Ramesh ko..."), so keep at most the first two words.
  let name = titleCase(nameParts.slice(0, 2).join(' '))
  const match = matchKnownName(name, knownNames)
  if (match) name = match

  let confidence = 0.4
  if (amount > 0) confidence += 0.3
  if (name) confidence += 0.15
  if (creditHits || paymentHits) confidence += 0.1
  if (match) confidence += 0.05

  if (!amount && !name) return null
  return { name, amount, type, note: notes.join(', '), confidence: Math.min(1, confidence) }
}

// Fuzzy match so "Rames" or "ramesh bhai" finds the saved "Ramesh".
export function matchKnownName(name: string, known: string[]): string | null {
  if (!name) return null
  const n = simplify(name)
  let best: string | null = null
  let bestScore = 0
  for (const k of known) {
    const s = simplify(k)
    if (s === n) return k
    const first = s.split(' ')[0]
    const score =
      s.startsWith(n) || n.startsWith(s) || n.split(' ')[0] === first
        ? 0.9
        : 1 - levenshtein(n, s) / Math.max(n.length, s.length)
    if (score > bestScore) {
      bestScore = score
      best = k
    }
  }
  return bestScore >= 0.75 ? best : null
}

// Rough Devanagari/Gujarati → Latin, so "रमेश" and "રમેશ" both match a saved "Ramesh".
const CONS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'f', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
}
const VOWELS: Record<string, string> = {
  'अ': 'a', 'आ': 'a', 'इ': 'i', 'ई': 'i', 'उ': 'u', 'ऊ': 'u', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
}
const SIGNS: Record<string, string> = {
  'ा': 'a', 'ि': 'i', 'ी': 'i', 'ु': 'u', 'ू': 'u', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॉ': 'o',
}

export function toLatin(input: string): string {
  // Gujarati sits 0x180 above Devanagari with the same layout.
  const s = [...input]
    .map((c) => {
      const cp = c.codePointAt(0)!
      return cp >= 0x0a80 && cp <= 0x0aff ? String.fromCodePoint(cp - 0x180) : c
    })
    .join('')
  let out = ''
  const chars = [...s]
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i]
    const next = chars[i + 1]
    if (CONS[c]) {
      out += CONS[c]
      if (next && SIGNS[next]) {
        out += SIGNS[next]
        i++
      } else if (next === '्') {
        i++
      } else if (next && (CONS[next] || next === 'ं' || next === '़')) {
        out += 'a'
      } else if (next && /[\u0900-\u097f]/.test(next) && !/\s/.test(next)) {
        out += 'a'
      }
      // word-final consonant: inherent "a" is dropped (schwa deletion)
    } else if (VOWELS[c]) out += VOWELS[c]
    else if (c === 'ं' || c === 'ँ') out += 'n'
    else if (c === '़' || c === 'ः') continue
    else out += c
  }
  return out
}

// Collapses spelling variants ("Suresh"/"Sures", "Mahesh"/"Maheshh", "aa"/"a").
function simplify(s: string) {
  return toLatin(s)
    .toLowerCase()
    .replace(/(.)\1+/g, '$1')
    .replace(/sh/g, 's')
    .replace(/[^a-zऀ-૿ ]/g, '')
    .trim()
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      )
  return dp[a.length][b.length]
}
