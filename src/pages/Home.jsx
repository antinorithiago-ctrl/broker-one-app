import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../auth'
import { Icon, Spinner, useToast } from '../ui'
import { FRENTE } from '../frentes'
import { brlShort, dbr } from '../format'

export const diaMes = (iso) => {
  const d = new Date(iso + 'T12:00:00')
  return { dia: d.getDate(), mes: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '') }
}

export default function Home() {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [p, setP] = useState(null)
  useEffect(() => { api.get('/api/gestao/painel').then(setP).catch((e) => toast(e.message, 'error')) }, [toast])
  const h = new Date().getHours()
  const saud = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
  const nome = (user.name || user.username).split(' ')[0]
  if (!p) return <div className="page active"><Spinner /></div>
  const tot = (k) => p.frentes.reduce((a, f) => a + f[k], 0)
  return (
    <div className="page active">
      <div className="page-body">
        <div className="home">
          <div className="home-head">
            <div>
              <div className="home-kicker">Gestão PJ</div>
              <div className="home-title">{saud}, {nome}</div>
              <div className="home-date">{new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
            </div>
            <Link to="/pilott" className="btn btn-primary" style={{ textDecoration: 'none' }}>Abrir Pilott</Link>
          </div>
          <div className="home-kpis">
            <div className="kpi-card hero"><div className="kpi-label">Pautas abertas</div><div className="kpi-value">{tot('pautas_abertas')}</div><div className="kpi-sub">{tot('pautas_alta')} de prioridade alta</div></div>
            <div className="kpi-card"><div className="kpi-label">Tarefas abertas</div><div className="kpi-value">{tot('tarefas_abertas')}</div><div className="kpi-sub">{tot('aguardando')} aguardando alguém</div></div>
            <div className="kpi-card"><div className="kpi-label">Tarefas atrasadas</div><div className={'kpi-value' + (tot('tarefas_atrasadas') ? ' red' : '')}>{tot('tarefas_atrasadas')}</div><div className="kpi-sub">prazo vencido</div></div>
            <div className="kpi-card"><div className="kpi-label">Reuniões em 14 dias</div><div className="kpi-value">{p.reunioes.length}</div><div className="kpi-sub">{p.reunioes_sem_ata.length} passadas sem ata</div></div>
          </div>

        <div className="frente-grid">
          {p.frentes.map((f) => {
            const m = FRENTE[f.key]
            return (
              <div key={f.key} className="card click" onClick={() => nav(`/frente/${f.key}`)}>
                <div className="frente-head">
                  <div className="frente-icon" style={{ background: m.cor }}><Icon d={m.icon} size={21} sw={1.8} /></div>
                  <div className="frente-name">{f.label}</div>
                </div>
                <div className="stat-row">
                  <div className="stat"><b>{f.produtos}</b><span>produtos</span></div>
                  <div className="stat"><b>{f.pautas_abertas}</b><span>pautas</span></div>
                  <div className="stat"><b className={f.tarefas_atrasadas ? 'red' : ''}>{f.tarefas_abertas}</b><span>tarefas</span></div>
                  <div className="stat"><b>{f.pessoas}</b><span>pessoas</span></div>
                </div>
                {f.operacoes && <div className="small" style={{ marginBottom: 8 }}><b>{f.operacoes.abertas}</b> operações em aberto · {brlShort(f.operacoes.volume_aberto)} · <b>{f.operacoes.liquidadas_mes}</b> liquidadas no mês{f.operacoes.followups_atrasados ? <> · <span style={{ color: 'var(--red)' }}>{f.operacoes.followups_atrasados} follow-ups atrasados</span></> : null}</div>}
                <div className="small muted">
                  {f.proxima_reuniao ? <>Próxima reunião: <b style={{ color: 'var(--text)' }}>{f.proxima_reuniao.titulo}</b> · {dbr(f.proxima_reuniao.data)}{f.proxima_reuniao.hora ? ` ${f.proxima_reuniao.hora}` : ''}</> : 'Sem reunião agendada nos próximos 14 dias'}
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div>
            <div className="section-title">Próximas reuniões</div>
            {p.reunioes.length === 0 ? <div className="empty">Nenhuma reunião nos próximos 14 dias. Cadastre em Agenda.</div> : p.reunioes.map((r) => {
              const d = diaMes(r.data_ocorrencia)
              return (
                <div key={r.reuniao_id + r.data_ocorrencia} className="list-item click" onClick={() => nav('/agenda')}>
                  <div className={'datebox' + (r.data_ocorrencia === p.hoje ? ' hoje' : '')}><b>{d.dia}</b><span>{d.mes}</span></div>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="t">{r.titulo}</div><div className="s">{FRENTE[r.frente]?.label}{r.hora ? ` · ${r.hora}` : ''}</div></div>
                </div>
              )
            })}
            {p.reunioes_sem_ata.length > 0 && <>
              <div className="section-title">Reuniões passadas sem ata</div>
              {p.reunioes_sem_ata.map((r) => (
                <div key={r.reuniao_id + r.data_ocorrencia} className="list-item click" onClick={() => nav('/agenda')}>
                  <span className="chip chip-yellow">{dbr(r.data_ocorrencia)}</span><div className="t">{r.titulo}</div>
                </div>
              ))}
            </>}
          </div>
          <div>
            <div className="section-title">Tarefas atrasadas</div>
            {p.tarefas_atrasadas.length === 0 ? <div className="empty">Nada atrasado. 👏</div> : p.tarefas_atrasadas.map((t) => (
              <div key={t.id} className="list-item click" onClick={() => nav('/pilott')}>
                <span className="chip chip-red">{dbr(t.due_date)}</span>
                <div style={{ flex: 1, minWidth: 0 }}><div className="t">{t.title}</div><div className="s">{t.frente_label}</div></div>
              </div>
            ))}
            {p.aguardando.length > 0 && <>
              <div className="section-title">Aguardando retorno</div>
              {p.aguardando.map((t) => (
                <div key={t.id} className="list-item click" onClick={() => nav('/pilott')}>
                  <span className="chip chip-blue">{t.pessoa || 'alguém'}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="t">{t.title}</div><div className="s">{t.frente_label}</div></div>
                </div>
              ))}
            </>}
            {p.pautas_paradas.length > 0 && <>
              <div className="section-title">Pautas paradas há mais de 14 dias</div>
              {p.pautas_paradas.map((x) => (
                <div key={x.id} className="list-item click" onClick={() => nav(`/frente/${x.frente}`)}>
                  <span className="chip chip-gray">{dbr(x.atualizada_em)}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><div className="t">{x.titulo}</div><div className="s">{x.frente_label}</div></div>
                </div>
              ))}
            </>}
          </div>
        </div>
        </div>
      </div>
    </div>
  )
}
