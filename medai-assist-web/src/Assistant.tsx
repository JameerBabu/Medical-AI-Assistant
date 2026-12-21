import { FormEvent, useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import { api } from './api'

const MODES = {
  STUDY: 'Study',
  SURGICAL: 'Surgical help',
  PATIENT: 'Patient explanation',
  CASES: 'Discuss my cases',
  PAPER: 'Paper / abstract',
  POSTER: 'Poster',
}
type Mode = keyof typeof MODES
type Msg = { role: 'user' | 'assistant'; content: string; sources?: string[] }
type Provider = { id: string; model: string }

export default function Assistant() {
  const [providers, setProviders] = useState<Provider[]>([])
  const [provider, setProvider] = useState('')
  const [mode, setMode] = useState<Mode>('STUDY')
  const [messages, setMessages] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api<Provider[]>('/providers').then((p) => {
      setProviders(p)
      setProvider(p[0]?.id ?? '')
    }).catch((e) => setError(e.message))
  }, [])

  async function send(e: FormEvent) {
    e.preventDefault()
    if (!text.trim() || busy) return
    const next: Msg[] = [...messages, { role: 'user', content: text }]
    setMessages(next)
    setText('')
    setBusy(true)
    setError('')
    try {
      const res = await api<{ reply: string; sources: string[] }>('/chat', 'POST', {
        provider,
        mode,
        messages: next.map(({ role, content }) => ({ role, content })),
      })
      setMessages([...next, { role: 'assistant', content: res.reply, sources: res.sources }])
    } catch (err) {
      setMessages(messages)
      setText(text)
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function save(content: string) {
    const title = prompt('Title')
    if (!title) return
    await api('/saved', 'POST', { kind: mode, title, content }).catch((e) => setError(e.message))
  }

  return (
    <>
      <div className="row">
        <select aria-label="Mode" value={mode} disabled={busy}
          onChange={(e) => { setMode(e.target.value as Mode); setMessages([]) }}>
          {Object.entries(MODES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select aria-label="Model" value={provider} onChange={(e) => setProvider(e.target.value)}>
          {providers.map((p) => <option key={p.id} value={p.id}>{p.id} ({p.model})</option>)}
        </select>
        <button type="button" disabled={busy} onClick={() => setMessages([])}>New chat</button>
      </div>
      {!providers.length && <p className="error">No model configured. Set an API key in the backend.</p>}
      {messages.map((m, i) => (
        <div key={i} className={'msg ' + m.role}>
          <Markdown>{m.content}</Markdown>
          {m.role === 'assistant' && (
            <div className="meta">
              <span>{m.sources?.length ? 'Library excerpts used: ' + m.sources.join(', ') : 'No library match'}</span>
              <button onClick={() => save(m.content)}>Save</button>
            </div>
          )}
        </div>
      ))}
      {busy && <p>Thinking…</p>}
      {error && <p className="error">{error}</p>}
      <form className="composer" onSubmit={send}>
        <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)}
          placeholder={mode === 'PATIENT' ? 'e.g. Explain lap cholecystectomy in Tamil' : 'Ask…'} />
        <button disabled={busy || !provider}>Send</button>
      </form>
    </>
  )
}
