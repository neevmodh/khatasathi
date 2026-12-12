# KhataSathi · बोलिए, खाता लिख जाएगा

**A voice-first udhaar (credit) ledger for kirana shops.** The shopkeeper taps the mic and says
*"Ramesh ko 250 udhaar"*, in Hindi, Gujarati, Hinglish or English. KhataSathi writes the entry,
tells them who to collect from first, and sends a WhatsApp reminder with a UPI QR code.

🔗 **Live:** https://khatasathi-xi.vercel.app · 🎬 **Demo video:** https://khatasathi-xi.vercel.app/demo.mp4
🏁 Built for **Rack It Up 2026**, theme: **Local Business & Commerce**. Team **Beyond Logic**.

## The problem

India has over 1.2 crore kirana stores, and most of them still run *udhaar* on a paper bahi-khata.
- Entries get written late, in a hurry, or not at all, while three customers wait at the counter.
- The shopkeeper can't tell who has owed money the longest, so old dues quietly turn into bad debt.
- Asking a regular customer for money in person is awkward, so they don't ask.
- Ledger apps exist, but they expect typing in English on a small screen, mid-rush.

## Who it's for

Kirana, dairy, medical and general-store owners who give goods on credit to regular customers,
especially owners who are more comfortable speaking Hindi or Gujarati than typing.

## What it does

| Feature | How |
|---|---|
| 🎙 **Speak an entry** | Web Speech API (`hi-IN`, `gu-IN`, `en-IN`), then an **offline parser** that reads names, amounts and credit/payment intent |
| 🔢 **Understands spoken numbers** | "dedh sau" → 150, "saadhe teen sau" → 350, "do hazaar paanch sau" → 2,500, "૪૦૦" → 400, "1.5k" → 1,500 |
| 🔤 **Matches names across scripts** | "रमेश काका" or "રમેશ" finds the saved "Ramesh Kaka" (transliteration + fuzzy match) |
| ✅ **Confirm before saving** | An editable card shows what was heard; one tap saves it, and Undo is there for 6 seconds |
| 🎯 **Collect-first list** | Ranks customers by amount × days overdue, so the biggest, oldest dues come first |
| 💬 **WhatsApp reminders** | A polite reminder in the shop's language, with its UPI ID, in one tap (`wa.me`) |
| 📱 **UPI QR for the exact due** | `upi://pay` QR code with the amount filled in; scan with any UPI app |
| 📊 **Insights** | Last 7 days of credit vs collections, recovery rate, dues older than 30 days |
| 🌐 **3 languages** | The whole interface works in हिंदी, ગુજરાતી and English |
| 📴 **Offline and private** | PWA with a service worker; all data stays on the phone (localStorage); CSV export |
| ✨ **Optional AI fallback** | When the offline parser isn't sure, `/api/parse` asks Gemini (only if `GEMINI_API_KEY` is set) |

## Tech

- **Frontend:** React 19, TypeScript, Vite; hand-written CSS, mobile-first, with no UI framework.
- **Voice:** browser Web Speech API.
- **NLP:** our own rule-based parser for Indic number words, intent keywords, schwa-deleting
  Devanagari/Gujarati transliteration, and Levenshtein name matching (`src/parser.ts`).
- **AI (optional):** Vercel serverless function calling the Gemini API with JSON output (`api/parse.ts`).
- **Payments:** UPI deep links plus QR codes (`qrcode`).
- **Hosting:** Vercel. **Tests:** `node --test` on the parser (Hindi, Gujarati, Hinglish and English cases).

```
src/
  parser.ts   offline sentence → {name, amount, credit|payment, note}
  store.ts    local-first ledger, balances, collect-first ranking, 7-day series
  speech.ts   Web Speech API hook
  i18n.ts     Hindi / Gujarati / English strings, WhatsApp + UPI message builders
  App.tsx     screens: Khata, Customers, Customer, Insights, Settings
api/parse.ts  optional Gemini fallback
public/sw.js  offline cache
tests/        parser tests
```

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # parser tests
npm run build
```

Optional AI fallback: set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in your Vercel project.

Voice input needs Chrome or Edge (desktop or Android). In any other browser, type the same
sentence into the box below the mic.

## Try it in 30 seconds

1. Open the live link and tap **डेमो दुकान देखें / Try a demo shop**.
2. Tap the mic and say *"Ramesh kaka ko 350 doodh udhaar"*, or type it.
3. Check the card and tap **Save**. Ramesh Kaka's balance goes up.
4. Open **Ramesh Kaka**: send a WhatsApp reminder, or show the UPI QR.
5. Switch to ગુ or EN at the top.

---
All code was written during the Rack It Up 2026 hack window (11–13 Dec 2026).
