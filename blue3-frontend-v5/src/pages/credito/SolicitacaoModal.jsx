import { useState } from 'react'
import { api } from '../../api'
import { Field, Modal, useToast } from '../../ui'
import { parseBR, todayISO } from '../../format'
import { ClienteBusca, useCfg, useOpcoes } from './comum'

// Registra uma solicitação recebida (de assessor, banker, cliente ou parceiro).
export default function SolicitacaoModal({ onClose, onCriada, produtoInicial }) {
  const toast = useToast()
  const cfg = useCfg()
  const op = useOpcoes()
  const [f, setF] = useState({
    produto_id: produtoInicial || '', cliente: null, cliente_nome: '', cliente_doc: '', conta: '',
    assessor: '', banker: '', unidade: '', atendimento: '', solicitante_tipo: 'Assessor', solicitante_nome: '', canal: 'WhatsApp',
    volume: '', parceiro: '', ativo_base: '', descricao: '', data_solicitacao: todayISO(), proximo_followup: '',
  })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setF((s) => ({ ...s, [k]: v }))
  const prod = cfg?.produtos.find((p) => String(p.id) === String(f.produto_id))

  const escolheCliente = (c) => setF((s) => ({ ...s, cliente: c, assessor: c.assessor || s.assessor, banker: c.banker || s.banker,
    unidade: c.filial || s.unidade, atendimento: c.quem_atende || s.atendimento }))

  const enviar = async (simular) => {
    setErr('')
    if (!f.produto_id) return setErr('Escolha o produto.')
    if (!f.cliente && !f.cliente_nome.trim()) return setErr('Escolha o cliente na base ou digite o nome do cliente.')
    const v = f.volume.trim() ? parseBR(f.volume) : null
    if (f.volume.trim() && v === null) return setErr('Valor inválido.')
    const body = {
      produto_id: Number(f.produto_id), cliente_id: f.cliente?.id || null, cliente_nome: f.cliente ? null : f.cliente_nome,
      cliente_doc: f.cliente_doc, conta: f.cliente ? null : f.conta, assessor: f.assessor, banker: f.banker, unidade: f.unidade,
      atendimento: f.atendimento || null, solicitante_tipo: f.solicitante_tipo || null, solicitante_nome: f.solicitante_nome,
      canal: f.canal, volume: v, parceiro: f.parceiro, ativo_base: f.ativo_base, descricao: f.descricao,
      data_solicitacao: f.data_solicitacao || null, proximo_followup: f.proximo_followup || null,
    }
    setBusy(true)
    try { const r = await api.post('/api/termo/solicitacoes', body); toast('Solicitação registrada.'); onCriada(r, simular) }
    catch (e) { setErr(e.message) } finally { setBusy(false) }
  }

  return (
    <Modal title="Nova solicitação" onClose={onClose} width={820}
      footer={<><button className="btn btn-ghost" onClick={onClose}>Cancelar</button><span className="spacer" />
        {prod?.simulador && <button className="btn btn-ghost" disabled={busy} onClick={() => enviar(true)}>Registrar e simular</button>}
        <button className="btn btn-primary" disabled={busy} onClick={() => enviar(false)}>Registrar solicitação</button></>}>
      <div className="form-grid">
        <Field label="Produto *">
          <select value={f.produto_id} onChange={(e) => set('produto_id', e.target.value)}>
            <option value="">Escolha…</option>{(cfg?.produtos || []).map((p) => <option key={p.id} value={p.id}>{p.nome}{p.simulador ? ' · com simulador' : ''}</option>)}
          </select>
        </Field>
        <Field label="Data da solicitação"><input type="date" value={f.data_solicitacao} onChange={(e) => set('data_solicitacao', e.target.value)} /></Field>
      </div>

      <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Cliente</div>
      <Field label="Cliente da base" hint="Ao escolher, assessor, banker e unidade vêm do cadastro — e ficam gravados na solicitação.">
        <ClienteBusca valor={f.cliente} onPick={escolheCliente} onClear={() => set('cliente', null)} />
      </Field>
      {!f.cliente && (
        <div className="form-grid" style={{ marginTop: 10 }}>
          <Field label="Ou digite o nome do cliente"><input type="text" value={f.cliente_nome} onChange={(e) => set('cliente_nome', e.target.value)} placeholder="Cliente fora da base" /></Field>
          <Field label="Conta XP ou CPF/CNPJ" hint="Se tiver, ajuda a ligar à base depois."><input type="text" value={f.conta} onChange={(e) => set('conta', e.target.value)} /></Field>
        </div>
      )}

      <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Registro da solicitação <span className="muted small" style={{ fontWeight: 500, textTransform: 'none', letterSpacing: 0 }}>· não muda se o cadastro do cliente mudar depois</span></div>
      <datalist id="dl-ass">{op.assessores.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="dl-bk">{op.bankers.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="dl-un">{op.unidades.map((x) => <option key={x} value={x} />)}</datalist>
      <datalist id="dl-pc">{op.parceiros.map((x) => <option key={x} value={x} />)}</datalist>
      <div className="form-grid">
        <Field label="Assessor"><input type="text" list="dl-ass" value={f.assessor} onChange={(e) => set('assessor', e.target.value)} /></Field>
        <Field label="Banker"><input type="text" list="dl-bk" value={f.banker} onChange={(e) => set('banker', e.target.value)} /></Field>
        <Field label="Unidade / equipe"><input type="text" list="dl-un" value={f.unidade} onChange={(e) => set('unidade', e.target.value)} /></Field>
        <Field label="Atendimento"><select value={f.atendimento} onChange={(e) => set('atendimento', e.target.value)}><option value="">—</option><option>Banker</option><option>Advisor</option></select></Field>
        <Field label="Quem solicitou"><select value={f.solicitante_tipo} onChange={(e) => set('solicitante_tipo', e.target.value)}>{(cfg?.solicitantes || []).map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Nome de quem solicitou"><input type="text" value={f.solicitante_nome} onChange={(e) => set('solicitante_nome', e.target.value)} placeholder="Se for outra pessoa que não o assessor/banker acima" /></Field>
        <Field label="Canal"><select value={f.canal} onChange={(e) => set('canal', e.target.value)}>{(cfg?.canais || []).map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Próximo follow-up"><input type="date" value={f.proximo_followup} onChange={(e) => set('proximo_followup', e.target.value)} /></Field>
      </div>

      <div className="form-section-label" style={{ margin: '16px 0 8px' }}>Operação</div>
      <div className="form-grid">
        <Field label="Valor pretendido (R$)"><input type="text" value={f.volume} onChange={(e) => set('volume', e.target.value)} placeholder="1.000.000,00" /></Field>
        <Field label="Parceiro (banco / gestora)"><input type="text" list="dl-pc" value={f.parceiro} onChange={(e) => set('parceiro', e.target.value)} placeholder="Itaú, XP, Cash Me…" /></Field>
        {prod?.simulador && <Field label="Ativo base (ticker)"><input type="text" value={f.ativo_base} onChange={(e) => set('ativo_base', e.target.value.toUpperCase())} placeholder="GOLX11" /></Field>}
      </div>
      <Field label="O que foi pedido" style={{ marginTop: 10 }}><textarea rows={3} value={f.descricao} onChange={(e) => set('descricao', e.target.value)} placeholder="Resumo da demanda recebida: prazo, garantia, urgência, o que o cliente quer…" /></Field>
      {err && <div className="alert err" style={{ marginTop: 12 }}>{err}</div>}
    </Modal>
  )
}
