import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'
import { Icon, ICONS, Spinner, Topbar, useToast } from '../ui'
import { FRENTES, FRENTE } from '../frentes'
import { dbr, todayISO } from '../format'
import { ReuniaoModal, RECORR } from './gestaoModals'
import { diaMes } from './Home'

const somaDias = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const PERIODOS = { prox30: ['Próximos 30 dias', () => [todayISO(), somaDias(30)]], prox90: ['Próximos 90 dias', () => [todayISO(), somaDias(90)]], passado: ['Últimos 30 dias', () => [somaDias(-30), somaDias(-1)]] }

export function AgendaView({ frente, pessoas, reload }) {
  const toast = useToast()
  const [periodo, setPeriodo] = useState('prox30')
  const [itens, setItens] = useState(null)
  const [edit, setEdit] = useState(null)
  const load = useCallback(() => {
    const [de, ate] = PERIODOS[periodo][1]()
    api.get(`/api/gestao/agenda?de=${de}&ate=${ate}${frente ? `&frente=${frente}` : ''}`).then(setItens).catch((e) => toast(e.message, 'error'))
  }, [periodo, frente, toast])
  useEffect(load, [load])
  const nomes = Object.fromEntries(pessoas.map((p) => [p.id, p.nome]))
  const hoje = todayISO()
  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}>
        <select value={periodo} onChange={(e) => setPeriodo(e.target.value)} style={{ width: 200 }}>{Object.entries(PERIODOS).map(([k, v]) => <option key={k} value={k}>{v[0]}</option>)}</select>
        <span className="spacer" />
        <button className="btn btn-primary btn-sm" onClick={() => setEdit({})}><Icon d={ICONS.plus} /> Nova reunião</button>
      </div>
      {!itens ? <Spinner /> : itens.length === 0 ? <div className="empty">Nenhuma reunião neste período.</div> : itens.map((r) => {
        const d = diaMes(r.data_ocorrencia)
        const passada = r.data_ocorrencia < hoje
        return (
          <div key={r.reuniao_id + r.data_ocorrencia} className="list-item click" onClick={() => setEdit(r)}>
            <div className={'datebox' + (r.data_ocorrencia === hoje ? ' hoje' : '')}><b>{d.dia}</b><span>{d.mes}</span></div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="t">{r.titulo}</div>
              <div className="s">{!frente && <>{FRENTE[r.frente]?.label} · </>}{r.hora || 'sem hora'}{r.recorrencia !== 'nenhuma' ? ` · ${RECORR[r.recorrencia].toLowerCase()}` : ''}{r.local ? ` · ${r.local}` : ''}{r.pessoas.length ? ` · ${r.pessoas.map((i) => nomes[i]).filter(Boolean).join(', ')}` : ''}</div>
            </div>
            {r.realizada ? <span className="chip chip-green">Realizada{r.ata ? ' · com ata' : ''}</span> : passada ? (r.ata ? <span className="chip chip-blue">Com ata</span> : <span className="chip chip-yellow">Sem ata</span>) : null}
          </div>
        )
      })}
      {edit && <ReuniaoModal item={edit} frente={frente} pessoas={pessoas} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); reload && reload() }} />}
    </>
  )
}

export default function Agenda() {
  const [pessoas, setPessoas] = useState([])
  const [frente, setFrente] = useState('')
  useEffect(() => { api.get('/api/gestao/pessoas').then(setPessoas).catch(() => {}) }, [])
  return (
    <div className="page">
      <Topbar title="Agenda" sub="reuniões das 4 frentes" right={
        <select value={frente} onChange={(e) => setFrente(e.target.value)} style={{ width: 210 }}><option value="">Todas as frentes</option>{FRENTES.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select>
      } />
      <div className="page-body"><AgendaView frente={frente} pessoas={pessoas} key={frente} /></div>
    </div>
  )
}
