import { useEffect, useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth, avatarKey } from '../auth'
import { api } from '../api'
import { Icon, ICONS, Modal, Field, useToast } from '../ui'
import { initials } from '../format'
import { FRENTES } from '../frentes'

const I = {
  home: 'M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2zM9 22V12h6v10',
  users: 'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75',
  pilott: 'M3 4h6v16H3zM10.5 4h6v10h-6zM18 4h3v7h-3z',
  cal: 'M3 6a2 2 0 012-2h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2zM16 2v4M8 2v4M3 10h18',
  folder: 'M3 6a2 2 0 012-2h4l2 3h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2z',
  building: 'M3 21h18M5 21V7l7-4 7 4v14M9 9h1M9 13h1M9 17h1M14 9h1M14 13h1M14 17h1',
  coin: 'M12 2a10 10 0 100 20 10 10 0 000-20zM9 9.5a3 3 0 013-1.5c1.7 0 3 1 3 2.3 0 3-6 1.7-6 4.7 0 1.3 1.3 2.5 3 2.5a3 3 0 003-1.5M12 6v2M12 16v2',
  sliders: 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6',
  logout: 'M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9',
}

function Item({ to, icon, children, end, dot }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
      {dot ? <span className="nav-dot" style={{ background: dot }} /> : <Icon d={icon} sw={1.9} />}{children}
    </NavLink>
  )
}
const Soon = ({ children }) => (
  <div className="nav-item disabled"><Icon d={I.folder} sw={1.9} />{children}<span className="nav-soon">em breve</span></div>
)

export function Avatar({ user, size }) {
  const img = localStorage.getItem(avatarKey(user))
  return img ? <img src={img} alt="" /> : <span style={{ fontFamily: 'var(--font-mono)' }}>{initials(user.name)}</span>
}

function PerfilModal({ onClose }) {
  const { user, refresh } = useAuth()
  const toast = useToast()
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email || '')
  const [pa, setPa] = useState(''); const [pn, setPn] = useState(''); const [pc, setPc] = useState('')
  const [err, setErr] = useState('')
  const [, force] = useState(0)

  const onFile = (e) => {
    const f = e.target.files[0]
    if (!f) return
    if (f.size > 1.5 * 1024 * 1024) return setErr('Imagem muito grande (máx. 1,5 MB).')
    const r = new FileReader()
    r.onload = () => { localStorage.setItem(avatarKey(user), r.result); force((n) => n + 1) }
    r.readAsDataURL(f)
  }
  const save = async () => {
    setErr('')
    try {
      await api.patch('/api/auth/me', { name, email })
      if (pa || pn || pc) {
        if (pn !== pc) return setErr('A confirmação da nova senha não confere.')
        await api.post('/api/auth/change-password', { senha_atual: pa, nova_senha: pn })
      }
      await refresh(); toast('Perfil atualizado.'); onClose()
    } catch (ex) { setErr(ex.message) }
  }
  return (
    <Modal title="Meu perfil" onClose={onClose} width={440}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={save}>Salvar</button></>}>
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="avatar-big"><Avatar user={user} /></div>
        <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>Trocar foto<input type="file" accept="image/*" hidden onChange={onFile} /></label>
        <span className="muted small">A foto fica salva só neste navegador.</span>
      </div>
      <Field label="Nome"><input type="text" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="E-mail" style={{ marginTop: 10 }}><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
      <Field label="Nível de acesso" style={{ marginTop: 10 }}><input type="text" readOnly value={user.nivel_label + (user.frente_label ? ` · ${user.frente_label}` : '')} /></Field>
      <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Alterar senha (opcional)</div>
      <Field label="Senha atual"><input type="password" value={pa} onChange={(e) => setPa(e.target.value)} autoComplete="current-password" /></Field>
      <div className="grid-2" style={{ marginTop: 10 }}>
        <Field label="Nova senha"><input type="password" value={pn} onChange={(e) => setPn(e.target.value)} autoComplete="new-password" /></Field>
        <Field label="Confirmar"><input type="password" value={pc} onChange={(e) => setPc(e.target.value)} autoComplete="new-password" /></Field>
      </div>
      {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
    </Modal>
  )
}

export default function Layout() {
  const { user, logout, restore } = useAuth()
  const [perfil, setPerfil] = useState(false)
  const nav = useNavigate()
  const adm = user.nivel >= 5
  const cred = !!user.credito
  return (
    <div id="app-shell" style={{ display: 'flex', width: '100%', height: '100vh', overflow: 'hidden' }}>
      <nav className="sidebar">
        <div className="brand">
          <img className="brand-wordmark" src="/blue3-wordmark-white.png" alt="Blue3" />
          <span className="brand-tag">Empresas</span>
        </div>
        <div className="sidebar-scroll">
          {adm && <Item to="/" end icon={I.home}>Painel</Item>}
          {adm && <>
            <div className="nav-section-label">Frentes</div>
            {FRENTES.map((f) => <Item key={f.key} to={`/frente/${f.key}`} dot={f.cor}>{f.label}</Item>)}
            <div className="nav-section-label">Gestão</div>
            <Item to="/agenda" icon={I.cal}>Agenda</Item>
            <Item to="/pessoas" icon={I.users}>Pessoas e parceiros</Item>
          </>}
          {cred && <>
            <div className="nav-section-label">Crédito · Operações</div>
            <Item to="/credito/mesa" icon={I.coin}>Mesa de Crédito</Item>
            <Item to="/credito/parametrizacao" icon={I.sliders}>Parametrização</Item>
          </>}
          {(adm || !cred) && <>
            <div className="nav-section-label">Produtividade</div>
            <Item to="/pilott" icon={I.pilott}>Pilott</Item>
          </>}
          <div className="nav-section-label">Cadastros</div>
          <Item to="/clientes" icon={I.building}>Clientes</Item>
          {adm && <><div className="nav-section-label">Acompanhamento</div><Soon>Dossiê</Soon></>}
          {adm && <><div className="nav-section-label">Administração</div><Item to="/usuarios" icon={I.users}>Gerenciar Usuários</Item></>}
        </div>
        <div className="sidebar-footer">
          <div className="sidebar-avatar" onClick={() => setPerfil(true)} style={{ cursor: 'pointer', overflow: 'hidden' }} title="Meu perfil"><Avatar user={user} /></div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-name">{user.name || user.username}</div>
            <div className="sidebar-user-role">{user.nivel_label}</div>
          </div>
          <button className="sidebar-icon-btn" onClick={() => { logout(); nav('/') }} title="Sair"><Icon d={I.logout} /></button>
        </div>
      </nav>
      <div className="main" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
        <Outlet />
      </div>
      {user.impersonado_por && (
        <div className="imp-bar">
          <span>Visualizando como: <strong>{user.name}</strong> (sessão de {user.impersonado_por})</span>
          <button onClick={async () => { await restore(); nav('/usuarios') }}>Restaurar minha sessão</button>
        </div>
      )}
      {perfil && <PerfilModal onClose={() => setPerfil(false)} />}
    </div>
  )
}
