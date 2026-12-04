import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import { Field, Icon, ICONS, Modal, Spinner, useCopy, useToast } from '../../ui'
import { brl, brlShort, dbr, dtime, parseBR, pct, toMoneyText, todayISO } from '../../format'
import Simulador from './Simulador'
import { ClienteBusca, ETAPA_COR, FLAGS_VINCULO, TIPO_EVENTO, nomeOp, useCfg, useOpcoes } from './comum'

const dataIso = (v) => (v ? v.slice(0, 10) : '')

function PerdaModal({ cfg, onClose, onOk }) {
  const [m, setM] = useState('')
  const [sub, setSub] = useState('Recusada pelo cliente')
  return (
    <Modal title="Marcar como perdida" onClose={onClose} width={460}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-danger" disabled={!m.trim()} onClick={() => onOk(sub, m.trim())}>Confirmar perda</button></>}>
      <Field label="Quem recusou / como terminou"><select value={sub} onChange={(e) => setSub(e.target.value)}>{cfg.etapas.find((e) => e.id === 'perdida').substatus.map((s) => <option key={s}>{s}</option>)}</select></Field>
      <Field label="Motivo da perda *" style={{ marginTop: 10 }}><textarea rows={3} value={m} onChange={(e) => setM(e.target.value)} autoFocus placeholder="Ex.: taxa acima da concorrência, cliente desistiu, sem garantias, imóvel não aprovado…" /></Field>
    </Modal>
  )
}

function LiquidacaoModal({ op, onClose, onOk }) {
  const [vol, setVol] = useState(op.volume ? toMoneyText(op.volume) : '')
  const [rec, setRec] = useState(op.receita_bruta ? toMoneyText(op.receita_bruta) : '')
  const [data, setData] = useState(dataIso(op.data_receita) || todayISO())
  return (
    <Modal title="Liquidar operação" onClose={onClose} width={460}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={() => onOk({ volume: parseBR(vol) ?? 0, receita_bruta: parseBR(rec) ?? 0, data_receita: data })}>Confirmar liquidação</button></>}>
      <div className="form-grid">
        <Field label="Valor liquidado (R$)"><input type="text" value={vol} onChange={(e) => setVol(e.target.value)} /></Field>
        <Field label="Receita (R$)" hint="Receita bruta gerada pela operação"><input type="text" value={rec} onChange={(e) => setRec(e.target.value)} /></Field>
        <Field label="Data da receita"><input type="date" value={data} onChange={(e) => setData(e.target.value)} /></Field>
      </div>
      <div className="muted small" style={{ marginTop: 8 }}>A data da receita é a que entra na produção do período no Gerencial.</div>
    </Modal>
  )
}

