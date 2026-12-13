import type { DailySummary, Lang } from './store'

const STR = {
  tagline: {
    hi: 'बोलिए, खाता लिख जाएगा',
    gu: 'બોલો, ખાતું લખાઈ જશે',
    en: 'Speak it. The khata writes itself.',
  },
  totalDue: { hi: 'कुल बाकी', gu: 'કુલ બાકી', en: 'Total due' },
  givenToday: { hi: 'आज उधार', gu: 'આજે ઉધાર', en: 'Credit today' },
  collectedToday: { hi: 'आज जमा', gu: 'આજે જમા', en: 'Collected today' },
  tapToSpeak: { hi: 'बोलने के लिए दबाएँ', gu: 'બોલવા માટે દબાવો', en: 'Tap and speak' },
  listening: { hi: 'सुन रहा हूँ…', gu: 'સાંભળું છું…', en: 'Listening…' },
  example: {
    hi: '“रमेश को 250 उधार” या “सुनीता ने 500 जमा किए”',
    gu: '“રમેશ ને 250 ઉધાર” અથવા “સુનીતા 500 જમા”',
    en: '“Ramesh 250 udhaar” or “Sunita paid 500”',
  },
  orType: {
    hi: 'यहाँ लिखें: “रमेश को 250 उधार”',
    gu: 'અહીં લખો: “રમેશ ને 250 ઉધાર”',
    en: 'Type it: “Ramesh 250 udhaar”',
  },
  send: { hi: 'भेजें', gu: 'મોકલો', en: 'Send' },
  credit: { hi: 'उधार', gu: 'ઉધાર', en: 'Credit' },
  payment: { hi: 'जमा', gu: 'જમા', en: 'Paid' },
  save: { hi: 'सेव करें', gu: 'સેવ કરો', en: 'Save' },
  cancel: { hi: 'रद्द', gu: 'રદ', en: 'Cancel' },
  name: { hi: 'नाम', gu: 'નામ', en: 'Name' },
  amount: { hi: 'रकम', gu: 'રકમ', en: 'Amount' },
  note: { hi: 'सामान (वैकल्पिक)', gu: 'સામાન (વૈકલ્પિક)', en: 'Item (optional)' },
  recent: { hi: 'हाल की एंट्री', gu: 'તાજેતરની એન્ટ્રી', en: 'Recent entries' },
  collectFirst: { hi: 'पहले इनसे वसूलें', gu: 'પહેલાં આમની પાસેથી વસૂલો', en: 'Collect from these first' },
  customers: { hi: 'ग्राहक', gu: 'ગ્રાહકો', en: 'Customers' },
  home: { hi: 'खाता', gu: 'ખાતું', en: 'Khata' },
  insights: { hi: 'हिसाब', gu: 'હિસાબ', en: 'Insights' },
  settings: { hi: 'सेटिंग', gu: 'સેટિંગ', en: 'Settings' },
  remind: { hi: 'WhatsApp याद दिलाएँ', gu: 'WhatsApp યાદ અપાવો', en: 'WhatsApp reminder' },
  daysDue: { hi: 'दिन से बाकी', gu: 'દિવસથી બાકી', en: 'days due' },
  settled: { hi: 'हिसाब साफ़', gu: 'હિસાબ ચોખ્ખો', en: 'Settled' },
  empty: {
    hi: 'अभी कोई एंट्री नहीं। माइक दबाकर पहली एंट्री बोलिए।',
    gu: 'હજી કોઈ એન્ટ્રી નથી. માઇક દબાવીને પહેલી એન્ટ્રી બોલો.',
    en: 'No entries yet. Tap the mic and say your first one.',
  },
  loadDemo: { hi: 'डेमो दुकान देखें', gu: 'ડેમો દુકાન જુઓ', en: 'Try a demo shop' },
  undo: { hi: 'वापस लें', gu: 'પાછું લો', en: 'Undo' },
  savedAs: { hi: 'सेव हुआ', gu: 'સેવ થયું', en: 'Saved' },
  noSpeech: {
    hi: 'इस ब्राउज़र में आवाज़ पहचान नहीं है। नीचे लिखकर डालें।',
    gu: 'આ બ્રાઉઝરમાં અવાજ ઓળખ નથી. નીચે લખીને નાખો.',
    en: 'Voice input is not available in this browser. Type the entry below.',
  },
  didntCatch: {
    hi: 'समझ नहीं आया, नाम और रकम फिर से बोलिए।',
    gu: 'સમજાયું નહીં, નામ અને રકમ ફરી બોલો.',
    en: "Didn't catch that. Say the name and the amount again.",
  },
  search: { hi: 'ग्राहक खोजें', gu: 'ગ્રાહક શોધો', en: 'Search customers' },
  filterAll: { hi: 'सभी', gu: 'બધા', en: 'All' },
  filterDue: { hi: 'बाकी', gu: 'બાકી', en: 'Due' },
  noMatch: {
    hi: 'इस फ़िल्टर में कोई ग्राहक नहीं।',
    gu: 'આ ફિલ્ટરમાં કોઈ ગ્રાહક નથી.',
    en: 'No customers in this filter.',
  },
  sortBy: { hi: 'क्रम', gu: 'ક્રમ', en: 'Sort' },
  sortCollect: { hi: 'पहले वसूलें', gu: 'પહેલાં વસૂલો', en: 'Collect first' },
  sortHighest: { hi: 'सबसे ज़्यादा बाकी', gu: 'સૌથી વધુ બાકી', en: 'Highest due' },
  sortAz: { hi: 'अ–ह', gu: 'અ–હ', en: 'A–Z' },
  lastActivity: { hi: 'अंतिम लेन-देन', gu: 'છેલ્લો વ્યવહાર', en: 'Last activity' },
  phone: { hi: 'मोबाइल नंबर', gu: 'મોબાઇલ નંબર', en: 'Mobile number' },
  history: { hi: 'लेन-देन', gu: 'લેવડ-દેવડ', en: 'History' },
  balance: { hi: 'बाकी', gu: 'બાકી', en: 'Balance' },
  settleAll: { hi: 'पूरा जमा', gu: 'પૂરું જમા', en: 'Mark fully paid' },
  addEntry: { hi: 'नई एंट्री जोड़ें', gu: 'નવી એન્ટ્રી ઉમેરો', en: 'Add an entry' },
  add: { hi: 'जोड़ें', gu: 'ઉમેરો', en: 'Add' },
  back: { hi: 'वापस', gu: 'પાછા', en: 'Back' },
  last7: { hi: 'पिछले 7 दिन', gu: 'છેલ્લા 7 દિવસ', en: 'Last 7 days' },
  recovery: { hi: 'वसूली दर', gu: 'વસૂલી દર', en: 'Recovery rate' },
  oldDues: { hi: '30+ दिन पुराना बाकी', gu: '30+ દિવસ જૂનું બાકી', en: 'Dues older than 30 days' },
  todaySummary: { hi: 'आज का हिसाब', gu: 'આજનો હિસાબ', en: "Today's summary" },
  entries: { hi: 'एंट्री', gu: 'એન્ટ્રી', en: 'Entries' },
  topDue: { hi: 'सबसे ज़्यादा बाकी', gu: 'સૌથી વધુ બાકી', en: 'Top dues' },
  paidToday: { hi: 'आज भरा', gu: 'આજે ભર્યું', en: 'Paid today' },
  shareWhatsApp: { hi: 'WhatsApp पर भेजें', gu: 'WhatsApp પર મોકલો', en: 'Share on WhatsApp' },
  copy: { hi: 'कॉपी करें', gu: 'કોપી કરો', en: 'Copy' },
  copied: { hi: 'कॉपी हो गया', gu: 'કોપી થયું', en: 'Copied' },
  topItems: { hi: 'सबसे ज़्यादा उधार वाला सामान', gu: 'સૌથી વધુ ઉધારનો સામાન', en: 'Top items on credit' },
  times: { hi: 'बार', gu: 'વાર', en: 'times' },
  timeOnce: { hi: 'बार', gu: 'વાર', en: 'time' },
  insightsEmpty: { hi: 'अभी जोड़ने के लिए कुछ नहीं है।', gu: 'હજી ગણવા જેવું કંઈ નથી.', en: 'Nothing to add up yet.' },
  insightsEmptyHint: {
    hi: 'पहली एंट्री बोलिए — फिर यहाँ पिछले 7 दिन, वसूली दर और सबसे ज़्यादा उधार वाला सामान दिखेगा।',
    gu: 'પહેલી એન્ટ્રી બોલો — પછી અહીં છેલ્લા 7 દિવસ, વસૂલી દર અને સૌથી વધુ ઉધારનો સામાન દેખાશે.',
    en: 'Say your first entry and this page fills up with your last 7 days, your recovery rate and the items that go out on credit.',
  },
  shopName: { hi: 'दुकान का नाम', gu: 'દુકાનનું નામ', en: 'Shop name' },
  upi: { hi: 'आपकी UPI ID', gu: 'તમારી UPI ID', en: 'Your UPI ID' },
  upiHint: {
    hi: 'यही ID WhatsApp याद दिलाने और UPI QR में जाती है। खाली छोड़ें तो सिर्फ़ नाम से याद आएगा।',
    gu: 'આ જ ID WhatsApp યાદ અપાવવા અને UPI QR માં જાય છે. ખાલી રાખો તો ફક્ત નામથી યાદ આવશે.',
    en: 'This ID goes into the WhatsApp reminder and the UPI QR. Leave it empty and only the name is used.',
  },
  sectionShop: { hi: 'दुकान', gu: 'દુકાન', en: 'Shop' },
  sectionData: { hi: 'डेटा', gu: 'ડેટા', en: 'Data' },
  sectionAbout: { hi: 'ऐप के बारे में', gu: 'એપ વિશે', en: 'About' },
  installApp: { hi: 'ऐप इंस्टॉल करें', gu: 'એપ ઇન્સ્ટોલ કરો', en: 'Install app' },
  aboutApp: {
    hi: 'खातासाथी 1.0 · आवाज़ से उधार खाता, किराना दुकानों के लिए। सारा हिसाब आपके फ़ोन में ही रहता है।',
    gu: 'ખાતાસાથી 1.0 · અવાજથી ઉધાર ખાતું, કરિયાણાની દુકાનો માટે. બધો હિસાબ તમારા ફોનમાં જ રહે છે.',
    en: 'KhataSathi 1.0 · a voice-first udhaar ledger for kirana shops. Every entry stays on your phone.',
  },
  language: { hi: 'भाषा', gu: 'ભાષા', en: 'Language' },
  sections: { hi: 'अनुभाग', gu: 'વિભાગો', en: 'Sections' },
  exportCsv: { hi: 'CSV डाउनलोड', gu: 'CSV ડાઉનલોડ', en: 'Download CSV' },
  importCsv: { hi: 'CSV इम्पोर्ट', gu: 'CSV ઇમ્પોર્ટ', en: 'Import CSV' },
  clearAll: { hi: 'सब मिटाएँ', gu: 'બધું ભૂંસો', en: 'Erase all data' },
  offline: {
    hi: 'सारा डेटा सिर्फ़ इसी फ़ोन में रहता है। इंटरनेट के बिना भी चलता है।',
    gu: 'બધો ડેટા ફક્ત આ ફોનમાં રહે છે. ઇન્ટરનેટ વગર પણ ચાલે છે.',
    en: 'All data stays on this phone. Works without internet.',
  },
  aiHelped: { hi: 'AI ने समझा', gu: 'AI એ સમજ્યું', en: 'Understood by AI' },
  scanToPay: { hi: 'UPI से भरने के लिए स्कैन करें ·', gu: 'UPI થી ભરવા સ્કેન કરો ·', en: 'Scan with any UPI app to pay' },
  checkName: { hi: 'नाम जाँच लें', gu: 'નામ તપાસો', en: 'Check the name' },
  today: { hi: 'आज', gu: 'આજે', en: 'Today' },
  yesterday: { hi: 'कल', gu: 'ગઈકાલે', en: 'Yesterday' },
} as const

