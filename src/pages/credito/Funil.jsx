import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Icon, ICONS, Spinner, useToast } from '../../ui'
import { brl, brlShort, dbr, pct } from '../../format'
import OperacaoModal, { LiquidacaoModal, PerdaModal } from './OperacaoModal'
import { ETAPA_COR, FLAGS_VINCULO, nomeOp, primeiro, useCfg, useOpcoes } from './comum'

const LIMITE_COL = 30
const LIMITE_LISTA = 200

function Card({ o, onOpen }) {
  const pend = o.flags.filter((f) => !FLAGS_VINCULO.includes(f)).length
  return (
    <div className={'k-card' + (o.parado ? ' parado' : '')} draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(o.id))} onClick={() => onOpen(o.id)}>
      <div className="k-card-title">{nomeOp(o)}</div>
      <div className="sub">{o.produto}{o.parceiro ? ` · ${o.parceiro}` : ''}{o.ativo_base ? ` · ${o.ativo_base}` : ''}</div>
      <div className="money">{o.volume ? brlShort(o.volume) : <span className="muted" style={{ fontWeight: 500 }}>sem valor</span>}</div>
      <div className="row wrap">
        <span className={'sub-chip' + (o.parado ? ' parado' : '')}>{o.substatus}</span>
        {o.followup_atrasado && <span className="chip chip-red" title="Follow-up atrasado">⏰ {dbr(o.proximo_followup)}</span>}
        {o.followup_hoje && <span className="chip chip-yellow">⏰ hoje</span>}
        {o.proximo_followup && !o.followup_atrasado && !o.followup_hoje && <span className="chip chip-gray">⏰ {dbr(o.proximo_followup)}</span>}
        {pend > 0 && <span className="chip chip-yellow" title="Dados a tratar">⚠ {pend}</span>}
      </div>
      <div className="sub" style={{ marginTop: 6 }}>{[o.registro.assessor && `AAI ${primeiro(o.registro.assessor)}`, o.registro.banker && `Banker ${primeiro(o.registro.banker)}`].filter(Boolean).join(' · ') || '—'}</div>
      {o.etapa === 'perdida' && o.motivo_perda && <div className="sub" style={{ color: 'var(--red)' }}>{o.motivo_perda}</div>}
    </div>
  )
}

