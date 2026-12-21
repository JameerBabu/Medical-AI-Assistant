import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import { api, download } from './api'

type Item = { id: number; kind: string; title: string; content: string }

export default function Saved() {
  const [items, setItems] = useState<Item[]>([])
  const [open, setOpen] = useState<Item | null>(null)
  const [error, setError] = useState('')

  const load = () => api<Item[]>('/saved').then(setItems).catch((e) => setError(e.message))
  useEffect(() => {
    load()
    return () => window.speechSynthesis?.cancel()
  }, [])

  function readAloud(text: string) {
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text.replace(/[#*_`>|]/g, ''))
    // pick a matching voice for common Indian-language scripts
    if (/[஀-௿]/.test(text)) u.lang = 'ta-IN'
    else if (/[ऀ-ॿ]/.test(text)) u.lang = 'hi-IN'
    else if (/[ఀ-౿]/.test(text)) u.lang = 'te-IN'
    u.rate = 0.9
    window.speechSynthesis.speak(u)
  }

  if (open)
    return (
      <>
        <div className="row no-print">
          <button onClick={() => { window.speechSynthesis.cancel(); setOpen(null) }}>← Back</button>
          {open.kind === 'PATIENT' && <>
            <button onClick={() => readAloud(open.content)}>Read aloud</button>
            <button onClick={() => window.speechSynthesis.cancel()}>Stop</button>
          </>}
          <button onClick={() => window.print()}>Print / PDF</button>
          <button onClick={() => download(open.title + '.md', open.content)}>Download</button>
        </div>
        <article className={open.kind === 'POSTER' ? 'poster' : ''}><Markdown>{open.content}</Markdown></article>
      </>
    )

  return (
    <>
      <h2>Saved</h2>
      <p>Save a good patient explanation once, then show, print or play it each time.</p>
      {error && <p className="error">{error}</p>}
      {items.map((i) => (
        <div className="card row" key={i.id}>
          <button className="link" onClick={() => setOpen(i)}>{i.title}</button>
          <small>{i.kind}</small>
          <button onClick={async () => {
            if (confirm('Delete this item?')) { await api('/saved/' + i.id, 'DELETE'); load() }
          }}>Delete</button>
        </div>
      ))}
    </>
  )
}
