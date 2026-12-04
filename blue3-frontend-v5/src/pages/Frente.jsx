import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { api } from '../api'
import { Icon, ICONS, Spinner, Topbar, useToast } from '../ui'
import { FRENTE } from '../frentes'
import { brl, brlShort, dbr, pct } from '../format'
import { PautaModal, ProdutoModal, PessoaModal, PAUTA_STATUS, PRIO_CHIP, PRIO_LABEL, PROD_STATUS } from './gestaoModals'
import { PessoaCard } from './Pessoas'
import { AgendaView } from './Agenda'
import { todayISO } from '../format'
import Analise from './credito/Analise'

function OperacoesGerencial() {
  return (
    <div>
      <div className="list-item click" onClick={() => { window.location.hash = '#/credito/mesa' }} style={{ maxWidth: 760 }}>
        <div style={{ flex: 1 }}><div className="t">Mesa de Crédito</div><div className="s">Solicitações, funil, simulador do Termo Caixa e importação da planilha</div></div>
        <span className="chip chip-blue">Abrir</span>
      </div>
      <div className="section-title" style={{ marginTop: 18 }}>Produção por produto e período</div>
      <Analise />
    </div>
  )
}

const ST_PAUTA = { aberta: 'chip-blue', em_andamento: 'chip-blue', aguardando: 'chip-yellow', resolvida: 'chip-green' }
const ST_TASK = { urgente: 'Urgência', a_fazer: 'A fazer', em_andamento: 'Em andamento', aguardando: 'Aguardando', concluido: 'Concluído' }

