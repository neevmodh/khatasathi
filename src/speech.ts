import { useCallback, useEffect, useRef, useState } from 'react'

// Minimal typing for the Web Speech API (Chrome ships it as webkitSpeechRecognition).
interface Recognition {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}

type Ctor = new () => Recognition

function getCtor(): Ctor | null {
  const w = window as unknown as { SpeechRecognition?: Ctor; webkitSpeechRecognition?: Ctor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export function useSpeech(lang: string, onFinal: (text: string) => void) {
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [error, setError] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)
  const supported = typeof window !== 'undefined' && getCtor() !== null
  const finalRef = useRef(onFinal)
  useEffect(() => {
    finalRef.current = onFinal
  }, [onFinal])

  const start = useCallback(() => {
    const C = getCtor()
    if (!C) return
    rec.current?.abort()
    const r = new C()
    r.lang = lang
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1
    let finalText = ''
    r.onresult = (e) => {
      let text = ''
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript
        if (e.results[i].isFinal) finalText = text
      }
      setInterim(text)
    }
    r.onerror = (e) => {
      if (e.error !== 'aborted' && e.error !== 'no-speech') setError(e.error)
    }
    r.onend = () => {
      setListening(false)
      if (finalText.trim()) finalRef.current(finalText.trim())
    }
    rec.current = r
    setError(null)
    setInterim('')
    setListening(true)
    try {
      r.start()
    } catch {
      setListening(false)
    }
  }, [lang])

  const stop = useCallback(() => rec.current?.stop(), [])

  return { supported, listening, interim, error, start, stop }
}
