import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import { Spinner, useToast } from '../../ui'
import { brl, dtime } from '../../format'
import { ETAPA_COR, useCfg } from './comum'

// Importa a aba "Pipe Geral" da planilha de pipeline do crédito.
export default function ImportarPipeline({ onImportado }) {
  const toast = useToast()
  const cfg = useCfg()
  const [arquivo, setArquivo] = useState(null)
  const [pv, setPv] = useState(null)
  const [aba, setAba] = useState('')
  const [mapa, setMapa] = useState({})
  const [rel, setRel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [lotes, setLotes] = useState(null)

  const carregarLotes = useCallback(() => { api.get('/api/termo/importar/lotes').then(setLotes).catch(() => setLotes([])) }, [])
  useEffect(() => { carregarLotes() }, [carregarLotes])

  const formData = (f, abaSel, m, extra = {}) => {
    const fd = new FormData(); fd.append('arquivo', f)
    if (abaSel) fd.append('aba', abaSel)
    fd.append('mapa_status', JSON.stringify(m))
    Object.entries(extra).forEach(([k, v]) => fd.append(k, String(v)))
    return fd
  }
  const ler = async (f, abaSel, m) => {
    setBusy(true); setRel(null)
    try { const r = await api.upload('/api/termo/pipeline/previa', formData(f, abaSel, m)); setPv(r); setAba(r.aba) }
    catch (e) { toast(e.message, 'error'); setPv(null) } finally { setBusy(false) }
  }
  const escolher = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; setArquivo(f); setMapa({}); ler(f, '', {}) }
  const trocaMapa = (valor, v) => { const m = { ...mapa, [valor]: v }; setMapa(m); ler(arquivo, aba, m) }

  const importar = async () => {
    setBusy(true)
    try {
      const r = await api.upload('/api/termo/pipeline/importar', formData(arquivo, aba, mapa))
      setRel(r)
      toast(`${r.criadas} criadas · ${r.atualizadas} atualizadas.`)
      onImportado && onImportado(); carregarLotes(); ler(arquivo, aba, mapa)
    } catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }
  const desfazer = async (l) => {
    if (!window.confirm(`Desfazer a importação de “${l.arquivo}”? As ${l.operacoes} operações importadas nesse lote serão apagadas, junto com o que foi registrado nelas.`)) return
    try { const r = await api.del(`/api/termo/importar/lotes/${l.lote}`); toast(`${r.removidas} operações removidas.`); carregarLotes(); onImportado && onImportado() } catch (e) { toast(e.message, 'error') }
  }

  const opcoes = (cfg?.etapas || []).flatMap((e) => e.substatus.map((s) => [`${e.id}|${s}`, `${e.label} · ${s}`]))
  const novas = pv ? pv.novas : 0
  const atualiz = pv ? pv.ja_importadas : 0

  return (
    <div>
      <div className="step-title"><i>1</i> Envie a planilha do pipeline</div>
      <div className="row wrap">
        <label className="btn btn-primary" style={{ cursor: 'pointer' }}>Escolher arquivo<input type="file" accept=".xlsx,.xlsm,.xls" hidden onChange={escolher} /></label>
        <span className="muted small">{arquivo ? arquivo.name : 'Aceita o Pipeline_Blue3_Empresas (.xlsm/.xlsx). Só a aba “Pipe Geral” é lida.'}</span>
      </div>
      {busy && <Spinner text="Lendo a planilha..." />}

      {pv && <>
        <div className="step-title"><i>2</i> Confira o que foi lido</div>
        <div className="row wrap" style={{ marginBottom: 8 }}>
          <span className="chip chip-blue">Aba “{pv.aba}”</span>
          {pv.abas.length > 1 && <select value={aba} onChange={(e) => { setAba(e.target.value); ler(arquivo, e.target.value, mapa) }} style={{ width: 'auto' }}>{pv.abas.map((a) => <option key={a}>{a}</option>)}</select>}
          <span className="chip chip-green">{pv.linhas_validas} operações válidas</span>
          <span className="chip chip-gray">{pv.ignoradas} linhas em branco / fórmulas sem cliente ignoradas</span>
          <span className="small">Valor total {brl(pv.valor_total, 0)} · Receita das liquidadas {brl(pv.receita_liquidadas, 0)}</span>
        </div>
        <div className="row wrap" style={{ marginBottom: 12 }}>
          {Object.entries(pv.por_etapa).map(([e, n]) => <span key={e} className={'chip ' + ETAPA_COR[e]}>{cfg?.etapas.find((x) => x.id === e)?.label}: {n}</span>)}
          {pv.ja_importadas > 0 && <span className="chip chip-gray">{pv.ja_importadas} já importadas antes (serão atualizadas se ninguém mexeu nelas aqui)</span>}
        </div>

        <div className="form-section-label" style={{ margin: '14px 0 6px' }}>Status da planilha → etapa e subetapa do funil</div>
        <div className="muted small" style={{ marginBottom: 6 }}>O sistema já sugeriu a tradução. Se algum não estiver certo, troque aqui.</div>
        <div className="scroll-x"><table className="data-table" style={{ maxWidth: 720 }}>
          <thead><tr><th>Status na planilha</th><th>Qtd.</th><th>Vai para</th></tr></thead>
          <tbody>{pv.por_status.map((s) => (
            <tr key={s.valor}><td>{s.valor}{!s.reconhecido && <span className="chip chip-yellow" style={{ marginLeft: 8 }}>revisar</span>}</td><td>{s.n}</td>
              <td><select value={mapa[s.valor] || `${s.etapa}|${s.substatus}`} onChange={(e) => trocaMapa(s.valor, e.target.value)}>{opcoes.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></td></tr>
          ))}</tbody></table></div>

        <div className="an-grid" style={{ marginTop: 14 }}>
          <div>
            <div className="form-section-label" style={{ marginBottom: 6 }}>Produtos (já padronizados)</div>
            <table className="data-table"><tbody>{pv.por_produto.map((p) => <tr key={p.nome}><td>{p.nome}{p.novo && <span className="chip chip-blue" style={{ marginLeft: 8 }}>novo produto</span>}</td><td>{p.n}</td></tr>)}</tbody></table>
          </div>
          <div>
            <div className="form-section-label" style={{ marginBottom: 6 }}>Parceiros</div>
            <table className="data-table"><tbody>{pv.parceiros.map((p) => <tr key={p.nome}><td>{p.nome}</td><td>{p.n}</td></tr>)}</tbody></table>
          </div>
        </div>

        {pv.qualidade.length > 0 && <>
          <div className="form-section-label" style={{ margin: '16px 0 6px' }}>Dados a tratar depois (a importação segue normalmente)</div>
          <div className="flag-list">{pv.qualidade.map((q) => <span key={q.id} className={'chip ' + (['sem_cadastro', 'sem_documento'].includes(q.id) ? 'chip-gray' : 'chip-yellow')}>{q.label}: {q.n}</span>)}</div>
          <div className="muted small">As operações entram com o nome do cliente como veio na planilha. Depois, em cada operação, dá para ligar ao cliente da base (conta XP ou CPF/CNPJ) e corrigir assessor, banker e unidade. Use o filtro “Dados” no Funil para ir tratando.</div>
        </>}

        <div className="form-section-label" style={{ margin: '16px 0 6px' }}>Primeiras linhas</div>
        <div className="scroll-x"><table className="data-table">
          <thead><tr><th>Data</th><th>Cliente</th><th>Produto</th><th>Parceiro</th><th>Valor</th><th>Etapa</th><th>Banker</th></tr></thead>
          <tbody>{pv.amostra.map((a, i) => <tr key={i}><td>{a.data}</td><td>{a.cliente}</td><td>{a.produto}</td><td>{a.parceiro || '—'}</td><td>{brl(a.valor, 0)}</td><td>{a.etapa} · {a.substatus}</td><td>{a.banker || '—'}</td></tr>)}</tbody></table></div>

        <div className="step-title"><i>3</i> Importar</div>
        <div className="row wrap">
          <button className="btn btn-primary" disabled={busy || (!novas && !atualiz)} onClick={importar}>Importar {novas} novas{atualiz ? ` e atualizar existentes` : ''}</button>
          <span className="muted small">Pode reenviar a planilha atualizada quando quiser: nada duplica, e operações que você já trabalhou aqui não são sobrescritas.</span>
        </div>
        {rel && <div className="alert info" style={{ marginTop: 12 }}>Concluído: {rel.criadas} criadas, {rel.atualizadas} atualizadas, {rel.preservadas} preservadas (já trabalhadas na plataforma).</div>}
      </>}

      <div className="step-title" style={{ marginTop: 28 }}>Importações anteriores</div>
      {!lotes ? <Spinner /> : lotes.length === 0 ? <div className="muted small">Nenhuma importação feita ainda.</div> : (
        <table className="data-table"><thead><tr><th>Arquivo</th><th>Operações</th><th>Quando</th><th>Por</th><th /></tr></thead>
          <tbody>{lotes.map((l) => <tr key={l.lote}><td>{l.arquivo}</td><td>{l.operacoes}</td><td>{dtime(l.importado_em)}</td><td>{l.por}</td>
            <td><button className="btn btn-danger-ghost btn-sm" onClick={() => desfazer(l)}>Desfazer</button></td></tr>)}</tbody></table>
      )}
    </div>
  )
}