export default function Frente() {
  const { key } = useParams()
  const f = FRENTE[key]
  const toast = useToast()
  const [tab, setTab] = useState('pautas')
  const [produtos, setProdutos] = useState(null)
  const [pautas, setPautas] = useState(null)
  const [pessoasTodas, setPessoasTodas] = useState(null)
  const [tarefas, setTarefas] = useState(null)
  const [verResolvidas, setVerResolvidas] = useState(false)
  const [edit, setEdit] = useState(null)

  const load = useCallback(() => {
    const err = (e) => toast(e.message, 'error')
    api.get(`/api/gestao/produtos?frente=${key}`).then(setProdutos).catch(err)
    api.get(`/api/gestao/pautas?frente=${key}`).then(setPautas).catch(err)
    api.get('/api/gestao/pessoas').then(setPessoasTodas).catch(err)
    api.get(`/api/pilott/tasks?frente=${key}`).then(setTarefas).catch(err)
  }, [key, toast])
  useEffect(() => { setProdutos(null); setPautas(null); setTarefas(null); setTab('pautas'); load() }, [load])
  if (!f) return <Navigate to="/" replace />

  const pessoas = (pessoasTodas || []).filter((p) => p.frentes.includes(key))
  const nomeProd = Object.fromEntries((produtos || []).map((p) => [p.id, p.nome]))
  const nomePes = Object.fromEntries((pessoasTodas || []).map((p) => [p.id, p.nome]))
  const abertas = (pautas || []).filter((p) => p.status !== 'resolvida')
  const resolvidas = (pautas || []).filter((p) => p.status === 'resolvida')
  const tabela = [['pautas', 'Pautas', abertas.length], ['produtos', 'Produtos', produtos?.length], ['pessoas', 'Pessoas e parceiros', pessoas.length], ['agenda', 'Agenda'], ...(key === 'credito' ? [['operacoes', 'Operações']] : []), ['tarefas', 'Tarefas', (tarefas || []).filter((t) => t.status !== 'concluido').length]]
  const novo = { pautas: 'Nova pauta', produtos: 'Novo produto', pessoas: 'Nova pessoa' }[tab]
  const fechar = () => { setEdit(null); load() }
  const hoje = todayISO()

  return (
    <div className="page">
      <Topbar title={f.label} right={novo && <button className="btn btn-primary btn-sm" onClick={() => setEdit({ kind: tab })}><Icon d={ICONS.plus} /> {novo}</button>} />
      <div className="tabs">{tabela.map(([id, nome, n]) => <button key={id} className={'tab' + (tab === id ? ' active' : '')} onClick={() => setTab(id)}>{nome}{n !== undefined && <small>{n}</small>}</button>)}</div>
      <div className="page-body">
        {tab === 'pautas' && (!pautas ? <Spinner /> : <>
          {abertas.length === 0 ? <div className="empty">Nenhuma pauta aberta. Use “Nova pauta” para registrar cada assunto em andamento nesta frente.</div> : abertas.map((p) => (
            <div key={p.id} className="list-item click" onClick={() => setEdit({ kind: 'pautas', ...p })}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="t">{p.titulo}</div>
                <div className="s">{[p.produto_id && nomeProd[p.produto_id], p.pessoas.map((i) => nomePes[i]).filter(Boolean).join(', '), p.eventos[0] && `último andamento: ${dbr(p.eventos[0].data)}`, p.tarefas_abertas ? `${p.tarefas_abertas} tarefa(s)` : null].filter(Boolean).join(' · ') || 'Sem detalhes ainda'}</div>
              </div>
              {p.prazo && <span className={'chip ' + (p.prazo < hoje ? 'chip-red' : 'chip-gray')}>{dbr(p.prazo)}</span>}
              <span className={'chip ' + PRIO_CHIP[p.prioridade]}>{PRIO_LABEL[p.prioridade]}</span>
              <span className={'chip ' + ST_PAUTA[p.status]}>{PAUTA_STATUS[p.status]}</span>
            </div>
          ))}
          {resolvidas.length > 0 && <>
            <div className="section-title" style={{ cursor: 'pointer' }} onClick={() => setVerResolvidas(!verResolvidas)}>{verResolvidas ? '▾' : '▸'} Resolvidas ({resolvidas.length})</div>
            {verResolvidas && resolvidas.map((p) => (
              <div key={p.id} className="list-item click" onClick={() => setEdit({ kind: 'pautas', ...p })}><div className="t" style={{ flex: 1, color: 'var(--text-3)' }}>{p.titulo}</div><span className="chip chip-green">Resolvida</span></div>
            ))}
          </>}
        </>)}

        {tab === 'produtos' && (!produtos ? <Spinner /> : produtos.length === 0 ? <div className="empty">Nenhum produto cadastrado. Liste aqui o que é trabalhado nesta frente (ex.: produtos e o parceiro de cada um).</div> : produtos.map((p) => (
          <div key={p.id} className="list-item click" onClick={() => setEdit({ kind: 'produtos', ...p })}>
            <div style={{ flex: 1, minWidth: 0 }}><div className="t">{p.nome}</div><div className="s">{[p.parceiro && `Parceiro: ${p.parceiro}`, p.descricao].filter(Boolean).join(' · ') || '—'}</div></div>
            <span className={'chip ' + (p.status === 'ativo' ? 'chip-green' : p.status === 'estruturando' ? 'chip-yellow' : 'chip-gray')}>{PROD_STATUS[p.status]}</span>
          </div>
        )))}

        {tab === 'pessoas' && (!pessoasTodas ? <Spinner /> : pessoas.length === 0 ? <div className="empty">Ninguém vinculado a esta frente ainda. Cadastre o time e os parceiros.</div> : pessoas.map((p) => <PessoaCard key={p.id} p={p} onClick={() => setEdit({ kind: 'pessoas', ...p })} />))}

        {tab === 'operacoes' && <OperacoesGerencial />}

        {tab === 'agenda' && <AgendaView frente={key} pessoas={pessoasTodas || []} reload={load} />}

        {tab === 'tarefas' && (!tarefas ? <Spinner /> : <>
          <div className="row" style={{ marginBottom: 12 }}><span className="muted small">Tarefas do Pilott vinculadas a esta frente.</span><span className="spacer" /><Link to="/pilott" className="btn btn-ghost btn-sm">Abrir Pilott</Link></div>
          {tarefas.length === 0 ? <div className="empty">Nenhuma tarefa nesta frente. No Pilott, escolha “{f.label}” ao criar a tarefa.</div> : tarefas.filter((t) => t.status !== 'concluido').map((t) => (
            <div key={t.id} className="list-item">
              <div style={{ flex: 1, minWidth: 0 }}><div className="t">{t.title}</div><div className="s">{[t.produto_id && nomeProd[t.produto_id], t.aguardando_pessoa && `aguardando ${t.aguardando_pessoa}`].filter(Boolean).join(' · ') || '—'}</div></div>
              {t.due_date && <span className={'chip ' + (t.due_date < hoje ? 'chip-red' : 'chip-gray')}>{dbr(t.due_date)}</span>}
              <span className="chip chip-blue">{ST_TASK[t.status]}</span>
            </div>
          ))}
        </>)}
      </div>

      {edit?.kind === 'pautas' && <PautaModal item={edit} frente={key} produtos={produtos || []} pessoas={pessoasTodas || []} onClose={() => setEdit(null)} onSaved={fechar} />}
      {edit?.kind === 'produtos' && <ProdutoModal item={edit} frente={key} onClose={() => setEdit(null)} onSaved={fechar} />}
      {edit?.kind === 'pessoas' && <PessoaModal item={edit} frente={key} onClose={() => setEdit(null)} onSaved={fechar} />}
    </div>
  )
}
