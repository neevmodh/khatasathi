import { useEffect, useMemo, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { parseEntry, type ParsedEntry, type EntryType } from './parser'
import { aiParse } from './ai'
import { parseCsv } from './csv'
import { useInstallPrompt } from './install'
import { useSpeech } from './speech'
import {
  useStore,
  addTxn,
  deleteTxn,
  setPhone,
  updateSettings,
  replaceAll,
  importTxns,
  resetAll,
  balances,
  dailySeries,
  dailySummary,
  topItems,
  demoState,
  startOfDay,
  type Lang,
  type State,
  type Txn,
} from './store'
import {
  t,
  rupees,
  speechLang,
  reminderText,
  summaryText,
  whatsappUrl,
  ago,
  upiLink,
  customersOwe,
  importedRows,
  dayLabel,
  type Key,
} from './i18n'
import './App.css'

type Tab = 'home' | 'customers' | 'insights' | 'settings'
type Draft = ParsedEntry & { heard: string; byAi: boolean; source: 'voice' | 'text' }

export default function App() {
  const s = useStore()
  const lang = s.settings.lang
  const [tab, setTab] = useState<Tab>('home')
  const [openCustomer, setOpenCustomer] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)

  // A shadow appears under the sticky header only once the page has moved.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const go = (next: Tab) => {
    setOpenCustomer(null)
    setTab(next)
    window.scrollTo(0, 0)
  }
  const open = (name: string) => {
    setOpenCustomer(name)
    window.scrollTo(0, 0)
  }

  return (
    <div className="app">
      <header className={'top' + (scrolled ? ' scrolled' : '')}>
        <div className="brand">
          <span className="logo" aria-hidden>
            ₹
          </span>
          <div className="brand-text">
            <h1>KhataSathi</h1>
            <p>{s.settings.shopName || t(lang, 'tagline')}</p>
          </div>
        </div>
        <LangSwitch lang={lang} />
      </header>

      <main>
        {openCustomer ? (
          <CustomerPage key={openCustomer} name={openCustomer} s={s} onBack={() => setOpenCustomer(null)} />
        ) : tab === 'home' ? (
          <Home s={s} onOpen={open} />
        ) : tab === 'customers' ? (
          <Customers s={s} onOpen={open} />
        ) : tab === 'insights' ? (
          <Insights s={s} onOpen={open} />
        ) : (
          <SettingsPage s={s} />
        )}
      </main>

      <nav className="tabs" aria-label={t(lang, 'sections')}>
        {(['home', 'customers', 'insights', 'settings'] as Tab[]).map((k) => {
          const on = tab === k && !openCustomer
          return (
            <button key={k} className={on ? 'on' : ''} onClick={() => go(k)} aria-current={on ? 'page' : undefined}>
              <span className="nav-icon" aria-hidden>
                <span className="nav-pill" />
                <TabIcon tab={k} />
              </span>
              <span className="nav-label">{t(lang, k)}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

function LangSwitch({ lang }: { lang: Lang }) {
  return (
    <div className="lang" role="group" aria-label={t(lang, 'language')}>
      {(
        [
          ['hi', 'हिं'],
          ['gu', 'ગુ'],
          ['en', 'EN'],
        ] as [Lang, string][]
      ).map(([k, label]) => (
        <button
          key={k}
          className={lang === k ? 'on' : ''}
          aria-pressed={lang === k}
          onClick={() => updateSettings({ lang: k })}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Home({ s, onOpen }: { s: State; onOpen: (n: string) => void }) {
  const lang = s.settings.lang
  const bal = useMemo(() => balances(s), [s])
  const known = useMemo(() => Object.keys(s.customers), [s])
  const today = startOfDay()
  const totalDue = bal.reduce((a, b) => a + Math.max(0, b.balance), 0)
  const owing = bal.filter((b) => b.balance > 0).length
  const todayTx = s.txns.filter((x) => x.at >= today)
  const givenToday = todayTx.filter((x) => x.type === 'credit').reduce((a, b) => a + b.amount, 0)
  const gotToday = todayTx.filter((x) => x.type === 'payment').reduce((a, b) => a + b.amount, 0)

  const [draft, setDraft] = useState<Draft | null>(null)
  const [typed, setTyped] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [lastSaved, setLastSaved] = useState<Txn | null>(null)

  const understand = async (text: string, source: 'voice' | 'text') => {
    setMsg(null)
    let p = parseEntry(text, known)
    let byAi = false
    // The offline parser handles most sentences; only unclear ones go to the optional AI.
    if (!p || p.confidence < 0.8 || !p.amount || !p.name) {
      setBusy(true)
      const ai = await aiParse(text, known)
      setBusy(false)
      if (ai) {
        p = ai
        byAi = true
      }
    }
    if (!p) {
      setMsg(t(lang, 'didntCatch'))
      return
    }
    setDraft({ ...p, heard: text, byAi, source })
  }

  const speech = useSpeech(speechLang[lang], (text) => understand(text, 'voice'))

  const save = () => {
    if (!draft || !draft.name.trim() || !(draft.amount > 0)) return
    const txn = addTxn({
      name: draft.name.trim(),
      amount: draft.amount,
      type: draft.type,
      note: draft.note,
      source: draft.source,
    })
    setLastSaved(txn)
    setDraft(null)
    setTyped('')
    setTimeout(() => setLastSaved((cur) => (cur?.id === txn.id ? null : cur)), 6000)
  }

  return (
    <>
      <section className="stats">
        <div className="stat big">
          <span className="stat-label">{t(lang, 'totalDue')}</span>
          <strong>{rupees(totalDue)}</strong>
          <small className="stat-sub">{customersOwe(lang, owing)}</small>
        </div>
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon credit" aria-hidden>
              <IconOut />
            </span>
            <span className="stat-label">{t(lang, 'givenToday')}</span>
          </div>
          <strong className="red">{rupees(givenToday)}</strong>
        </div>
        <div className="stat">
          <div className="stat-head">
            <span className="stat-icon payment" aria-hidden>
              <IconCheck />
            </span>
            <span className="stat-label">{t(lang, 'collectedToday')}</span>
          </div>
          <strong className="green">{rupees(gotToday)}</strong>
        </div>
      </section>

      <section className="capture">
        <div className={'mic-wrap' + (speech.listening ? ' live' : '')}>
          <span className="mic-ring" aria-hidden />
          <button
            className={'mic' + (speech.listening ? ' live' : '')}
            onClick={speech.listening ? speech.stop : speech.start}
            disabled={!speech.supported}
            aria-label={t(lang, 'tapToSpeak')}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V22h2v-3.08A7 7 0 0 0 19 12h-2Z" />
            </svg>
          </button>
        </div>
        <p className="hint">
          {speech.listening ? t(lang, 'listening') : speech.supported ? t(lang, 'tapToSpeak') : t(lang, 'noSpeech')}
        </p>
        <span className="mic-lang">{speechLang[lang]}</span>
        {speech.listening && speech.interim && <p className="interim">“{speech.interim}”</p>}
        {!speech.listening && <p className="example">{t(lang, 'example')}</p>}
        <form
          className="typed"
          onSubmit={(e) => {
            e.preventDefault()
            if (typed.trim()) understand(typed, 'text')
          }}
        >
          <div className="typed-field">
            <span className="typed-icon" aria-hidden>
              <IconPencil />
            </span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setTyped('')
              }}
              placeholder={t(lang, 'orType')}
              aria-label={t(lang, 'orType')}
            />
          </div>
          <button type="submit" disabled={!typed.trim() || busy} aria-label={t(lang, 'send')}>
            {busy ? '…' : '→'}
          </button>
        </form>
        {msg && <p className="warn">{msg}</p>}
        {speech.error && <p className="warn">Mic: {speech.error}</p>}
      </section>

      {draft && (
        <DraftCard
          lang={lang}
          draft={draft}
          known={known}
          onChange={(d) => setDraft({ ...draft, ...d })}
          onSave={save}
          onCancel={() => setDraft(null)}
        />
      )}

      {lastSaved && (
        <div className="toast" role="status">
          <span>
            ✓ {lastSaved.name} · {t(lang, lastSaved.type)} {rupees(lastSaved.amount)}
          </span>
          <button
            onClick={() => {
              deleteTxn(lastSaved.id)
              setLastSaved(null)
            }}
          >
            {t(lang, 'undo')}
          </button>
          <span className="toast-progress" key={lastSaved.id} aria-hidden />
        </div>
      )}

      {s.txns.length === 0 ? (
        <section className="empty">
          <p>{t(lang, 'empty')}</p>
          <button className="ghost" onClick={() => replaceAll(demoState())}>
            {t(lang, 'loadDemo')}
          </button>
        </section>
      ) : (
        <>
          <CollectFirst s={s} onOpen={onOpen} />
          <section className="card">
            <h2>{t(lang, 'recent')}</h2>
            <TxnList lang={lang} txns={s.txns.slice(0, 8)} onOpen={onOpen} />
          </section>
        </>
      )}
    </>
  )
}

function DraftCard({
  lang,
  draft,
  known,
  onChange,
  onSave,
  onCancel,
}: {
  lang: Lang
  draft: Draft
  known: string[]
  onChange: (d: Partial<Draft>) => void
  onSave: () => void
  onCancel: () => void
}) {
  const isNew = draft.name && !known.includes(draft.name)
  return (
    <section className={'draft ' + draft.type} aria-live="polite">
      <span className={'draft-pill ' + draft.type}>{t(lang, draft.type)}</span>
      <p className="heard">
        “{draft.heard}” {draft.byAi && <em className="ai">✨ {t(lang, 'aiHelped')}</em>}
      </p>
      <div className="seg" role="group">
        {(['credit', 'payment'] as EntryType[]).map((k) => (
          <button
            key={k}
            className={draft.type === k ? 'on ' + k : ''}
            aria-pressed={draft.type === k}
            onClick={() => onChange({ type: k })}
          >
            {t(lang, k)}
          </button>
        ))}
      </div>
      <label>
        {t(lang, 'name')}
        <input
          value={draft.name}
          list="known-names"
          onChange={(e) => onChange({ name: e.target.value })}
          autoFocus={!draft.name}
        />
        <datalist id="known-names">
          {known.map((n) => (
            <option key={n} value={n} />
          ))}
        </datalist>
        {isNew && <small className="new">+ new customer · {t(lang, 'checkName')}</small>}
      </label>
      <div className="two">
        <label>
          {t(lang, 'amount')}
          <input
            className="amount-input"
            inputMode="numeric"
            value={draft.amount || ''}
            onChange={(e) => onChange({ amount: Number(e.target.value.replace(/\D/g, '')) })}
          />
        </label>
        <label>
          {t(lang, 'note')}
          <input value={draft.note} onChange={(e) => onChange({ note: e.target.value })} />
        </label>
      </div>
      <div className="row">
        <button className="ghost" onClick={onCancel}>
          {t(lang, 'cancel')}
        </button>
        <button className="primary" onClick={onSave} disabled={!draft.name.trim() || !(draft.amount > 0)}>
          {t(lang, 'save')} · {rupees(draft.amount || 0)}
        </button>
      </div>
    </section>
  )
}

function CollectFirst({ s, onOpen }: { s: State; onOpen: (n: string) => void }) {
  const lang = s.settings.lang
  const top = balances(s)
    .filter((b) => b.balance > 0)
    .slice(0, 3)
  if (!top.length) return null
  return (
    <section className="card">
      <h2>🎯 {t(lang, 'collectFirst')}</h2>
      <ul className="people">
        {top.map((b) => (
          <li key={b.name}>
            <button className="person" onClick={() => onOpen(b.name)}>
              <Avatar name={b.name} />
              <span className="who">
                <b>{b.name}</b>
                <small className={b.daysDue >= 30 ? 'late' : ''}>
                  {b.daysDue} {t(lang, 'daysDue')}
                </small>
              </span>
              <strong className="red">{rupees(b.balance)}</strong>
            </button>
            {b.phone && (
              <a
                className="wa"
                href={whatsappUrl(b.phone, reminderText(lang, b.name, b.balance, s.settings.shopName, s.settings.upiId))}
                target="_blank"
                rel="noreferrer"
                aria-label={`${t(lang, 'remind')}: ${b.name}`}
              >
                <WaIcon />
              </a>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function TxnList({
  lang,
  txns,
  onOpen,
  byMonth,
  running,
}: {
  lang: Lang
  txns: Txn[]
  onOpen?: (n: string) => void
  byMonth?: boolean
  running?: boolean
}) {
  const ordered = useMemo(() => [...txns].sort((a, b) => b.at - a.at), [txns])
  // Running balance: walk oldest-first, then show the balance after each entry.
  const runningById = useMemo(() => {
    const out = new Map<string, number>()
    if (!running) return out
    let sum = 0
    for (const x of [...txns].sort((a, b) => a.at - b.at)) {
      sum += x.type === 'credit' ? x.amount : -x.amount
      out.set(x.id, sum)
    }
    return out
  }, [txns, running])
  const monthFmt = useMemo(
    () => new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : `${lang}-IN`, { month: 'long', year: 'numeric' }),
    [lang],
  )
  const groups: { key: number; label: string; items: Txn[] }[] = []
  for (const x of ordered) {
    const day = new Date(x.at)
    day.setHours(0, 0, 0, 0)
    const key = byMonth ? day.getFullYear() * 12 + day.getMonth() : day.getTime()
    const last = groups[groups.length - 1]
    if (last && last.key === key) last.items.push(x)
    else groups.push({ key, label: byMonth ? monthFmt.format(x.at) : dayLabel(lang, x.at), items: [x] })
  }
  return (
    <>
      {groups.map((g) => (
        <div className="txn-group" key={g.key}>
          <h3 className={byMonth ? 'txn-month' : 'txn-day'}>{g.label}</h3>
          <ul className="txns">
            {g.items.map((x) => (
              <li key={x.id}>
                <button className="txn" onClick={() => onOpen?.(x.name)} disabled={!onOpen}>
                  <span className={'dot ' + x.type} aria-hidden />
                  <span className="who">
                    <b>{x.name}</b>
                    <small>
                      {x.source === 'voice' ? '🎙 ' : ''}
                      {t(lang, x.type)}
                      {x.note ? ' · ' + x.note : ''} · {ago(lang, x.at)}
                    </small>
                  </span>
                  <span className="txn-right">
                    <strong className={'amount ' + x.type}>
                      {x.type === 'credit' ? '+' : '−'}
                      {rupees(x.amount)}
                    </strong>
                    {byMonth && (
                      <small className="running">
                        {t(lang, 'balance')} {rupees(runningById.get(x.id) ?? 0)}
                      </small>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}


type Filter = 'all' | 'due' | 'settled'
type Sort = 'collect' | 'highest' | 'az'

const FILTERS: [Filter, Key][] = [
  ['all', 'filterAll'],
  ['due', 'filterDue'],
  ['settled', 'settled'],
]

const SORTS: [Sort, Key][] = [
  ['collect', 'sortCollect'],
  ['highest', 'sortHighest'],
  ['az', 'sortAz'],
]

function Customers({ s, onOpen }: { s: State; onOpen: (n: string) => void }) {
  const lang = s.settings.lang
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('collect')
  const searched = balances(s).filter((b) => b.name.toLowerCase().includes(q.toLowerCase()))
  const isDue = (balance: number) => balance > 0
  const counts: Record<Filter, number> = {
    all: searched.length,
    due: searched.filter((b) => isDue(b.balance)).length,
    settled: searched.filter((b) => !isDue(b.balance)).length,
  }
  const list = searched
    .filter((b) => (filter === 'all' ? true : filter === 'due' ? isDue(b.balance) : !isDue(b.balance)))
    .sort((a, b) => {
      if (sort === 'highest') return b.balance - a.balance
      if (sort === 'az') return a.name.localeCompare(b.name, lang === 'en' ? 'en' : lang)
      // Collect first: the same balance × days-overdue score the home screen uses.
      return b.priority - a.priority || b.balance - a.balance
    })
  return (
    <section className="card">
      <input
        className="search"
        placeholder={t(lang, 'search')}
        aria-label={t(lang, 'search')}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="chips" role="group" aria-label={t(lang, 'customers')}>
        {FILTERS.map(([k, label]) => (
          <button
            key={k}
            className={filter === k ? 'on' : ''}
            aria-pressed={filter === k}
            onClick={() => setFilter(k)}
          >
            {t(lang, label)}
            <span className="chip-count">{counts[k]}</span>
          </button>
        ))}
      </div>
      <div className="sortbar">
        <span className="sortbar-label" aria-hidden>
          {t(lang, 'sortBy')}
        </span>
        <div className="seg seg-3" role="group" aria-label={t(lang, 'sortBy')}>
          {SORTS.map(([k, label]) => (
            <button key={k} className={sort === k ? 'on' : ''} aria-pressed={sort === k} onClick={() => setSort(k)}>
              {t(lang, label)}
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 && <p className="muted">{filter === 'all' ? t(lang, 'empty') : t(lang, 'noMatch')}</p>}
      <ul className="people">
        {list.map((b) => (
          <li key={b.name}>
            <button className="person" onClick={() => onOpen(b.name)}>
              <Avatar name={b.name} />
              <span className="who">
                <b>{b.name}</b>
                <small className={b.daysDue >= 30 ? 'late' : ''}>
                  {b.balance > 0 ? `${b.daysDue} ${t(lang, 'daysDue')}` : t(lang, 'settled')}
                </small>
                <small className="last">
                  {b.balance > 0 && b.daysDue >= 30 && (
                    <i className="aged-dot" role="img" aria-label={t(lang, 'oldDues')} />
                  )}
                  {t(lang, 'lastActivity')} · {ago(lang, b.lastActivityAt)}
                </small>
              </span>
              <strong className={b.balance > 0 ? 'red' : 'green'}>{rupees(Math.abs(b.balance))}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomerPage({ name, s, onBack }: { name: string; s: State; onBack: () => void }) {
  const lang = s.settings.lang
  const b = balances(s).find((x) => x.name === name)
  const [ph, setPh] = useState(s.customers[name]?.phone ?? '')
  const txns = s.txns.filter((x) => x.name === name)
  const balance = b?.balance ?? 0
  const msg = reminderText(lang, name, balance, s.settings.shopName, s.settings.upiId)
  const phoneOk = ph.replace(/\D/g, '').length >= 10
  return (
    <>
      <button className="back" onClick={onBack}>
        ← {t(lang, 'back')}
      </button>
      <section className="card hero">
        <Avatar name={name} big />
        <h2>{name}</h2>
        <div className={'hero-balance' + (balance > 0 ? ' due' : ' clear')}>
          <span>{balance > 0 ? t(lang, 'totalDue') : t(lang, 'settled')}</span>
          <strong>{rupees(Math.abs(balance))}</strong>
        </div>
        {balance > 0 && b && (
          <p className={'due-pill' + (b.daysDue >= 30 ? ' late' : '')}>
            {b.daysDue} {t(lang, 'daysDue')}
          </p>
        )}
        <label className="phone">
          {t(lang, 'phone')}
          <input
            inputMode="tel"
            value={ph}
            placeholder="98XXXXXXXX"
            onChange={(e) => setPh(e.target.value)}
            onBlur={() => setPhone(name, ph.trim())}
          />
        </label>
        {balance > 0 && (
          <div className="row">
            {phoneOk ? (
              <a
                className="primary wa-btn"
                href={whatsappUrl(ph, msg)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setPhone(name, ph.trim())}
              >
                <WaIcon /> {t(lang, 'remind')}
              </a>
            ) : (
              <button className="primary wa-btn" disabled>
                <WaIcon /> {t(lang, 'remind')}
              </button>
            )}
            <button
              className="ghost"
              onClick={() => addTxn({ name, amount: balance, type: 'payment', note: '', source: 'manual' })}
            >
              ✓ {t(lang, 'settleAll')}
            </button>
          </div>
        )}
        {balance > 0 && s.settings.upiId && (
          <UpiQr link={upiLink(s.settings.upiId, s.settings.shopName, balance, name)} label={`${t(lang, 'scanToPay')} ${rupees(balance)}`} />
        )}
        {balance > 0 && <pre className="preview">{msg}</pre>}
      </section>
      <AddEntry lang={lang} name={name} />
      <section className="card">
        <h2>{t(lang, 'history')}</h2>
        <TxnList lang={lang} txns={txns} byMonth running />
      </section>
    </>
  )
}

function AddEntry({ lang, name }: { lang: Lang; name: string }) {
  const [type, setType] = useState<EntryType>('credit')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const value = Number(amount) || 0

  const save = () => {
    if (!(value > 0)) return
    addTxn({ name, amount: value, type, note: note.trim(), source: 'manual' })
    setAmount('')
    setNote('')
  }

  return (
    <section className="card add-entry">
      <h2>{t(lang, 'addEntry')}</h2>
      <div className="seg" role="group" aria-label={t(lang, 'addEntry')}>
        {(['credit', 'payment'] as EntryType[]).map((k) => (
          <button
            key={k}
            className={type === k ? 'on ' + k : ''}
            aria-pressed={type === k}
            onClick={() => setType(k)}
          >
            {t(lang, k)}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <div className="two">
          <label>
            {t(lang, 'amount')}
            <input
              className="amount-input"
              inputMode="numeric"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label>
            {t(lang, 'note')}
            <input value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
        <button className="primary" type="submit" disabled={!(value > 0)}>
          {t(lang, 'add')} · {rupees(value)}
        </button>
      </form>
    </section>
  )
}

/** The async clipboard needs a secure page; the textarea trick still works on plain http. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const box = document.createElement('textarea')
    box.value = text
    box.setAttribute('readonly', '')
    box.style.position = 'fixed'
    box.style.top = '0'
    box.style.opacity = '0'
    document.body.appendChild(box)
    box.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    box.remove()
    return ok
  }
}

function Insights({ s, onOpen }: { s: State; onOpen: (n: string) => void }) {
  const lang = s.settings.lang
  const today = dailySummary(s, Date.now())
  const share = summaryText(lang, today, s.settings.shopName)
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    if (!(await copyText(share))) return
    setCopied(true)
    setTimeout(() => setCopied(false), 2200)
  }
  if (s.txns.length === 0) {
    return (
      <section className="card empty-state">
        <EmptyLedger />
        <h2>{t(lang, 'insightsEmpty')}</h2>
        <p className="muted">{t(lang, 'insightsEmptyHint')}</p>
        <button className="ghost" onClick={() => replaceAll(demoState())}>
          {t(lang, 'loadDemo')}
        </button>
      </section>
    )
  }
  const series = dailySeries(s, 7)
  const max = Math.max(1, ...series.flatMap((d) => [d.credit, d.payment]))
  const bal = balances(s)
  const given = s.txns.filter((x) => x.type === 'credit').reduce((a, b) => a + b.amount, 0)
  const got = s.txns.filter((x) => x.type === 'payment').reduce((a, b) => a + b.amount, 0)
  const rate = given ? Math.round((got / given) * 100) : 0
  const items = topItems(s)
  const old = bal.filter((b) => b.balance > 0 && b.daysDue >= 30)
  const oldSum = old.reduce((a, b) => a + b.balance, 0)
  const dayFmt = new Intl.DateTimeFormat(lang === 'en' ? 'en-IN' : lang + '-IN', { weekday: 'short' })
  // Chart geometry: the plot is COL wide per day, with room on top for the value labels.
  const H = 116
  const COL = 44
  const TOP = 24
  return (
    <>
      <section className="stats">
        <div className="stat">
          <span className="stat-label">{t(lang, 'recovery')}</span>
          <RecoveryRing rate={rate} label={`${t(lang, 'recovery')}: ${rate}%`} />
        </div>
        <div className="stat">
          <span className="stat-label">{t(lang, 'oldDues')}</span>
          <strong className="red">{rupees(oldSum)}</strong>
        </div>
      </section>
      <section className="card summary">
        <h2>📅 {t(lang, 'todaySummary')}</h2>
        <div className="summary-grid">
          <div className="summary-cell">
            <span>{t(lang, 'givenToday')}</span>
            <strong className="red">{rupees(today.credit)}</strong>
          </div>
          <div className="summary-cell">
            <span>{t(lang, 'collectedToday')}</span>
            <strong className="green">{rupees(today.payment)}</strong>
          </div>
          <div className="summary-cell">
            <span>{t(lang, 'entries')}</span>
            <strong>{today.count}</strong>
          </div>
        </div>
        {today.topDue.length > 0 && (
          <div className="summary-block">
            <h3>{t(lang, 'topDue')}</h3>
            <ul className="people">
              {today.topDue.map((d) => (
                <li key={d.name}>
                  <button className="person" onClick={() => onOpen(d.name)}>
                    <Avatar name={d.name} />
                    <span className="who">
                      <b>{d.name}</b>
                    </span>
                    <strong className="red">{rupees(d.balance)}</strong>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {today.paid.length > 0 && (
          <div className="summary-block">
            <h3>{t(lang, 'paidToday')}</h3>
            <ul className="paid">
              {today.paid.map((p) => (
                <li key={p.name}>
                  <span className="paid-name">{p.name}</span>
                  <strong className="green">{rupees(p.amount)}</strong>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="row summary-actions">
          <a
            className="primary wa-btn"
            href={`https://wa.me/?text=${encodeURIComponent(share)}`}
            target="_blank"
            rel="noreferrer"
          >
            <WaIcon /> {t(lang, 'shareWhatsApp')}
          </a>
          <button className="ghost" onClick={copy}>
            {t(lang, 'copy')}
          </button>
        </div>
        <p className="copied" role="status" aria-live="polite">
          {copied ? `✓ ${t(lang, 'copied')}` : ''}
        </p>
      </section>
      <section className="card">
        <h2>{t(lang, 'last7')}</h2>
        <div className="legend">
          <span>
            <i className="dot credit" /> {t(lang, 'credit')}
          </span>
          <span>
            <i className="dot payment" /> {t(lang, 'payment')}
          </span>
        </div>
        <svg
          className="chart"
          viewBox={`0 0 ${series.length * COL} ${TOP + H + 20}`}
          role="group"
          aria-label={t(lang, 'last7')}
        >
          {/* A light baseline grid, so a bar height can be read without hovering. */}
          {[0, 0.5, 1].map((f) => (
            <line
              key={f}
              className="grid-line"
              x1={0}
              x2={series.length * COL}
              y1={TOP + H * (1 - f)}
              y2={TOP + H * (1 - f)}
            />
          ))}
          {series.map((d, i) => {
            const hc = (d.credit / max) * H
            const hp = (d.payment / max) * H
            const x = i * COL + 6
            const cx = i * COL + COL / 2
            const isToday = i === series.length - 1
            return (
              <g
                key={d.day}
                className={'bar-group' + (isToday ? ' today' : '')}
                tabIndex={0}
                role="img"
                aria-label={`${dayFmt.format(d.day)}: ${t(lang, 'credit')} ${rupees(d.credit)}, ${t(lang, 'payment')} ${rupees(d.payment)}`}
              >
                <rect
                  className={'bar-hit' + (isToday ? ' today' : '')}
                  x={i * COL + 1}
                  y={TOP - 8}
                  width={COL - 2}
                  height={H + 8}
                  rx={8}
                />
                <rect x={x} y={TOP + H - hc} width={15} height={Math.max(hc, 1)} rx={4} className="bar-credit">
                  <title>{`${t(lang, 'credit')} ${rupees(d.credit)}`}</title>
                </rect>
                <rect x={x + 17} y={TOP + H - hp} width={15} height={Math.max(hp, 1)} rx={4} className="bar-payment">
                  <title>{`${t(lang, 'payment')} ${rupees(d.payment)}`}</title>
                </rect>
                <text className="bar-value credit" x={cx} y={TOP - 13} textAnchor="middle">
                  {rupees(d.credit)}
                </text>
                <text className="bar-value payment" x={cx} y={TOP - 3} textAnchor="middle">
                  {rupees(d.payment)}
                </text>
                <text className={'bar-day' + (isToday ? ' today' : '')} x={cx} y={TOP + H + 15} textAnchor="middle">
                  {dayFmt.format(d.day)}
                </text>
              </g>
            )
          })}
        </svg>
      </section>
      {items.length > 0 && (
        <section className="card">
          <h2>🛒 {t(lang, 'topItems')}</h2>
          <ul className="items">
            {items.map((it) => (
              <li key={it.item}>
                <span className="item-name">{it.item}</span>
                <span className="item-meta">
                  <small>
                    {it.count} {t(lang, it.count === 1 ? 'timeOnce' : 'times')}
                  </small>
                  <strong>{rupees(it.total)}</strong>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      {old.length > 0 && (
        <section className="card">
          <h2>⏳ {t(lang, 'oldDues')}</h2>
          <ul className="people">
            {old.map((b) => (
              <li key={b.name}>
                <button className="person" onClick={() => onOpen(b.name)}>
                  <Avatar name={b.name} />
                  <span className="who">
                    <b>{b.name}</b>
                    <small className="late">
                      {b.daysDue} {t(lang, 'daysDue')}
                    </small>
                  </span>
                  <strong className="red">{rupees(b.balance)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}

/** Decorative illustration for the empty Insights tab: the bahi-khata, a coin and nothing written yet. */
function EmptyLedger() {
  return (
    <svg className="empty-art" viewBox="0 0 160 120" aria-hidden>
      <circle cx="80" cy="62" r="52" fill="var(--tab-tint)" />
      <circle cx="126" cy="30" r="5" fill="var(--saffron)" opacity="0.7" />
      <circle cx="32" cy="38" r="3.5" fill="var(--saffron)" opacity="0.5" />
      <rect x="42" y="30" width="70" height="62" rx="8" fill="var(--maroon)" />
      <rect x="42" y="30" width="12" height="62" rx="6" fill="var(--maroon-dark)" />
      <rect x="62" y="44" width="38" height="5" rx="2.5" fill="var(--saffron)" opacity="0.85" />
      <rect x="62" y="56" width="38" height="5" rx="2.5" fill="var(--on-brand)" opacity="0.45" />
      <rect x="62" y="68" width="24" height="5" rx="2.5" fill="var(--on-brand)" opacity="0.28" />
      <circle cx="114" cy="84" r="16" fill="var(--saffron)" />
      <text x="114" y="84" textAnchor="middle" dominantBaseline="central" fontSize="16" fontWeight="800" fill="var(--maroon-dark)">
        ₹
      </text>
    </svg>
  )
}

/** Recovery as a donut: the arc length is the rate, the number sits in the middle. */
function RecoveryRing({ rate, label }: { rate: number; label: string }) {
  const pct = Math.max(0, Math.min(100, Math.round(rate)))
  const R = 26
  const C = 2 * Math.PI * R
  return (
    <svg className="ring" viewBox="0 0 64 64" role="img" aria-label={label}>
      <circle className="ring-track" cx="32" cy="32" r={R} />
      <circle
        className="ring-fill"
        cx="32"
        cy="32"
        r={R}
        strokeDasharray={`${(pct / 100) * C} ${C}`}
        transform="rotate(-90 32 32)"
      />
      <text className="ring-value" x="32" y="32" textAnchor="middle" dominantBaseline="central">
        {pct}%
      </text>
    </svg>
  )
}

function SettingsPage({ s }: { s: State }) {
  const lang = s.settings.lang
  const { canInstall, install } = useInstallPrompt()
  const fileRef = useRef<HTMLInputElement>(null)
  const [imported, setImported] = useState<number | null>(null)
  const importCsv = async (file: File) => {
    setImported(importTxns(parseCsv(await file.text())))
  }
  const exportCsv = () => {
    const rows = [['date', 'name', 'type', 'amount', 'note']]
    for (const x of [...s.txns].reverse()) rows.push([new Date(x.at).toISOString(), x.name, x.type, String(x.amount), x.note])
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }))
    a.download = 'khata.csv'
    a.click()
  }
  return (
    <>
      <section className="card form" aria-labelledby="settings-shop">
        <h2 id="settings-shop">{t(lang, 'sectionShop')}</h2>
        <label>
          {t(lang, 'shopName')}
          <input value={s.settings.shopName} onChange={(e) => updateSettings({ shopName: e.target.value })} />
        </label>
        <label>
          {t(lang, 'upi')}
          <input
            value={s.settings.upiId}
            placeholder="name@upi"
            onChange={(e) => updateSettings({ upiId: e.target.value.trim() })}
          />
          <small className="helper">{t(lang, 'upiHint')}</small>
        </label>
      </section>
      <section className="card form" aria-labelledby="settings-data">
        <h2 id="settings-data">{t(lang, 'sectionData')}</h2>
        <div className="row">
          <button className="ghost" onClick={exportCsv} disabled={!s.txns.length}>
            ⬇ {t(lang, 'exportCsv')}
          </button>
          <button className="ghost" onClick={() => fileRef.current?.click()}>
            ⬆ {t(lang, 'importCsv')}
          </button>
          <button className="ghost" onClick={() => replaceAll(demoState())}>
            {t(lang, 'loadDemo')}
          </button>
        </div>
        <input
          ref={fileRef}
          className="sr-only"
          type="file"
          accept=".csv,text/csv"
          aria-label={t(lang, 'importCsv')}
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = '' // picking the same file twice must still import
            if (file) importCsv(file)
          }}
        />
        {imported !== null && (
          <p className="helper" role="status">
            {importedRows(lang, imported)}
          </p>
        )}
        <button
          className="danger"
          onClick={() => {
            if (window.confirm(t(lang, 'clearAll') + '?')) resetAll()
          }}
        >
          {t(lang, 'clearAll')}
        </button>
      </section>
      <section className="card form" aria-labelledby="settings-about">
        <h2 id="settings-about">{t(lang, 'sectionAbout')}</h2>
        <p className="muted">🔒 {t(lang, 'offline')}</p>
        <p className="helper">{t(lang, 'aboutApp')}</p>
        {canInstall && (
          <button className="ghost install" onClick={install}>
            ⬇ {t(lang, 'installApp')}
          </button>
        )}
      </section>    </>
  )
}

function UpiQr({ link, label }: { link: string; label: string }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: '#1d1a1c', light: '#ffffff' } }).then(setSrc)
  }, [link])
  if (!src) return null
  return (
    <div className="qr">
      <img src={src} alt={label} />
      <small>{label}</small>
    </div>
  )
}

const AVATAR_COLORS = ['#8b1e3f', '#b4511a', '#2f6b4f', '#5b3f8c', '#1f5f7a', '#7d5a00']
function Avatar({ name, big }: { name: string; big?: boolean }) {
  const initials = name
    .split(' ')
    .map((p) => [...p][0] ?? '')
    .slice(0, 2)
    .join('')
    .toUpperCase()
  let h = 0
  for (const c of name) h = (h * 31 + (c.codePointAt(0) ?? 0)) >>> 0
  return (
    <span
      className={'avatar' + (big ? ' big' : '')}
      style={{ background: AVATAR_COLORS[h % AVATAR_COLORS.length] }}
      aria-hidden
    >
      {initials}
    </span>
  )
}

function TabIcon({ tab }: { tab: Tab }) {
  if (tab === 'home') return <IconBook />
  if (tab === 'customers') return <IconUsers />
  if (tab === 'insights') return <IconChart />
  return <IconGear />
}

function IconBook() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M6 4.5h10.5A2.5 2.5 0 0 1 19 7v12.5H8A2.5 2.5 0 0 1 5.5 17V5" />
      <path d="M5.5 17A2.5 2.5 0 0 1 8 14.5h11" />
      <path d="M9 8.5h6" />
    </svg>
  )
}

function IconUsers() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3.5 19.5a5.5 5.5 0 0 1 11 0" />
      <path d="M16.2 5.7a3.2 3.2 0 0 1 0 6.1" />
      <path d="M17.6 14.7a5.5 5.5 0 0 1 2.9 4.8" />
    </svg>
  )
}

function IconChart() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M4 19.5h16" />
      <path d="M7.5 16v-4.5" />
      <path d="M12 16V7.5" />
      <path d="M16.5 16v-6" />
    </svg>
  )
}

function IconGear() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="3.1" />
      <path d="M12 3.6v2.2M12 18.2v2.2M4.9 7.7l1.9 1.1M17.2 15.2l1.9 1.1M4.9 16.3l1.9-1.1M17.2 8.8l1.9-1.1" />
    </svg>
  )
}

function IconPencil() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M4 17.2V20h2.8L17 9.8 14.2 7 4 17.2ZM20.7 6.3a1 1 0 0 0 0-1.4l-1.6-1.6a1 1 0 0 0-1.4 0l-1.4 1.4L19.3 7l1.4-1.4Z" />
    </svg>
  )
}

function IconOut() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M7 17a1 1 0 0 1-.7-1.7L15.6 6H9a1 1 0 1 1 0-2h8a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0V7.4l-9.3 9.3A1 1 0 0 1 7 17Z" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.7 7.7-5.4 5.4a1 1 0 0 1-1.4 0l-2.6-2.6a1 1 0 1 1 1.4-1.4l1.9 1.9 4.7-4.7a1 1 0 0 1 1.4 1.4Z" />
    </svg>
  )
}

function WaIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden fill="currentColor">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.5 6.5 0 0 1-3.2-2.8c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.9 2 4.7 4.7 0 0 0 1 2.5 10.7 10.7 0 0 0 4.1 3.6c1.5.7 2.1.7 2.9.6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.4-.3Z" />
    </svg>
  )
}