export type Key = keyof typeof STR

export function t(lang: Lang, key: Key): string {
  return STR[key][lang]
}

export const speechLang: Record<Lang, string> = { hi: 'hi-IN', gu: 'gu-IN', en: 'en-IN' }

export function rupees(n: number): string {
  return '₹' + Math.round(n).toLocaleString('en-IN')
}

/** How many customers currently owe money, e.g. "12 customers owe". */
export function customersOwe(lang: Lang, n: number): string {
  if (lang === 'hi') return `${n} ग्राहक बाकी`
  if (lang === 'gu') return `${n} ગ્રાહક બાકી`
  return n === 1 ? '1 customer owes' : `${n} customers owe`
}

/** What an import added, so the shopkeeper can see the file landed. */
export function importedRows(lang: Lang, n: number): string {
  if (n === 0) {
    return {
      hi: 'इस फ़ाइल की सभी एंट्री पहले से खाते में हैं — कुछ नहीं जोड़ा गया।',
      gu: 'આ ફાઇલની બધી એન્ટ્રી પહેલેથી ખાતામાં છે — કંઈ ઉમેરાયું નથી.',
      en: 'Every row in that file is already in the khata, so nothing was added.',
    }[lang]
  }
  return {
    hi: `✓ ${n} एंट्री जुड़ गईं।`,
    gu: `✓ ${n} એન્ટ્રી ઉમેરાઈ ગઈ.`,
    en: `✓ ${n} ${n === 1 ? 'entry' : 'entries'} added.`,
  }[lang]
}

