import { useState } from 'react'
import { api } from '../api'
import { Field, Modal, useToast } from '../ui'
import { FRENTES } from '../frentes'
import { dbr, todayISO } from '../format'

export const PROD_STATUS = { ativo: 'Ativo', estruturando: 'Estruturando', pausado: 'Pausado' }
export const PAUTA_STATUS = { aberta: 'Aberta', em_andamento: 'Em andamento', aguardando: 'Aguardando', resolvida: 'Resolvida' }
export const PRIO_LABEL = { alta: 'Alta', media: 'Média', baixa: 'Baixa' }
export const PRIO_CHIP = { alta: 'chip-red', media: 'chip-yellow', baixa: 'chip-gray' }
export const RECORR = { nenhuma: 'Não repete', semanal: 'Toda semana', quinzenal: 'A cada 15 dias', mensal: 'Todo mês' }

const Footer = ({ onClose, onSave, onDelete, saving }) => (
  <>
    {onDelete && <button className="btn btn-danger-ghost" onClick={onDelete}>Excluir</button>}
    <span className="spacer" />
    <button className="btn btn-ghost" onClick={onClose}>Cancelar</button>
    <button className="btn btn-primary" onClick={onSave} disabled={saving}>Salvar</button>
  </>
)

export function PessoaPicker({ pessoas, value, onChange }) {
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id])
  if (!pessoas.length) return <div className="muted small">Cadastre pessoas em “Pessoas e parceiros” para vinculá-las aqui.</div>
  return (
    <div className="row wrap">
      {pessoas.map((p) => (
        <label key={p.id} className="broker-checkbox-label"><input type="checkbox" checked={value.includes(p.id)} onChange={() => toggle(p.id)} />{p.nome}{p.organizacao ? ` · ${p.organizacao}` : ''}</label>
      ))}
    </div>
  )
}

function useSalvar(onSaved, onClose) {
  const toast = useToast()
  const [err, setErr] = useState('')
  const [saving, setSaving] = useState(false)
  const run = async (fn, msg) => {
    setErr(''); setSaving(true)
    try { const r = await fn(); toast(msg); onSaved(r) } catch (e) { setErr(e.message) } finally { setSaving(false) }
  }
  return { err, setErr, saving, run }
}

async function excluir(msg, url, onSaved, setErr) {
  if (!window.confirm(msg)) return
  try { await api.del(url); onSaved(null) } catch (e) { setErr(e.message) }
}

