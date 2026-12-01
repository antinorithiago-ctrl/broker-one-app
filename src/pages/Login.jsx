import { useState } from 'react'
import { useAuth } from '../auth'

export default function Login() {
  const { login } = useAuth()
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!u.trim() || !p) return setErr('Informe usuário e senha.')
    setBusy(true); setErr('')
    try { await login(u.trim(), p) } catch (ex) { setErr(ex.message) } finally { setBusy(false) }
  }

  return (
    <div className="login-shell">
      <form onSubmit={submit} className="login-card">
        <div className="row" style={{ gap: 12, marginBottom: 28 }}>
          <img src="/logo.png" alt="" style={{ width: 46, height: 46, borderRadius: 13 }} />
          <div>
            <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.1 }}>BROKER <span style={{ color: 'var(--primary)' }}>ONE</span></div>
            <div className="muted" style={{ fontSize: 10, letterSpacing: '.12em', textTransform: 'uppercase', marginTop: 3, fontWeight: 700 }}>Blue3 Empresas</div>
          </div>
        </div>
        <div style={{ fontSize: 23, fontWeight: 800, color: 'var(--primary)', letterSpacing: '-.02em', marginBottom: 4 }}>Bem-vindo de volta</div>
        <div className="muted" style={{ fontSize: 12.5, marginBottom: 24 }}>Acesse sua plataforma de gestão.</div>
        <div className="form-group" style={{ marginBottom: 14 }}>
          <label className="form-label" htmlFor="lu">Usuário</label>
          <input id="lu" type="text" value={u} onChange={(e) => setU(e.target.value)} placeholder="seu.usuario" autoComplete="username" autoFocus />
        </div>
        <div className="form-group" style={{ marginBottom: 20 }}>
          <label className="form-label" htmlFor="lp">Senha</label>
          <div style={{ position: 'relative' }}>
            <input id="lp" type={show ? 'text' : 'password'} value={p} onChange={(e) => setP(e.target.value)} placeholder="••••••••" autoComplete="current-password" style={{ paddingRight: 64 }} />
            <button type="button" onClick={() => setShow(!show)} style={{ position: 'absolute', right: 8, top: 7, background: 'none', border: 'none', color: 'var(--text-3)', fontSize: 11, cursor: 'pointer', fontWeight: 700 }}>{show ? 'ocultar' : 'mostrar'}</button>
          </div>
        </div>
        {err && <div className="alert err" role="alert">{err}</div>}
        <button className="btn btn-primary" disabled={busy} type="submit" style={{ padding: 13, width: '100%', fontSize: 14, fontWeight: 800 }}>
          {busy ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </div>
  )
}
