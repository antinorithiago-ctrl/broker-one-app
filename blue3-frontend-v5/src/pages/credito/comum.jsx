import { useEffect, useState } from 'react'
import { api } from '../../api'

export const ETAPA_COR = { negociacao: 'chip-blue', formalizacao: 'chip-yellow', liquidada: 'chip-green', perdida: 'chip-red' }
export const nomeOp = (o) => o.registro?.cliente_nome || o.nome_avulso || o.cliente?.nome || '—'
export const primeiro = (n) => (n || '').split(' ')[0]
// avisos de qualidade que são "esperados" enquanto os clientes não estão ligados à base
export const FLAGS_VINCULO = ['sem_cadastro', 'sem_documento']

export function useCfg() {
  const [cfg, setCfg] = useState(null)
  useEffect(() => { api.get('/api/termo/config').then(setCfg).catch(() => {}) }, [])
  return cfg
}

export function useOpcoes() {
  const [o, setO] = useState({ assessores: [], bankers: [], unidades: [], parceiros: [] })
  useEffect(() => { api.get('/api/termo/registro/opcoes').then(setO).catch(() => {}) }, [])
  return o
}

export const TIPO_EVENTO = {
  criada: 'Criada', etapa: 'Etapa', nota: 'Nota', devolutiva: 'Devolutiva', parceiro: 'Parceiro', simulacao: 'Simulação',
  registro: 'Registro', editada: 'Edição', importada: 'Importação', followup: 'Follow-up',
}

// Busca de cliente na base (conta XP, nome, CNPJ ou assessor)
export function ClienteBusca({ valor, onPick, onClear, placeholder = 'Buscar na base de clientes (nome, conta XP ou CNPJ)' }) {
  const [q, setQ] = useState('')
  const [sug, setSug] = useState([])
  useEffect(() => {
    if (valor || q.trim().length < 2) return setSug([])
    const t = setTimeout(() => api.get(`/api/clientes/?q=${encodeURIComponent(q)}&limit=8`).then((r) => setSug(r.itens)).catch(() => {}), 250)
    return () => clearTimeout(t)
  }, [q, valor])
  if (valor) {
    return (
      <div className="row" style={{ gap: 8 }}>
        <span className="chip chip-green">{valor.nome} · {valor.conta_xp}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQ(''); onClear() }}>Trocar</button>
      </div>
    )
  }
  return (
    <div style={{ position: 'relative' }}>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
      {sug.length > 0 && <div className="suggest">{sug.map((c) => (
        <div key={c.id} onClick={() => { onPick(c); setSug([]) }}><span>{c.nome}</span><span className="muted mono small">{c.conta_xp}</span></div>
      ))}</div>}
    </div>
  )
}