export default function Funil({ reloadKey, onNova, abrir }) {
  const toast = useToast()
  const cfg = useCfg()
  const opc = useOpcoes()
  const [ops, setOps] = useState(null)
  const [resumo, setResumo] = useState(null)
  const [users, setUsers] = useState([])
  const [vista, setVista] = useState('quadro')
  const [f, setF] = useState({ q: '', produto: '', owner: '', assessor: '', banker: '', followup: '', qualidade: '', parados: false })
  const [open, setOpen] = useState(abrir || null)
  const [over, setOver] = useState(null)
  const [modal, setModal] = useState(null)   // {tipo, op}
  const [todas, setTodas] = useState({})
  const [versao, setVersao] = useState(0)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))

  const load = useCallback(() => {
    const p = new URLSearchParams()
    if (f.q.trim()) p.set('q', f.q.trim()); if (f.produto) p.set('produto_id', f.produto); if (f.owner) p.set('owner_id', f.owner)
    if (f.assessor) p.set('assessor', f.assessor); if (f.banker) p.set('banker', f.banker); if (f.followup) p.set('followup', f.followup)
    if (f.qualidade) p.set('qualidade', f.qualidade)
    api.get('/api/termo/operacoes?' + p).then(setOps).catch((e) => toast(e.message, 'error'))
    api.get('/api/termo/resumo').then(setResumo).catch(() => {})
  }, [f.q, f.produto, f.owner, f.assessor, f.banker, f.followup, f.qualidade, toast])
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t) }, [load, reloadKey, versao])
  useEffect(() => { api.get('/api/users/lista-simples').then((r) => setUsers(r.filter((u) => u.nivel >= 3 || u.frente === 'credito'))).catch(() => {}) }, [])
  useEffect(() => { if (abrir) setOpen(abrir) }, [abrir])

  const visiveis = useMemo(() => (ops || []).filter((o) => f.parados || !o.parado), [ops, f.parados])
  const escondidas = (ops || []).length - visiveis.length
  const cols = useMemo(() => {
    const m = Object.fromEntries((cfg?.etapas || []).map((e) => [e.id, []])); visiveis.forEach((o) => m[o.etapa]?.push(o)); return m
  }, [visiveis, cfg])

  const mover = async (id, body) => {
    const antes = ops
    setOps((os) => os.map((o) => (o.id === id ? { ...o, etapa: body.etapa, etapa_label: cfg.etapas.find((e) => e.id === body.etapa)?.label } : o)))
    try { await api.patch(`/api/termo/operacoes/${id}`, body); load() } catch (e) { toast(e.message, 'error'); setOps(antes) }
  }
  const drop = (e, etapa) => {
    e.preventDefault(); setOver(null)
    const id = Number(e.dataTransfer.getData('text/plain')); const o = ops.find((x) => x.id === id)
    if (!o || o.etapa === etapa) return
    if (etapa === 'perdida') setModal({ tipo: 'perda', op: o })
    else if (etapa === 'liquidada') setModal({ tipo: 'liq', op: o })
    else mover(id, { etapa })
  }

  const filtrosAtivos = f.q || f.produto || f.owner || f.assessor || f.banker || f.followup || f.qualidade
  return (
    <div>
      {resumo && (
        <div className="ops-kpis wide">
          <div className="card"><div className="kpi-label">Em aberto</div><div className="kpi-value">{resumo.abertas}</div><div className="muted small">{brlShort(resumo.volume_aberto)} · {resumo.ativas} ativas, {resumo.paradas} paradas</div></div>
          <div className="card"><div className="kpi-label">Em formalização</div><div className="kpi-value">{resumo.por_etapa.formalizacao.n}</div><div className="muted small">{brlShort(resumo.por_etapa.formalizacao.volume)}</div></div>
          <div className="card"><div className="kpi-label">Liquidadas no mês</div><div className="kpi-value">{resumo.liquidadas_mes}</div><div className="muted small">{brl(resumo.receita_liquidadas_mes)} de receita</div></div>
          <div className="card"><div className="kpi-label">Follow-ups</div><div className={'kpi-value' + (resumo.followups_atrasados ? ' red' : '')}>{resumo.followups_atrasados}</div><div className="muted small">atrasados · {resumo.followups_hoje} para hoje</div></div>
          <div className="card"><div className="kpi-label">Conversão</div><div className="kpi-value">{resumo.conversao === null ? '—' : pct(resumo.conversao, 0)}</div><div className="muted small">liquidadas ÷ encerradas</div></div>
        </div>
      )}

      <div className="fil-bar">
        <input type="text" placeholder="Buscar cliente, conta, assessor, banker…" value={f.q} onChange={(e) => set('q', e.target.value)} style={{ minWidth: 260 }} />
        <select value={f.produto} onChange={(e) => set('produto', e.target.value)}><option value="">Todos os produtos</option>{(cfg?.produtos || []).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
        <select value={f.assessor} onChange={(e) => set('assessor', e.target.value)}><option value="">Todos os assessores</option>{opc.assessores.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.banker} onChange={(e) => set('banker', e.target.value)}><option value="">Todos os bankers</option>{opc.bankers.map((x) => <option key={x}>{x}</option>)}</select>
        {users.length > 1 && <select value={f.owner} onChange={(e) => set('owner', e.target.value)}><option value="">Responsável: todos</option>{users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}</select>}
        <select value={f.followup} onChange={(e) => set('followup', e.target.value)}><option value="">Follow-up: todos</option><option value="atrasado">Atrasados</option><option value="hoje">Hoje</option><option value="semana">Próximos 7 dias</option><option value="sem">Sem follow-up</option></select>
        <select value={f.qualidade} onChange={(e) => set('qualidade', e.target.value)}><option value="">Dados: todos</option><option value="any">Com pendência</option>{(cfg?.flags || []).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
        {filtrosAtivos && <button className="btn btn-ghost btn-sm" onClick={() => setF((s) => ({ q: '', produto: '', owner: '', assessor: '', banker: '', followup: '', qualidade: '', parados: s.parados }))}>Limpar filtros</button>}
        <span className="spacer" />
        <div className="seg"><button className={vista === 'quadro' ? 'on' : ''} onClick={() => setVista('quadro')}>Quadro</button><button className={vista === 'lista' ? 'on' : ''} onClick={() => setVista('lista')}>Lista</button></div>
        <button className="btn btn-primary btn-sm" onClick={onNova}><Icon d={ICONS.plus} /> Nova solicitação</button>
      </div>
      <div className="row wrap" style={{ marginBottom: 12 }}>
        <label className="broker-checkbox-label"><input type="checkbox" checked={f.parados} onChange={(e) => set('parados', e.target.checked)} /> Mostrar gelados e stand-by{!f.parados && escondidas > 0 ? ` (${escondidas} escondidos)` : ''}</label>
        {ops && <span className="muted small">{visiveis.length} operações{filtrosAtivos ? ' com os filtros aplicados' : ''}</span>}
      </div>

      {!ops || !cfg ? <Spinner /> : vista === 'quadro' ? (
        <div style={{ overflowX: 'auto', paddingBottom: 8 }}>
          <div className="crm-board quatro">
            {cfg.etapas.map((e) => {
              const vol = cols[e.id].reduce((s, o) => s + (o.volume || 0), 0)
              return (
                <div key={e.id} className={'k-col crm-col' + (over === e.id ? ' drag-over' : '')} onDragOver={(ev) => { ev.preventDefault(); setOver(e.id) }} onDragLeave={() => setOver(null)} onDrop={(ev) => drop(ev, e.id)}>
                  <div className="k-col-header"><div className="k-col-header-left"><span className="k-col-name">{e.label}</span></div><span className="k-col-count">{cols[e.id].length}</span></div>
                  <div className="muted small" style={{ padding: '0 12px 4px' }}>{brlShort(vol)}</div>
                  <div className="k-col-body">
                    {(todas[e.id] ? cols[e.id] : cols[e.id].slice(0, LIMITE_COL)).map((o) => <Card key={o.id} o={o} onOpen={setOpen} />)}
                    {cols[e.id].length > LIMITE_COL && <button className="btn btn-ghost btn-sm" onClick={() => setTodas((s) => ({ ...s, [e.id]: !s[e.id] }))}>{todas[e.id] ? 'Mostrar menos' : `Ver todas (${cols[e.id].length})`}</button>}
                    {cols[e.id].length === 0 && <div className="k-col-empty">Vazio</div>}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="scroll-x">
          <table className="data-table">
            <thead><tr><th>Solicitada</th><th>Cliente</th><th>Produto</th><th>Parceiro</th><th>Valor</th><th>Etapa</th><th>Assessor</th><th>Banker</th><th>Follow-up</th><th>Dados</th></tr></thead>
            <tbody>{visiveis.slice(0, todas.lista ? 5000 : LIMITE_LISTA).map((o) => {
              const pend = o.flags.filter((x) => !FLAGS_VINCULO.includes(x)).length
              return (
                <tr key={o.id} className="click" onClick={() => setOpen(o.id)}>
                  <td>{dbr(o.created_at)}</td><td><b>{nomeOp(o)}</b></td><td>{o.produto}</td><td>{o.parceiro || '—'}</td><td>{o.volume ? brl(o.volume, 0) : '—'}</td>
                  <td><span className={'chip ' + ETAPA_COR[o.etapa]}>{o.etapa_label}</span> <span className="muted small">{o.substatus}</span></td>
                  <td>{o.registro.assessor || '—'}</td><td>{o.registro.banker || '—'}</td>
                  <td>{o.proximo_followup ? <span className={'chip ' + (o.followup_atrasado ? 'chip-red' : 'chip-gray')}>{dbr(o.proximo_followup)}</span> : '—'}</td>
                  <td>{pend > 0 ? <span className="chip chip-yellow">⚠ {pend}</span> : <span className="muted">—</span>}</td>
                </tr>
              )
            })}</tbody>
          </table>
          {visiveis.length > LIMITE_LISTA && !todas.lista && <div style={{ marginTop: 8 }}><button className="btn btn-ghost btn-sm" onClick={() => setTodas((s) => ({ ...s, lista: true }))}>Mostrar todas ({visiveis.length})</button></div>}
          {visiveis.length === 0 && <div className="empty" style={{ marginTop: 10 }}>Nenhuma operação com estes filtros.</div>}
        </div>
      )}

      {open && <OperacaoModal id={open} onClose={() => setOpen(null)} onChanged={() => setVersao((v) => v + 1)} />}
      {modal?.tipo === 'perda' && cfg && <PerdaModal cfg={cfg} onClose={() => setModal(null)} onOk={(sub, m) => { mover(modal.op.id, { etapa: 'perdida', substatus: sub, motivo_perda: m }); setModal(null) }} />}
      {modal?.tipo === 'liq' && <LiquidacaoModal op={modal.op} onClose={() => setModal(null)} onOk={(d) => { mover(modal.op.id, { etapa: 'liquidada', ...d }); setModal(null) }} />}
    </div>
  )
}