function EditarModal({ op, cfg, onClose, onSaved }) {
  const toast = useToast(); const opc = useOpcoes()
  const r = op.registro
  const [f, setF] = useState({
    produto_id: op.produto_id || '', volume: toMoneyText(op.volume), receita_bruta: toMoneyText(op.receita_bruta), parceiro: op.parceiro || '',
    ativo_base: op.ativo_base || '', canal: op.solicitante.canal || '', solicitante_tipo: op.solicitante.tipo || '', solicitante_nome: op.solicitante.nome || '',
    data_solicitacao: dataIso(op.created_at), data_receita: dataIso(op.data_receita),
    cliente_nome: r.cliente_nome || '', cliente_doc: r.cliente_doc || '', conta: r.conta || '', assessor: r.assessor || '', banker: r.banker || '',
    unidade: r.unidade || '', atendimento: r.atendimento || '',
  })
  const [err, setErr] = useState('')
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const salvar = async () => {
    const body = {
      produto_id: Number(f.produto_id), volume: parseBR(f.volume) ?? 0, receita_bruta: parseBR(f.receita_bruta) ?? 0, parceiro: f.parceiro,
      ativo_base: f.ativo_base, canal: f.canal, solicitante_tipo: f.solicitante_tipo, solicitante_nome: f.solicitante_nome,
      data_solicitacao: f.data_solicitacao || null, cliente_nome: f.cliente_nome, cliente_doc: f.cliente_doc, conta: f.conta,
      assessor: f.assessor, banker: f.banker, unidade: f.unidade, atendimento: f.atendimento,
    }
    if (op.etapa === 'liquidada') body.data_receita = f.data_receita || null
    try { const x = await api.patch(`/api/termo/operacoes/${op.id}`, body); toast('Dados atualizados.'); onSaved(x) } catch (e) { setErr(e.message) }
  }
  return (
    <Modal title="Editar dados da operação" onClose={onClose} width={780}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><button className="btn btn-primary" onClick={salvar}>Salvar</button></>}>
      <datalist id="e-ass">{opc.assessores.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="e-bk">{opc.bankers.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="e-un">{opc.unidades.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="e-pc">{opc.parceiros.map((x) => <option key={x} value={x} />)}</datalist>
      <div className="form-section-label" style={{ marginBottom: 8 }}>Operação</div>
      <div className="form-grid">
        <Field label="Produto"><select value={f.produto_id} onChange={(e) => set('produto_id', e.target.value)}>{cfg.produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Field>
        <Field label="Parceiro"><input type="text" list="e-pc" value={f.parceiro} onChange={(e) => set('parceiro', e.target.value)} /></Field>
        <Field label="Valor (R$)"><input type="text" value={f.volume} onChange={(e) => set('volume', e.target.value)} /></Field>
        <Field label="Receita (R$)"><input type="text" value={f.receita_bruta} onChange={(e) => set('receita_bruta', e.target.value)} /></Field>
        <Field label="Data da solicitação"><input type="date" value={f.data_solicitacao} onChange={(e) => set('data_solicitacao', e.target.value)} /></Field>
        {op.etapa === 'liquidada' && <Field label="Data da receita"><input type="date" value={f.data_receita} onChange={(e) => set('data_receita', e.target.value)} /></Field>}
        <Field label="Ativo base"><input type="text" value={f.ativo_base} onChange={(e) => set('ativo_base', e.target.value.toUpperCase())} /></Field>
        <Field label="Canal"><select value={f.canal} onChange={(e) => set('canal', e.target.value)}><option value="">—</option>{cfg.canais.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Quem solicitou"><select value={f.solicitante_tipo} onChange={(e) => set('solicitante_tipo', e.target.value)}><option value="">—</option>{cfg.solicitantes.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Nome de quem solicitou"><input type="text" value={f.solicitante_nome} onChange={(e) => set('solicitante_nome', e.target.value)} /></Field>
      </div>
      <div className="form-section-label" style={{ margin: '18px 0 4px' }}>Registro da operação</div>
      <div className="alert warn" style={{ margin: '6px 0 10px' }}>Isto corrige o registro desta operação (o que valeu na solicitação). Fica no histórico e muda a produção dela por assessor/banker no Gerencial. Para trocar o assessor de um cliente daqui para frente, edite o cadastro em Clientes — as operações antigas não mudam.</div>
      <div className="form-grid">
        <Field label="Cliente"><input type="text" value={f.cliente_nome} onChange={(e) => set('cliente_nome', e.target.value)} /></Field>
        <Field label="CPF/CNPJ"><input type="text" value={f.cliente_doc} onChange={(e) => set('cliente_doc', e.target.value)} /></Field>
        <Field label="Conta XP"><input type="text" value={f.conta} onChange={(e) => set('conta', e.target.value)} /></Field>
        <Field label="Atendimento"><select value={f.atendimento} onChange={(e) => set('atendimento', e.target.value)}><option value="">—</option><option>Banker</option><option>Advisor</option></select></Field>
        <Field label="Assessor"><input type="text" list="e-ass" value={f.assessor} onChange={(e) => set('assessor', e.target.value)} /></Field>
        <Field label="Banker"><input type="text" list="e-bk" value={f.banker} onChange={(e) => set('banker', e.target.value)} /></Field>
        <Field label="Unidade / equipe"><input type="text" list="e-un" value={f.unidade} onChange={(e) => set('unidade', e.target.value)} /></Field>
      </div>
      {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
    </Modal>
  )
}

const resumoSim = (s) => s.tipo === 'bullet'
  ? `Líquido D+2 ${brl(s.resultado.fluxo_d2.total_liquido)} · CET ${pct(s.resultado.cet)} · ${s.resultado.entrada.prazo_dc}d`
  : `Líquido ${brl(s.resultado.total.liquido_d2)} · CET ${pct(s.resultado.total.cet_tir ?? s.resultado.total.cet_mediana)} a.a. · ${s.resultado.entrada.parcelas}x`

export default function OperacaoModal({ id, onClose, onChanged, abrirSimulacao }) {
  const toast = useToast(); const copy = useCopy()
  const cfg = useCfg()
  const [op, setOp] = useState(null)
  const [obs, setObs] = useState('')
  const [modal, setModal] = useState(null)   // perda | liquidacao | editar | nova | saidas
  const [saidas, setSaidas] = useState(null)
  const [cp, setCp] = useState({ tipo: 'devolutiva', destinatario: 'Assessor', texto: '', simulacao_id: '', proximo_followup: '' })
  const [vincular, setVincular] = useState(false)

  const aplica = (r) => { setOp(r); setObs(r.observacoes); onChanged && onChanged() }
  const load = useCallback(() => api.get(`/api/termo/operacoes/${id}`).then((r) => { setOp(r); setObs(r.observacoes) }).catch((e) => toast(e.message, 'error')), [id, toast])
  useEffect(() => { load() }, [load])
  useEffect(() => { if (abrirSimulacao && op) setModal('nova') }, [abrirSimulacao, op?.id]) // eslint-disable-line

  const patch = async (body) => { try { aplica(await api.patch(`/api/termo/operacoes/${id}`, body)); return true } catch (e) { toast(e.message, 'error'); return false } }
  const mudaEtapa = (etapa) => {
    if (etapa === 'perdida') return setModal('perda')
    if (etapa === 'liquidada') return setModal('liquidacao')
    patch({ etapa })
  }
  const textos = async (s) => { try { setSaidas({ s, ...(await api.get(`/api/termo/simulacoes/${s.id}/saidas`)) }); setModal('saidas') } catch (e) { toast(e.message, 'error') } }
  const pdf = async (s) => { try { const b = await api.blobGet(`/api/termo/simulacoes/${s.id}/pdf`); window.open(URL.createObjectURL(b), '_blank') } catch (e) { toast(e.message, 'error') } }
  const excluir = async () => {
    if (!window.confirm('Excluir esta operação, as simulações e o histórico? Não dá para desfazer.')) return
    try { await api.del(`/api/termo/operacoes/${id}`); onChanged && onChanged(); onClose() } catch (e) { toast(e.message, 'error') }
  }
  const registrar = async () => {
    if (!cp.texto.trim()) return toast('Escreva o texto do registro.', 'error')
    const body = { tipo: cp.tipo, texto: cp.texto, proximo_followup: cp.proximo_followup || undefined }
    if (cp.tipo === 'devolutiva') { body.destinatario = cp.destinatario; if (cp.simulacao_id) body.simulacao_id = Number(cp.simulacao_id) }
    try { aplica(await api.post(`/api/termo/operacoes/${id}/eventos`, body)); setCp((s) => ({ ...s, texto: '', simulacao_id: '', proximo_followup: '' })); toast('Registrado.') } catch (e) { toast(e.message, 'error') }
  }
  const enviarSim = (s, dest) => { setCp({ tipo: 'devolutiva', destinatario: dest, texto: `Segue a simulação v${s.versao} (${resumoSim(s)}).`, simulacao_id: String(s.id), proximo_followup: '' }); document.getElementById('compose-box')?.scrollIntoView({ behavior: 'smooth' }) }

  if (!op || !cfg) return <Modal title="Operação" onClose={onClose}><Spinner /></Modal>
  const prod = cfg.produtos.find((p) => p.id === op.produto_id)
  const temSim = !!prod?.simulador
  const r = op.registro
  const etapa = cfg.etapas.find((e) => e.id === op.etapa)
  const flags = op.flags.filter((f) => !FLAGS_VINCULO.includes(f))
  const flagLabel = Object.fromEntries(cfg.flags.map((f) => [f.id, f.label]))
  const cadastroDifere = op.cliente && ((op.cliente.assessor || '') !== (r.assessor || '') || (op.cliente.banker || '') !== (r.banker || ''))
  const ultima = op.simulacoes[op.simulacoes.length - 1]
  const extras = Object.entries(op.extras || {})
  const hoje = todayISO()

  if (modal === 'nova') return (
    <Modal title={`Simulação – ${nomeOp(op)}`} onClose={() => setModal(null)} width={1180}>
      <Simulador operacao={op} base={ultima ? { tipo: ultima.tipo, entrada: ultima.entrada } : undefined} onCancel={() => setModal(null)}
        onSaved={(x) => { aplica(x); setModal(null) }} />
    </Modal>
  )

  return (
    <>
      <Modal title={<>{nomeOp(op)} <span className="muted small" style={{ fontWeight: 500 }}>· {op.produto}{op.parceiro ? ` · ${op.parceiro}` : ''}</span></>} onClose={onClose} width={860}
        footer={<><button className="btn btn-danger-ghost" onClick={excluir}>Excluir</button><button className="btn btn-ghost" onClick={() => setModal('editar')}><Icon d={ICONS.edit} /> Editar dados</button><span className="spacer" />
          <button className="btn btn-ghost" onClick={onClose}>Fechar</button>
          {temSim && <button className="btn btn-primary" onClick={() => setModal('nova')}>{ultima ? 'Nova simulação' : 'Simular'}</button>}</>}>
        <div className="row wrap" style={{ marginBottom: 12 }}>
          <span className={'chip ' + ETAPA_COR[op.etapa]}>{op.etapa_label}</span>
          <span className="chip chip-gray">{op.substatus}</span>
          {op.origem === 'planilha' && <span className="chip chip-gray">Importada da planilha</span>}
          <span className="muted small">Solicitada em {dbr(op.created_at)}{op.solicitante.tipo ? ` · por ${op.solicitante.tipo}${op.solicitante.nome ? ` (${op.solicitante.nome})` : ''}` : ''}{op.solicitante.canal ? ` · ${op.solicitante.canal}` : ''}</span>
        </div>
        <div className="kpis">
          <div className="kpi-card"><div className="kpi-label">Valor</div><div className="kpi-value">{brlShort(op.volume)}</div></div>
          <div className="kpi-card"><div className="kpi-label">Receita</div><div className="kpi-value">{op.receita_bruta ? brl(op.receita_bruta) : '—'}</div>{op.data_receita && <div className="kpi-sub">em {dbr(op.data_receita)}</div>}</div>
          <div className="kpi-card"><div className="kpi-label">Responsável</div><div className="kpi-value" style={{ fontSize: 16 }}>{op.owner.name}</div></div>
        </div>

        <div className="compose" style={{ margin: '0 0 12px' }}>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
            <Field label="Etapa"><select value={op.etapa} onChange={(e) => mudaEtapa(e.target.value)}>{cfg.etapas.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}</select></Field>
            <Field label="Subetapa"><select value={op.substatus || ''} onChange={(e) => patch({ etapa: op.etapa, substatus: e.target.value })}>{etapa.substatus.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Próximo follow-up">
              <div className="row" style={{ gap: 6 }}>
                <input type="date" value={op.proximo_followup || ''} onChange={(e) => patch({ proximo_followup: e.target.value || null })} />
                {op.followup_atrasado && <span className="chip chip-red">atrasado</span>}{op.followup_hoje && <span className="chip chip-yellow">hoje</span>}
              </div>
            </Field>
          </div>
          {op.etapa === 'perdida' && op.motivo_perda && <div className="alert err" style={{ marginTop: 10, marginBottom: 0 }}>Motivo da perda: {op.motivo_perda}</div>}
          {op.parado && <div className="muted small" style={{ marginTop: 8 }}>Operação {op.substatus === 'Gelado' ? 'gelada' : 'em stand-by'}: fica escondida do Kanban por padrão.</div>}
        </div>

        <div className="reg-box">
          <div className="form-section-label" style={{ marginBottom: 8 }}>Registro da operação <span className="muted small" style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0 }}>· foto do momento da solicitação, usada na produção</span></div>
          <div className="reg-grid">
            <div><span>Cliente</span><b>{r.cliente_nome || '—'}</b></div>
            <div><span>Conta XP / CPF-CNPJ</span><b>{[r.conta, r.cliente_doc].filter(Boolean).join(' · ') || '—'}</b></div>
            <div><span>Assessor</span><b>{r.assessor || '—'}</b></div>
            <div><span>Banker</span><b>{r.banker || '—'}</b></div>
            <div><span>Unidade</span><b>{r.unidade || '—'}</b></div>
            <div><span>Atendimento</span><b>{r.atendimento || '—'}</b></div>
          </div>
          {cadastroDifere && <div className="muted small" style={{ marginTop: 8 }}>Hoje o cadastro do cliente está com assessor <b>{op.cliente.assessor || '—'}</b> e banker <b>{op.cliente.banker || '—'}</b>. Esta operação continua registrada como acima.</div>}
          {!op.cliente && (
            <div style={{ marginTop: 10 }}>
              {!vincular ? <button className="btn btn-ghost btn-sm" onClick={() => setVincular(true)}>Ligar a um cliente da base</button> : (
                <div style={{ maxWidth: 420 }}><ClienteBusca valor={null} onPick={async (c) => { if (await patch({ cliente_id: c.id })) { setVincular(false); toast('Cliente ligado. O registro manteve o que já estava preenchido.') } }} onClear={() => {}} /></div>
              )}
            </div>
          )}
        </div>
        {flags.length > 0 && <div className="flag-list">{flags.map((f) => <span key={f} className="chip chip-yellow" title="Pendência de dados">⚠ {flagLabel[f]}</span>)}</div>}

        <Field label="Observações / situação atual"><textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} onBlur={() => obs !== op.observacoes && patch({ observacoes: obs })} /></Field>

        <div id="compose-box" className="compose">
          <div className="seg"><button className={cp.tipo === 'devolutiva' ? 'on' : ''} onClick={() => setCp((s) => ({ ...s, tipo: 'devolutiva' }))}>Devolutiva</button><button className={cp.tipo === 'parceiro' ? 'on' : ''} onClick={() => setCp((s) => ({ ...s, tipo: 'parceiro' }))}>Contato com parceiro</button><button className={cp.tipo === 'nota' ? 'on' : ''} onClick={() => setCp((s) => ({ ...s, tipo: 'nota' }))}>Nota interna</button></div>
          <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
            {cp.tipo === 'devolutiva' && <Field label="Devolutiva para"><select value={cp.destinatario} onChange={(e) => setCp((s) => ({ ...s, destinatario: e.target.value }))}>{cfg.destinatarios.filter((d) => d !== 'Interno').map((d) => <option key={d}>{d}</option>)}</select></Field>}
            {cp.tipo === 'devolutiva' && temSim && op.simulacoes.length > 0 && <Field label="Anexar simulação"><select value={cp.simulacao_id} onChange={(e) => setCp((s) => ({ ...s, simulacao_id: e.target.value }))}><option value="">Sem anexo</option>{[...op.simulacoes].reverse().map((s) => <option key={s.id} value={s.id}>v{s.versao} · {s.tipo === 'bullet' ? 'Bullet' : 'Parcelado'}</option>)}</select></Field>}
            <Field label="Próximo follow-up"><input type="date" min={hoje} value={cp.proximo_followup} onChange={(e) => setCp((s) => ({ ...s, proximo_followup: e.target.value }))} /></Field>
          </div>
          <textarea rows={3} style={{ marginTop: 8 }} value={cp.texto} onChange={(e) => setCp((s) => ({ ...s, texto: e.target.value }))}
            placeholder={cp.tipo === 'devolutiva' ? 'O que foi respondido ao assessor/banker/cliente (taxas, condições, pendências, prazos)…' : cp.tipo === 'parceiro' ? 'O que foi tratado com o banco/parceiro…' : 'Anotação interna…'} />
          <div className="row" style={{ marginTop: 8 }}><span className="spacer" /><button className="btn btn-primary btn-sm" onClick={registrar}>Registrar</button></div>
        </div>

        {temSim && <>
          <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Simulações anexadas</div>
          {op.simulacoes.length === 0 && <div className="muted small" style={{ marginBottom: 8 }}>Nenhuma simulação ainda. Use “Simular” para calcular e anexar à solicitação.</div>}
          {[...op.simulacoes].reverse().map((s) => (
            <div key={s.id} className="card" style={{ marginBottom: 8, padding: '10px 14px' }}>
              <div className="row wrap">
                <strong>v{s.versao}</strong><span className="chip chip-gray">{s.tipo === 'bullet' ? 'Bullet' : 'Parcelado'}</span><span className="muted small">{dtime(s.created_at)}</span>
                <span className="small">{resumoSim(s)}</span><span className="spacer" />
                <button className="btn btn-ghost btn-sm" onClick={() => enviarSim(s, 'Assessor')}>Enviar ao assessor</button>
                <button className="btn btn-ghost btn-sm" onClick={() => enviarSim(s, 'Banker')}>Enviar ao banker</button>
                <button className="btn btn-ghost btn-sm" onClick={() => textos(s)}>Textos</button>
                <button className="btn btn-ghost btn-sm" onClick={() => pdf(s)}>PDF</button>
              </div>
            </div>
          ))}
        </>}

        {extras.length > 0 && <details style={{ marginTop: 14 }}><summary className="form-section-label" style={{ cursor: 'pointer' }}>Dados originais da planilha</summary>
          <table className="data-table" style={{ marginTop: 8 }}><tbody>{extras.map(([k, v]) => <tr key={k}><td className="muted" style={{ width: '38%' }}>{k}</td><td>{String(v)}</td></tr>)}</tbody></table></details>}

        <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Histórico</div>
        <ul className="timeline">{[...op.eventos].reverse().map((e) => (
          <li key={e.id}><span className={'tl-ico ' + e.tipo}>{TIPO_EVENTO[e.tipo] || e.tipo}{e.destinatario ? ` → ${e.destinatario}` : ''}</span><span className="tl-txt">{e.detalhe}</span><small>{e.user_nome} · {dtime(e.created_at)}</small></li>
        ))}</ul>
      </Modal>

      {modal === 'perda' && <PerdaModal cfg={cfg} onClose={() => setModal(null)} onOk={async (sub, m) => { if (await patch({ etapa: 'perdida', substatus: sub, motivo_perda: m })) setModal(null) }} />}
      {modal === 'liquidacao' && <LiquidacaoModal op={op} onClose={() => setModal(null)} onOk={async (d) => { if (await patch({ etapa: 'liquidada', ...d })) setModal(null) }} />}
      {modal === 'editar' && <EditarModal op={op} cfg={cfg} onClose={() => setModal(null)} onSaved={(x) => { aplica(x); setModal(null) }} />}
      {modal === 'saidas' && saidas && (
        <Modal title={`Saídas – v${saidas.s.versao}`} onClose={() => setModal(null)} width={720}
          footer={<><button className="btn btn-ghost" onClick={() => copy(saidas.whatsapp, 'Simulação comercial')}><Icon d={ICONS.copy} /> Copiar WhatsApp</button>
            <button className="btn btn-ghost" onClick={() => copy(saidas.auditoria, 'Modelo de auditoria')}><Icon d={ICONS.copy} /> Copiar auditoria</button>
            <a className="btn btn-primary" style={{ textDecoration: 'none' }} href={`mailto:${saidas.email_para}?subject=${encodeURIComponent(saidas.email_assunto)}&body=${encodeURIComponent(saidas.auditoria)}`}><Icon d={ICONS.mail} /> E-mail à mesa</a></>}>
          <div className="form-section-label">WhatsApp</div><div className="pre">{saidas.whatsapp}</div>
          <div className="form-section-label" style={{ marginTop: 12 }}>Auditoria</div><div className="pre">{saidas.auditoria}</div>
        </Modal>
      )}
    </>
  )
}

export { PerdaModal, LiquidacaoModal }
