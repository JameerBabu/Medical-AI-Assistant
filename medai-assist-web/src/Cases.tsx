import { FormEvent, useEffect, useState } from 'react'
import { api, download } from './api'

type Row = Record<string, string | number | boolean | null>

export default function Cases() {
  const [cases, setCases] = useState<Row[]>([])
  const [stats, setStats] = useState<Row[]>([])
  const [error, setError] = useState('')

  async function load() {
    try {
      setCases(await api<Row[]>('/cases'))
      setStats(await api<Row[]>('/cases/stats'))
    } catch (e) {
      setError((e as Error).message)
    }
  }
  useEffect(() => { load() }, [])

  async function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const body: Record<string, unknown> = Object.fromEntries(new FormData(form))
    for (const k of ['asaGrade', 'durationMin', 'bloodLossMl']) body[k] = body[k] === '' ? null : Number(body[k])
    body.complication = body.complication === 'on'
    try {
      await api('/cases', 'POST', body)
      form.reset()
      setError('')
      load()
    } catch (err) {
      setError((err as Error).message)
    }
  }

  return (
    <>
      <h2>Log a case</h2>
      <form className="grid" onSubmit={add}>
        <input name="caseDate" type="date" required aria-label="Date" />
        <input name="title" placeholder="Short title" required />
        <input name="specialty" placeholder="Specialty" />
        <input name="diagnosis" placeholder="Diagnosis" />
        <input name="procedureName" placeholder="Procedure (spell it the same each time)" />
        <select name="ageBand" aria-label="Age band">
          <option value="">Age band</option>
          {['0-17', '18-39', '40-59', '60-74', '75+'].map((a) => <option key={a}>{a}</option>)}
        </select>
        <input name="asaGrade" type="number" min="1" max="6" placeholder="ASA grade" />
        <input name="durationMin" type="number" min="0" placeholder="Duration (min)" />
        <input name="bloodLossMl" type="number" min="0" placeholder="Blood loss (ml)" />
        <select name="myRole" aria-label="My role">
          <option value="">My role</option>
          {['Observed', 'Assisted', 'Performed supervised', 'Performed independently'].map((r) => <option key={r}>{r}</option>)}
        </select>
        <label><input name="complication" type="checkbox" /> Complication</label>
        <textarea name="notes" rows={4} placeholder="What was interesting and how you worked" />
        <textarea name="learning" rows={2} placeholder="What you learned / would change" />
        <button>Save case</button>
      </form>
      {error && <p className="error">{error}</p>}

      {stats.length > 0 && (
        <>
          <h2>Summary</h2>
          <table>
            <thead><tr><th>Procedure</th><th>Cases</th><th>Avg min</th><th>Avg blood loss</th><th>Complications</th></tr></thead>
            <tbody>
              {stats.map((s) => (
                <tr key={String(s.procedure)}>
                  <td>{s.procedure}</td><td>{s.total}</td><td>{s.avg_minutes ?? '–'}</td>
                  <td>{s.avg_blood_loss ?? '–'}</td><td>{s.complications}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <button onClick={async () => download('cases.csv', await api<string>('/cases/export'), 'text/csv')}>
            Export CSV
          </button>
        </>
      )}

      {cases.map((c) => (
        <div className="card" key={String(c.id)}>
          <div className="row">
            <b>{c.title}</b>
            <small>{c.case_date} · {c.procedure_name} {c.complication ? '· complication' : ''}</small>
            <button onClick={async () => {
              if (confirm('Delete this case?')) { await api('/cases/' + c.id, 'DELETE'); load() }
            }}>Delete</button>
          </div>
          <p>{c.notes}</p>
          {c.learning && <p><i>{c.learning}</i></p>}
        </div>
      ))}
    </>
  )
}
