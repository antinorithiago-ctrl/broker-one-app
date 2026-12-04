import { useEffect, useMemo, useState } from 'react'
import { api } from '../../api'
import { Spinner, useToast } from '../../ui'
import { brl, brlShort, pct, todayISO } from '../../format'

const mesCurto = (m) => { const [y, mm] = m.split('-'); return ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][+mm - 1] + (mm === '01' ? `/${y.slice(2)}` : '') }
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

function periodos() {
  const h = new Date()
  const ini = (a, m) => iso(new Date(a, m, 1))
  return {
    mes: ['Mês atual', ini(h.getFullYear(), h.getMonth()), todayISO()],
    ant: ['Mês anterior', ini(h.getFullYear(), h.getMonth() - 1), iso(new Date(h.getFullYear(), h.getMonth(), 0))],
    tri: ['Últimos 3 meses', ini(h.getFullYear(), h.getMonth() - 2), todayISO()],
    ano: ['Ano atual', ini(h.getFullYear(), 0), todayISO()],
    doze: ['Últimos 12 meses', ini(h.getFullYear(), h.getMonth() - 11), todayISO()],
    custom: ['Personalizado', null, null],
  }
}

const Kpi = ({ l, v, s, red }) => <div className="card"><div className="kpi-label">{l}</div><div className={'kpi-value' + (red ? ' red' : '')}>{v}</div>{s && <div className="muted small">{s}</div>}</div>

function Ranking({ itens, label }) {
  const max = Math.max(1, ...itens.map((i) => i.receita || i.volume_liq || i.solicitadas))
  if (!itens.length) return <div className="empty">Sem movimento no período.</div>
  return (
    <div className="scroll-x"><table className="data-table">
      <thead><tr><th>{label}</th><th>Solic.</th><th>Liquid.</th><th>Volume liquidado</th><th>Receita</th><th>Perdidas</th><th>Conv.</th><th /></tr></thead>
      <tbody>{itens.map((i) => (
        <tr key={i.nome}><td><b>{i.nome}</b></td><td>{i.solicitadas}</td><td>{i.liquidadas}</td><td>{brlShort(i.volume_liq)}</td><td>{brl(i.receita, 0)}</td><td>{i.perdidas}</td>
          <td>{i.conversao === null ? '—' : pct(i.conversao, 0)}</td><td style={{ width: 90 }}><div className="hbar"><i style={{ width: `${((i.receita || i.volume_liq || i.solicitadas) / max) * 100}%` }} /></div></td></tr>
      ))}</tbody></table></div>
  )
}