// ───────── Produto ─────────
export function ProdutoModal({ item, frente, onClose, onSaved }) {
  const [f, setF] = useState({ nome: '', descricao: '', parceiro: '', status: 'ativo', notas: '', ...item })
  const s = useSalvar(onSaved, onClose)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const save = () => {
    if (!f.nome.trim()) return s.setErr('Informe o nome do produto.')
    const body = { nome: f.nome, descricao: f.descricao, parceiro: f.parceiro || null, status: f.status, notas: f.notas }
    s.run(() => (item.id ? api.patch(`/api/gestao/produtos/${item.id}`, body) : api.post('/api/gestao/produtos', { ...body, frente })), 'Produto salvo.')
  }
  return (
    <Modal title={item.id ? 'Editar produto' : 'Novo produto'} onClose={onClose} width={520}
      footer={<Footer onClose={onClose} onSave={save} saving={s.saving} onDelete={item.id && (() => excluir(`Excluir o produto “${item.nome}”?`, `/api/gestao/produtos/${item.id}`, onSaved, s.setErr))} />}>
      <div className="form-grid">
        <Field label="Produto *"><input type="text" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus placeholder="Ex.: NDF, Fiança, Capital de giro" /></Field>
        <Field label="Parceiro / fornecedor" hint="XP, banco, seguradora, corretora…"><input type="text" value={f.parceiro || ''} onChange={(e) => set('parceiro', e.target.value)} /></Field>
        <Field label="Situação"><select value={f.status} onChange={(e) => set('status', e.target.value)}>{Object.entries(PROD_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      </div>
      <Field label="Descrição" style={{ marginTop: 10 }}><textarea value={f.descricao || ''} onChange={(e) => set('descricao', e.target.value)} /></Field>
      <Field label="Notas" style={{ marginTop: 10 }}><textarea value={f.notas || ''} onChange={(e) => set('notas', e.target.value)} /></Field>
      {s.err && <div className="alert err" style={{ marginTop: 12 }}>{s.err}</div>}
    </Modal>
  )
}

// ───────── Pessoa / parceiro ─────────
export function PessoaModal({ item, frente, onClose, onSaved }) {
  const [f, setF] = useState({ nome: '', tipo: 'interno', organizacao: '', cargo: '', email: '', telefone: '', frentes: frente ? [frente] : [], notas: '', ...item })
  const s = useSalvar(onSaved, onClose)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const tog = (k) => set('frentes', f.frentes.includes(k) ? f.frentes.filter((x) => x !== k) : [...f.frentes, k])
  const save = () => {
    if (!f.nome.trim()) return s.setErr('Informe o nome.')
    const body = { nome: f.nome, tipo: f.tipo, organizacao: f.organizacao || null, cargo: f.cargo || null, email: f.email || null, telefone: f.telefone || null, frentes: f.frentes, notas: f.notas }
    s.run(() => (item.id ? api.patch(`/api/gestao/pessoas/${item.id}`, body) : api.post('/api/gestao/pessoas', body)), 'Pessoa salva.')
  }
  return (
    <Modal title={item.id ? 'Editar pessoa' : 'Nova pessoa / parceiro'} onClose={onClose} width={560}
      footer={<Footer onClose={onClose} onSave={save} saving={s.saving} onDelete={item.id && (() => excluir(`Excluir ${item.nome}? Ela será removida das pautas e reuniões.`, `/api/gestao/pessoas/${item.id}`, onSaved, s.setErr))} />}>
      <div className="form-grid">
        <Field label="Nome *"><input type="text" value={f.nome} onChange={(e) => set('nome', e.target.value)} autoFocus /></Field>
        <Field label="Tipo"><select value={f.tipo} onChange={(e) => set('tipo', e.target.value)}><option value="interno">Time interno</option><option value="parceiro">Parceiro externo</option></select></Field>
        <Field label="Empresa / área"><input type="text" value={f.organizacao || ''} onChange={(e) => set('organizacao', e.target.value)} placeholder="XP, banco parceiro…" /></Field>
        <Field label="Cargo / papel"><input type="text" value={f.cargo || ''} onChange={(e) => set('cargo', e.target.value)} /></Field>
        <Field label="E-mail"><input type="email" value={f.email || ''} onChange={(e) => set('email', e.target.value)} /></Field>
        <Field label="Telefone"><input type="text" value={f.telefone || ''} onChange={(e) => set('telefone', e.target.value)} /></Field>
      </div>
      <Field label="Atua em quais frentes?" style={{ marginTop: 12 }}>
        <div className="row wrap">{FRENTES.map((fr) => <label key={fr.key} className="broker-checkbox-label"><input type="checkbox" checked={f.frentes.includes(fr.key)} onChange={() => tog(fr.key)} />{fr.label}</label>)}</div>
      </Field>
      <Field label="Notas" style={{ marginTop: 12 }}><textarea value={f.notas || ''} onChange={(e) => set('notas', e.target.value)} /></Field>
      {s.err && <div className="alert err" style={{ marginTop: 12 }}>{s.err}</div>}
    </Modal>
  )
}

// ───────── Pauta (com andamento) ─────────
export function PautaModal({ item, frente, produtos, pessoas, onClose, onSaved }) {
  const toast = useToast()
  const [f, setF] = useState({ titulo: '', descricao: '', status: 'aberta', prioridade: 'media', produto_id: '', prazo: '', pessoas: [], ...item, prazo: item.prazo || '', produto_id: item.produto_id || '' })
  const [eventos, setEventos] = useState(item.eventos || [])
  const [novo, setNovo] = useState('')
  const s = useSalvar(onSaved, onClose)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const save = () => {
    if (!f.titulo.trim()) return s.setErr('Informe o título da pauta.')
    const body = { titulo: f.titulo, descricao: f.descricao, status: f.status, prioridade: f.prioridade, produto_id: f.produto_id ? Number(f.produto_id) : null, prazo: f.prazo || null, pessoas: f.pessoas }
    s.run(() => (item.id ? api.patch(`/api/gestao/pautas/${item.id}`, body) : api.post('/api/gestao/pautas', { ...body, frente })), 'Pauta salva.')
  }
  const addEvento = async () => {
    if (!novo.trim()) return
    try { const r = await api.post(`/api/gestao/pautas/${item.id}/eventos`, { texto: novo }); setEventos(r.eventos); setNovo(''); toast('Andamento registrado.') } catch (e) { s.setErr(e.message) }
  }
  const delEvento = async (id) => {
    try { const r = await api.del(`/api/gestao/pautas/${item.id}/eventos/${id}`); setEventos(r.eventos) } catch (e) { s.setErr(e.message) }
  }
  return (
    <Modal title={item.id ? 'Pauta' : 'Nova pauta'} onClose={onClose} width={620}
      footer={<Footer onClose={onClose} onSave={save} saving={s.saving} onDelete={item.id && (() => excluir(`Excluir a pauta “${item.titulo}”?`, `/api/gestao/pautas/${item.id}`, onSaved, s.setErr))} />}>
      <Field label="Título *"><input type="text" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} autoFocus placeholder="O que está em discussão / precisa ser resolvido" /></Field>
      <Field label="Contexto" style={{ marginTop: 10 }}><textarea value={f.descricao || ''} onChange={(e) => set('descricao', e.target.value)} /></Field>
      <div className="form-grid" style={{ marginTop: 10 }}>
        <Field label="Situação"><select value={f.status} onChange={(e) => set('status', e.target.value)}>{Object.entries(PAUTA_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Prioridade"><select value={f.prioridade} onChange={(e) => set('prioridade', e.target.value)}>{Object.entries(PRIO_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <Field label="Produto relacionado"><select value={f.produto_id} onChange={(e) => set('produto_id', e.target.value)}><option value="">—</option>{produtos.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}</select></Field>
        <Field label="Prazo"><input type="date" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></Field>
      </div>
      <Field label="Pessoas envolvidas" style={{ marginTop: 12 }}><PessoaPicker pessoas={pessoas} value={f.pessoas} onChange={(v) => set('pessoas', v)} /></Field>
      {item.id && (
        <div style={{ marginTop: 18 }}>
          <div className="form-section-label" style={{ marginBottom: 8 }}>Andamento</div>
          <div className="row" style={{ marginBottom: 10 }}>
            <input type="text" value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Registrar o que aconteceu (ex.: enviei proposta, parceiro respondeu…)" onKeyDown={(e) => e.key === 'Enter' && addEvento()} />
            <button className="btn btn-primary btn-sm" onClick={addEvento}>Registrar</button>
          </div>
          {eventos.length === 0 ? <div className="muted small">Nenhum andamento registrado ainda.</div> : (
            <ul className="timeline">{eventos.map((e) => <li key={e.id}><small>{dbr(e.data)} · <a href="#/" onClick={(ev) => { ev.preventDefault(); delEvento(e.id) }} style={{ color: 'var(--red)' }}>remover</a></small>{e.texto}</li>)}</ul>
          )}
        </div>
      )}
      {s.err && <div className="alert err" style={{ marginTop: 12 }}>{s.err}</div>}
    </Modal>
  )
}

// ───────── Reunião (+ ata da ocorrência) ─────────
export function ReuniaoModal({ item, frente, pessoas, onClose, onSaved }) {
  const toast = useToast()
  const base = item.reuniao_id ? { ...item, id: item.reuniao_id, data: item.data } : item
  const [f, setF] = useState({ frente: frente || 'cambio_derivativos', titulo: '', data: todayISO(), hora: '', recorrencia: 'nenhuma', fim_recorrencia: '', local: '', pauta_texto: '', pessoas: [], ...base, hora: base.hora || '', fim_recorrencia: base.fim_recorrencia || '', local: base.local || '' })
  const [ata, setAta] = useState(item.ata || '')
  const [real, setReal] = useState(!!item.realizada)
  const s = useSalvar(onSaved, onClose)
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }))
  const editando = !!base.id
  const save = () => {
    if (!f.titulo.trim() || !f.data) return s.setErr('Informe título e data.')
    const body = { titulo: f.titulo, data: f.data, hora: f.hora || null, recorrencia: f.recorrencia, fim_recorrencia: f.fim_recorrencia || null, local: f.local || null, pauta_texto: f.pauta_texto, pessoas: f.pessoas }
    s.run(async () => {
      const r = editando ? await api.patch(`/api/gestao/reunioes/${base.id}`, body) : await api.post('/api/gestao/reunioes', { ...body, frente: f.frente })
      return r
    }, 'Reunião salva.')
  }
  const salvarAta = async () => {
    try { await api.put(`/api/gestao/reunioes/${base.id}/registro`, { data: item.data_ocorrencia, realizada: real, ata }); toast('Ata salva.'); onSaved(null) } catch (e) { s.setErr(e.message) }
  }
  return (
    <Modal title={editando ? 'Reunião' : 'Nova reunião'} onClose={onClose} width={620}
      footer={<Footer onClose={onClose} onSave={save} saving={s.saving} onDelete={editando && (() => excluir(`Excluir a reunião “${f.titulo}” (e todas as ocorrências)?`, `/api/gestao/reunioes/${base.id}`, onSaved, s.setErr))} />}>
      <Field label="Título *"><input type="text" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} autoFocus placeholder="Ex.: Alinhamento semanal com parceiro" /></Field>
      <div className="form-grid" style={{ marginTop: 10 }}>
        {!editando && <Field label="Frente"><select value={f.frente} onChange={(e) => set('frente', e.target.value)}>{FRENTES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></Field>}
        <Field label={f.recorrencia === 'nenhuma' ? 'Data *' : 'Primeira data *'}><input type="date" value={f.data} onChange={(e) => set('data', e.target.value)} /></Field>
        <Field label="Hora"><input type="time" value={f.hora} onChange={(e) => set('hora', e.target.value)} /></Field>
        <Field label="Repetição"><select value={f.recorrencia} onChange={(e) => set('recorrencia', e.target.value)}>{Object.entries(RECORR).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        {f.recorrencia !== 'nenhuma' && <Field label="Repete até (opcional)"><input type="date" value={f.fim_recorrencia} onChange={(e) => set('fim_recorrencia', e.target.value)} /></Field>}
        <Field label="Local / link"><input type="text" value={f.local} onChange={(e) => set('local', e.target.value)} /></Field>
      </div>
      <Field label="Pauta padrão" style={{ marginTop: 10 }}><textarea value={f.pauta_texto || ''} onChange={(e) => set('pauta_texto', e.target.value)} placeholder="Assuntos a tratar" /></Field>
      <Field label="Participantes" style={{ marginTop: 12 }}><PessoaPicker pessoas={pessoas} value={f.pessoas} onChange={(v) => set('pessoas', v)} /></Field>
      {item.data_ocorrencia && (
        <div style={{ marginTop: 18, padding: 14, background: 'var(--primary-light)', borderRadius: 12 }}>
          <div className="form-section-label" style={{ marginBottom: 8 }}>Ata de {dbr(item.data_ocorrencia)}</div>
          <label className="broker-checkbox-label" style={{ marginBottom: 8 }}><input type="checkbox" checked={real} onChange={(e) => setReal(e.target.checked)} /> Reunião realizada</label>
          <textarea value={ata} onChange={(e) => setAta(e.target.value)} placeholder="Decisões, combinados, próximos passos…" />
          <div style={{ marginTop: 8 }}><button className="btn btn-primary btn-sm" onClick={salvarAta}>Salvar ata desta data</button></div>
        </div>
      )}
      {s.err && <div className="alert err" style={{ marginTop: 12 }}>{s.err}</div>}
    </Modal>
  )
}