export function reminderText(
  lang: Lang,
  name: string,
  amount: number,
  shop: string,
  upiId: string,
): string {
  const shopName = shop || 'हमारी दुकान'
  const amt = rupees(amount)
  const lines: Record<Lang, string[]> = {
    hi: [
      `नमस्ते ${name} जी 🙏`,
      `${shopName} में आपका ${amt} बाकी है।`,
      upiId ? `UPI से अभी भरें: ${upiId}` : 'सुविधा अनुसार चुका दें।',
      'धन्यवाद!',
    ],
    gu: [
      `નમસ્તે ${name} 🙏`,
      `${shop || 'અમારી દુકાન'} માં તમારા ${amt} બાકી છે.`,
      upiId ? `UPI થી હમણાં ભરો: ${upiId}` : 'સગવડ મુજબ ચૂકવી દેજો.',
      'આભાર!',
    ],
    en: [
      `Hello ${name} 🙏`,
      `Your balance at ${shop || 'our shop'} is ${amt}.`,
      upiId ? `Pay by UPI: ${upiId}` : 'Please clear it when convenient.',
      'Thank you!',
    ],
  }
  return lines[lang].filter(Boolean).join('\n')
}

export function whatsappUrl(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, '')
  const num = digits.length === 10 ? '91' + digits : digits
  return `https://wa.me/${num}?text=${encodeURIComponent(text)}`
}