// Produção do funil de crédito por produto e período. Usado no Gerencial (Crédito PJ › Operações) e na Mesa de Crédito.
export default function Analise({ produtoInicial = '' }) {
  const toast = useToast()
  const P = useMemo(periodos, [])
  const [per, setPer] = useState('ano')
  const [de, setDe] = useState(P.ano[1]); const [ate, setAte] = useState(P.ano[2])
  const [produto, setProduto] = useState(produtoInicial)
  const [rank, setRank] = useState('assessor')
  const [d, setD] = useState(null)
  const [prods, setProds] = useState([])

  useEffect(() => { api.get('/api/termo/config').then((c) => setProds(c.produtos)).catch(() => {}) }, [])
  useEffect(() => {
    if (!de || !ate) return
    setD(null)
    const q = new URLSearchParams({ de, ate }); if (produto) q.set('produto_id', produto)
    api.get('/api/termo/analise?' + q).then(setD).catch((e) => toast(e.message, 'error'))
  }, [de, ate, produto, toast])

  const escolhe = (k) => { setPer(k); if (k !== 'custom') { setDe(P[k][1]); setAte(P[k][2]) } }
  const k = d?.kpis
  const maxMes = d ? Math.max(1, ...d.por_mes.map((m) => m.volume_liq)) : 1
  const maxSol = d ? Math.max(1, ...d.por_mes.map((m) => m.solicitadas)) : 1

  return (
    <div>
      <div className="fil-bar">
        <select value={per} onChange={(e) => escolhe(e.target.value)} style={{ minWidth: 170 }}>{Object.entries(P).map(([id, [l]]) => <option key={id} value={id}>{l}</option>)}</select>
        {per === 'custom' && <><input type="date" value={de} onChange={(e) => setDe(e.target.value)} style={{ width: 160 }} /><span className="muted small">até</span><input type="date" value={ate} onChange={(e) => setAte(e.target.value)} style={{ width: 160 }} /></>}
        <select value={produto} onChange={(e) => setProduto(e.target.value)} style={{ minWidth: 220 }}><option value="">Todos os produtos</option>{prods.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select>
      </div>
      {!d ? <Spinner /> : <>
        <div className="ops-kpis wide">
          <Kpi l="Solicitações recebidas" v={k.solicitadas} s={`${brlShort(k.volume_solicitado)} pedidos`} />
          <Kpi l="Liquidadas" v={k.liquidadas} s={`${brlShort(k.volume_liq)} · ticket ${k.ticket ? brlShort(k.ticket) : '—'}`} />
          <Kpi l="Receita" v={brl(k.receita, 0)} s="das liquidadas no período" />
          <Kpi l="Conversão" v={k.conversao === null ? '—' : pct(k.conversao, 0)} s={`${k.liquidadas} liquidadas · ${k.perdidas} perdidas`} />
          <Kpi l="Ciclo médio" v={k.ciclo_medio_dias === null ? '—' : `${Math.round(k.ciclo_medio_dias)} dias`} s="solicitação → liquidação" />
          <Kpi l="Carteira em aberto hoje" v={k.abertas} s={brlShort(k.volume_aberto)} />
        </div>
        <div className="muted small" style={{ margin: '-4px 0 14px' }}>Solicitações contam pela data da solicitação; liquidadas pela data da receita; perdidas pela data do encerramento. A carteira em aberto é a posição de hoje. Tudo agrupado pelo <b>registro da operação</b> — trocar assessor ou banker no cadastro do cliente não move a produção passada.</div>

        <div className="section-title" style={{ marginTop: 6 }}>Produção por mês</div>
        <div className="card">
          <div className="bars">{d.por_mes.map((m) => (
            <div key={m.mes} className="b" title={`${mesCurto(m.mes)}: ${m.liquidadas} liquidadas · ${brl(m.volume_liq, 0)} · receita ${brl(m.receita, 0)} · ${m.solicitadas} solicitações`}>
              <em>{m.volume_liq ? brlShort(m.volume_liq).replace('R$ ', '') : ''}</em>
              <i style={{ height: `${(m.volume_liq / maxMes) * 100}%` }} /><small>{mesCurto(m.mes)}</small>
            </div>
          ))}</div>
          <div className="muted small" style={{ marginTop: 6 }}>Volume liquidado por mês. Solicitações recebidas: {d.por_mes.map((m) => `${mesCurto(m.mes)} ${m.solicitadas}`).join(' · ')}</div>
        </div>

        <div className="section-title">Por produto</div>
        <div className="scroll-x"><table className="data-table">
          <thead><tr><th>Produto</th><th>Solic.</th><th>Liquid.</th><th>Volume liquidado</th><th>Receita</th><th>Perdidas</th><th>Conv.</th><th>Em aberto</th><th>Vol. em aberto</th></tr></thead>
          <tbody>{d.por_produto.map((p) => (
            <tr key={p.nome} className={p.produto_id ? 'click' : ''} onClick={() => p.produto_id && setProduto(String(p.produto_id))}>
              <td><b>{p.nome}</b></td><td>{p.solicitadas}</td><td>{p.liquidadas}</td><td>{brlShort(p.volume_liq)}</td><td>{brl(p.receita, 0)}</td><td>{p.perdidas}</td>
              <td>{p.conversao === null ? '—' : pct(p.conversao, 0)}</td><td>{p.abertas}</td><td>{brlShort(p.volume_aberto)}</td></tr>
          ))}</tbody></table></div>
        <div className="muted small" style={{ marginTop: 4 }}>Clique em um produto para filtrar.</div>

        <div className="section-title">Quem produziu</div>
        <div className="seg" style={{ marginBottom: 10 }}>{[['assessor', 'Assessor'], ['banker', 'Banker'], ['unidade', 'Unidade'], ['parceiro', 'Parceiro'], ['cliente', 'Cliente']].map(([id, l]) => <button key={id} className={rank === id ? 'on' : ''} onClick={() => setRank(id)}>{l}</button>)}</div>
        <Ranking itens={d.rankings[rank]} label={{ assessor: 'Assessor', banker: 'Banker', unidade: 'Unidade', parceiro: 'Parceiro', cliente: 'Cliente' }[rank]} />

        <div className="an-grid" style={{ marginTop: 6 }}>
          <div>
            <div className="section-title">Carteira em aberto por etapa</div>
            {d.funil_aberto.length === 0 ? <div className="empty">Nada em aberto.</div> : (
              <table className="data-table"><thead><tr><th>Etapa</th><th>Subetapa</th><th>Qtd.</th><th>Valor</th></tr></thead>
                <tbody>{d.funil_aberto.map((f) => <tr key={f.etapa + f.substatus}><td>{f.etapa_label}</td><td>{f.substatus}</td><td>{f.n}</td><td>{brlShort(f.volume)}</td></tr>)}</tbody></table>
            )}
          </div>
          <div>
            <div className="section-title">Por que perdemos</div>
            {d.motivos_perda.length === 0 ? <div className="empty">Nenhuma perda no período.</div> : (
              <table className="data-table"><thead><tr><th>Motivo</th><th>Qtd.</th></tr></thead>
                <tbody>{d.motivos_perda.map((m) => <tr key={m.motivo}><td>{m.motivo}</td><td>{m.n}</td></tr>)}</tbody></table>
            )}
          </div>
        </div>
      </>}
    </div>
  )
}
