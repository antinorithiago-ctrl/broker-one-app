import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { Icon, ICONS, Spinner, Topbar, useToast } from '../ui'
import { FRENTES, FRENTE } from '../frentes'
import { initials } from '../format'
import { PessoaModal } from './gestaoModals'

export function PessoaCard({ p, onClick }) {
  return (
    <div className="list-item click" onClick={onClick}>
      <div className="pessoa-av">{initials(p.nome)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="t">{p.nome} {p.tipo === 'parceiro' && <span className="chip chip-yellow" style={{ marginLeft: 6 }}>parceiro</span>}</div>
        <div className="s">{[p.cargo, p.organizacao].filter(Boolean).join(' · ') || '—'}{p.email ? ` · ${p.email}` : ''}{p.telefone ? ` · ${p.telefone}` : ''}</div>
      </div>
      <div className="row wrap" style={{ justifyContent: 'flex-end' }}>{p.frentes.map((k) => <span key={k} className="chip chip-gray" style={{ color: FRENTE[k]?.cor }}>{FRENTE[k]?.label}</span>)}</div>
    </div>
  )
}

export default function Pessoas() {
  const toast = useToast()
  const [lista, setLista] = useState(null)
  const [q, setQ] = useState('')
  const [frente, setFrente] = useState('')
  const [tipo, setTipo] = useState('')
  const [edit, setEdit] = useState(null)
  const load = useCallback(() => {
    api.get(`/api/gestao/pessoas?q=${encodeURIComponent(q)}${frente ? `&frente=${frente}` : ''}`).then(setLista).catch((e) => toast(e.message, 'error'))
  }, [q, frente, toast])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  const itens = (lista || []).filter((p) => !tipo || p.tipo === tipo)
  return (
    <div className="page">
      <Topbar title="Pessoas e parceiros" sub={lista ? `${itens.length}` : ''} right={<>
        <input type="text" placeholder="Buscar nome, empresa ou cargo" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 230 }} />
        <select value={frente} onChange={(e) => setFrente(e.target.value)} style={{ width: 190 }}><option value="">Todas as frentes</option>{FRENTES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
        <select value={tipo} onChange={(e) => setTipo(e.target.value)} style={{ width: 150 }}><option value="">Todos</option><option value="interno">Time interno</option><option value="parceiro">Parceiros</option></select>
        <button className="btn btn-primary btn-sm" onClick={() => setEdit({})}><Icon d={ICONS.plus} /> Nova pessoa</button>
      </>} />
      <div className="page-body">
        {!lista ? <Spinner /> : itens.length === 0 ? <div className="empty">Nenhuma pessoa cadastrada ainda. Cadastre o time de cada frente e os parceiros externos.</div> : itens.map((p) => <PessoaCard key={p.id} p={p} onClick={() => setEdit(p)} />)}
      </div>
      {edit && <PessoaModal item={edit} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load() }} />}
    </div>
  )
}