/** A short closing note for the day, ready to drop into a WhatsApp group at night. */
export function summaryText(lang: Lang, summary: DailySummary, shopName: string): string {
  const shop = shopName.trim() || { hi: 'हमारी दुकान', gu: 'અમારી દુકાન', en: 'our shop' }[lang]
  // Hindi and Gujarati put a possessive after the date, so they need the full month name.
  const date = new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, {
    day: 'numeric',
    month: lang === 'en' ? 'short' : 'long',
  }).format(summary.day)
  const dues = summary.topDue.map((d) => `${d.name} ${rupees(d.balance)}`).join(', ')
  const paid = summary.paid.map((p) => `${p.name} ${rupees(p.amount)}`).join(', ')
  const lines: Record<Lang, (string | false)[]> = {
    hi: [
      `📒 ${shop} · ${date} का हिसाब`,
      `उधार दिया: ${rupees(summary.credit)}`,
      `जमा हुआ: ${rupees(summary.payment)}`,
      `कुल ${summary.count} एंट्री`,
      dues ? `सबसे ज़्यादा बाकी: ${dues}` : 'कोई बाकी नहीं 🎉',
      !!paid && `आज भरा: ${paid}`,
      'धन्यवाद 🙏',
    ],
    gu: [
      `📒 ${shop} · ${date}નો હિસાબ`,
      `ઉધાર આપ્યું: ${rupees(summary.credit)}`,
      `જમા થયું: ${rupees(summary.payment)}`,
      `કુલ ${summary.count} એન્ટ્રી`,
      dues ? `સૌથી વધુ બાકી: ${dues}` : 'કોઈ બાકી નથી 🎉',
      !!paid && `આજે ભર્યું: ${paid}`,
      'આભાર 🙏',
    ],
    en: [
      `📒 ${shop} · ${date} closing`,
      `Credit given: ${rupees(summary.credit)}`,
      `Collected: ${rupees(summary.payment)}`,
      summary.count === 1 ? '1 entry' : `${summary.count} entries`,
      dues ? `Top dues: ${dues}` : 'Nothing pending 🎉',
      !!paid && `Paid today: ${paid}`,
      'Thank you 🙏',
    ],
  }
  return lines[lang].filter(Boolean).join('\n')
}

export function ago(lang: Lang, at: number, now = Date.now()): string {
  const mins = Math.floor((now - at) / 60000)
  const days = Math.floor(mins / 1440)
  if (mins < 1) return { hi: 'अभी', gu: 'હમણાં', en: 'just now' }[lang]
  if (mins < 60) return { hi: `${mins} मिनट पहले`, gu: `${mins} મિનિટ પહેલાં`, en: `${mins} min ago` }[lang]
  if (days < 1) {
    const h = Math.floor(mins / 60)
    return { hi: `${h} घंटे पहले`, gu: `${h} કલાક પહેલાં`, en: `${h} h ago` }[lang]
  }
  if (days === 1) return { hi: 'कल', gu: 'ગઈકાલે', en: 'yesterday' }[lang]
  return { hi: `${days} दिन पहले`, gu: `${days} દિવસ પહેલાં`, en: `${days} days ago` }[lang]
}

const DAY_MS = 86_400_000

/** Group heading for a list of entries: "Today", "Yesterday", or a short date. */
export function dayLabel(lang: Lang, at: number, now = Date.now()): string {
  const startOf = (ms: number) => {
    const d = new Date(ms)
    d.setHours(0, 0, 0, 0)
    return d.getTime()
  }
  const days = Math.round((startOf(now) - startOf(at)) / DAY_MS)
  if (days === 0) return t(lang, 'today')
  if (days === 1) return t(lang, 'yesterday')
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, {
    day: 'numeric',
    month: 'short',
  }).format(at)
}

export function upiLink(upiId: string, shop: string, amount: number, name: string): string {
  return `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(shop || 'Shop')}&am=${Math.round(amount)}&cu=INR&tn=${encodeURIComponent('Khata ' + name)}`
}
