import { FormEvent, useState } from 'react'
import { api, setAuth } from './api'
import Assistant from './Assistant'
import Cases from './Cases'
import Library from './Library'
import Saved from './Saved'

const TABS = { Assistant, Library, Cases, Saved }
type Tab = keyof typeof TABS

export default function App() {
  const [signedIn, setSignedIn] = useState(false)
  const [tab, setTab] = useState<Tab>('Assistant')
  const [error, setError] = useState('')

  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setAuth(String(f.get('user')), String(f.get('password')))
    try {
      await api('/providers')
      setSignedIn(true)
    } catch (err) {
      setError((err as Error).message)
    }
  }

  if (!signedIn)
    return (
      <form className="login" onSubmit={signIn}>
        <h1>MedAI Assist</h1>
        <input name="user" placeholder="User" defaultValue="doctor" required />
        <input name="password" type="password" placeholder="Password" required />
        <button>Sign in</button>
        {error && <p className="error">{error}</p>}
      </form>
    )

  return (
    <>
      <nav>
        <b>MedAI Assist</b>
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} className={t === tab ? 'active' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </nav>
      <div className="warning">No patient names, IDs or photos. Verify AI answers before clinical use.</div>
      <main>
        {/* keep the chat mounted so switching tabs does not lose it */}
        <div hidden={tab !== 'Assistant'}><Assistant /></div>
        {tab === 'Library' && <Library />}
        {tab === 'Cases' && <Cases />}
        {tab === 'Saved' && <Saved />}
      </main>
    </>
  )
}
