let auth = ''

export function setAuth(user: string, password: string) {
  const bytes = new TextEncoder().encode(`${user}:${password}`)
  auth = 'Basic ' + btoa(String.fromCharCode(...bytes))
}

export async function api<T = void>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Authorization: auth, 'X-MedAI': '1' }
  const isForm = body instanceof FormData
  if (body && !isForm) headers['Content-Type'] = 'application/json'
  const res = await fetch('/api' + path, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => null)
    throw new Error(res.status === 401 ? 'Wrong user name or password' : err?.message || `Request failed (${res.status})`)
  }
  const type = res.headers.get('content-type') ?? ''
  if (type.includes('json')) return res.json()
  return (await res.text()) as T
}

export function download(name: string, content: string, type = 'text/markdown') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = name
  a.click()
  URL.revokeObjectURL(a.href)
}
