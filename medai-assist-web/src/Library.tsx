import { ChangeEvent, useEffect, useState } from 'react'
import { api } from './api'

type Resource = { id: number; title: string; chunks: number }

export default function Library() {
  const [items, setItems] = useState<Resource[]>([])
  const [status, setStatus] = useState('')

  const load = () => api<Resource[]>('/resources').then(setItems).catch((e) => setStatus(e.message))
  useEffect(() => { load() }, [])

  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    for (const file of Array.from(input.files ?? [])) {
      const form = new FormData()
      form.append('file', file)
      setStatus(`Reading ${file.name}…`)
      try {
        await api('/resources', 'POST', form)
        setStatus('')
      } catch (err) {
        setStatus(`${file.name}: ${(err as Error).message}`)
        break
      }
    }
    input.value = ''
    load()
  }

  return (
    <>
      <h2>Study library</h2>
      <p>PDF, TXT or MD. The assistant searches these when you ask.</p>
      <input type="file" multiple accept=".pdf,.txt,.md" onChange={upload} />
      <p>{status}</p>
      {items.map((r) => (
        <div className="card row" key={r.id}>
          <span>{r.title}</span>
          <small>{r.chunks} sections</small>
          <button onClick={async () => {
            if (confirm('Delete this resource?')) { await api('/resources/' + r.id, 'DELETE'); load() }
          }}>Delete</button>
        </div>
      ))}
    </>
  )
}
