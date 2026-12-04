import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api'
import { Spinner, useToast } from '../../ui'
import { brl, dtime } from '../../format'

const ETAPAS = [['negociacao', 'Negociação'], ['formalizacao', 'Formalização'], ['liquidada', 'Liquidada'], ['perdida', 'Perdida']]
const LABEL = Object.fromEntries(ETAPAS)

export default function ImportarOperacoes({ onImportado }) {
  const toast = useToast()
  const [arquivo, setArquivo] = useState(null)
  const [pv, setPv] = useState(null)
  const [aba, setAba] = useState('')
  const [linha, setLinha] = useState('')
  const [mapa, setMapa] = useState({})
  const [etapas, setEtapas] = useState({})
  const [etapaPadrao, setEtapaPadrao] = useState('liquidada')
  const [tipoPadrao, setTipoPadrao] = useState('bullet')
  const [extras, setExtras] = useState(true)
  const [rel, setRel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [lotes, setLotes] = useState(null)

  const carregarLotes = useCallback(() => { api.get('/api/termo/importar/lotes').then(setLotes).catch(() => setLotes([])) }, [])
  useEffect(() => { carregarLotes() }, [carregarLotes])

  const ler = async (f, abaSel, linhaSel) => {
    setBusy(true); setRel(null)
    try {
      const fd = new FormData(); fd.append('arquivo', f)
      if (abaSel) fd.append('aba', abaSel)
      if (linhaSel) fd.append('linha_cabecalho', String(linhaSel))
      const r = await api.upload('/api/termo/importar/previa', fd)
      setPv(r); setAba(r.aba); setLinha(String(r.linha_cabecalho))
      setMapa(r.sugestao)
      setEtapas(r.etapas_sugeridas || {})
    } catch (e) { toast(e.message, 'error'); setPv(null) } finally { setBusy(false) }
  }
  const escolher = (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; setArquivo(f); ler(f) }

  const enviar = async (simular) => {
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('arquivo', arquivo)
      fd.append('mapeamento', JSON.stringify(mapa))
      fd.append('aba', aba); fd.append('linha_cabecalho', linha || '')
      fd.append('etapas', JSON.stringify(etapas)); fd.append('etapa_padrao', etapaPadrao); fd.append('tipo_padrao', tipoPadrao)
      fd.append('guardar_extras', String(extras)); fd.append('simular', String(simular))
      const r = await api.upload('/api/termo/importar', fd)
      setRel(r)
      if (!simular) {
        if (r.criadas) toast(`${r.criadas} operações importadas.`)
        onImportado && onImportado(); carregarLotes()
      }
    } catch (e) { toast(e.message, 'error') } finally { setBusy(false) }
  }
  const desfazer = async (l) => {
    if (!window.confirm(`Desfazer a importação “${l.arquivo}”? As ${l.operacoes} operações dela serão excluídas.`)) return
    try { const r = await api.del(`/api/termo/importar/lotes/${l.lote}`); toast(`${r.removidas} operações removidas.`); onImportado && onImportado(); carregarLotes(); setRel(null) } catch (e) { toast(e.message, 'error') }
  }

  const colStatus = pv && mapa.status !== undefined && mapa.status !== '' ? pv.colunas[Number(mapa.status)] : null
  const pronto = pv && (mapa.conta !== undefined && mapa.conta !== '' || mapa.nome !== undefined && mapa.nome !== '')

  return (
    <div style={{ maxWidth: 1000 }}>
      <div className="alert info" style={{ marginBottom: 14 }}>
        Suba a planilha com o histórico de operações. O sistema reconhece as colunas sozinho e você confere antes de gravar.
        Se a planilha mudar de formato, é só ajustar o mapeamento aqui. Importar o mesmo arquivo de novo não duplica nada.
      </div>

      <div className="step-title"><i>1</i> Escolha o arquivo</div>
      <div className="row wrap">
        <label className="btn btn-primary btn-sm" style={{ cursor: 'pointer' }}>Escolher planilha<input type="file" accept=".xlsx,.xlsm,.csv" hidden onChange={escolher} /></label>
        {arquivo && <span className="small"><strong>{arquivo.name}</strong>{pv && ` · ${pv.total_linhas} linhas com dados`}</span>}
        {busy && !pv && <Spinner text="Lendo..." />}
      </div>

      {pv && <>
        <div className="step-title"><i>2</i> Confira onde está cada informação</div>
        <div className="row wrap" style={{ marginBottom: 12 }}>
          {pv.abas.length > 1 && <label className="small">Aba&nbsp;
            <select value={aba} onChange={(e) => { setAba(e.target.value); ler(arquivo, e.target.value) }} style={{ width: 200 }}>{pv.abas.map((a) => <option key={a}>{a}</option>)}</select>
          </label>}
          <label className="small">Linha do cabeçalho&nbsp;
            <input type="number" min="1" value={linha} onChange={(e) => setLinha(e.target.value)} onBlur={() => linha && Number(linha) !== pv.linha_cabecalho && ler(arquivo, aba, Number(linha))} style={{ width: 80 }} />
          </label>
        </div>
        <div className="map-grid">
          {pv.campos.map((c) => (
            <div key={c.id}>
              <label className="small" style={{ fontWeight: 700 }}>{c.rotulo}{(c.id === 'conta' || c.id === 'nome') && ' *'}</label>
              <select value={mapa[c.id] ?? ''} onChange={(e) => setMapa((m) => { const n = { ...m }; if (e.target.value === '') delete n[c.id]; else n[c.id] = Number(e.target.value); return n })}>
                <option value="">— não importar —</option>
                {pv.colunas.map((col) => <option key={col.indice} value={col.indice}>{col.nome}{col.exemplos[0] ? `  (ex.: ${col.exemplos[0].slice(0, 22)})` : ''}</option>)}
              </select>
              {c.dica && <div className="hint">{c.dica}</div>}
            </div>
          ))}
        </div>
        <div className="muted small" style={{ marginTop: 6 }}>* Informe a coluna da conta ou a do nome do cliente (pelo menos uma).</div>

        <div className="step-title"><i>3</i> Regras para o que não vier na planilha</div>
        <div className="row wrap">
          <label className="small">Tipo quando não informado&nbsp;
            <select value={tipoPadrao} onChange={(e) => setTipoPadrao(e.target.value)} style={{ width: 150 }}><option value="bullet">Bullet</option><option value="parcelado">Parcelado</option></select>
          </label>
          <label className="small">Etapa quando não informada ou não reconhecida&nbsp;
            <select value={etapaPadrao} onChange={(e) => setEtapaPadrao(e.target.value)} style={{ width: 220 }}>{ETAPAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </label>
        </div>
        {colStatus && colStatus.distintos && (
          <div style={{ marginTop: 12 }}>
            <div className="form-section-label" style={{ marginBottom: 6 }}>A que etapa do funil corresponde cada valor de “{colStatus.nome}”?</div>
            <table className="data-table" style={{ maxWidth: 520 }}><tbody>
              {colStatus.distintos.map((v) => (
                <tr key={v}><td>{v}</td><td>
                  <select value={etapas[v] || ''} onChange={(e) => setEtapas((s) => ({ ...s, [v]: e.target.value }))}>
                    <option value="">Padrão ({LABEL[etapaPadrao]})</option>{ETAPAS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select></td></tr>
              ))}
            </tbody></table>
          </div>
        )}
        {colStatus && !colStatus.distintos && <div className="muted small" style={{ marginTop: 8 }}>A coluna “{colStatus.nome}” tem muitos valores diferentes; os que não forem reconhecidos usam a etapa padrão.</div>}
        <label className="broker-checkbox-label" style={{ margin: '14px 0 4px' }}><input type="checkbox" checked={extras} onChange={(e) => setExtras(e.target.checked)} /> Guardar as demais colunas da planilha dentro de cada operação</label>

        <div className="step-title"><i>4</i> Conferir e importar</div>
        <div className="row wrap">
          <button className="btn btn-ghost" disabled={!pronto || busy} onClick={() => enviar(true)}>Conferir sem gravar</button>
          <button className="btn btn-primary" disabled={!pronto || busy || !rel || !rel.simulacao || !rel.criadas} onClick={() => enviar(false)}>Importar {rel && rel.simulacao ? `${rel.criadas} operações` : ''}</button>
          {!rel && <span className="muted small">Faça a conferência primeiro: nada é gravado até você confirmar.</span>}
        </div>
      </>}

      {rel && (
        <div className="card" style={{ marginTop: 14 }}>
          <h3>{rel.simulacao ? 'Conferência (nada foi gravado)' : 'Importação concluída'}</h3>
          <div className="row wrap" style={{ marginBottom: 8 }}>
            <span className="chip chip-green">{rel.criadas} {rel.simulacao ? 'serão criadas' : 'criadas'}</span>
            {rel.duplicadas > 0 && <span className="chip chip-gray">{rel.duplicadas} já existiam (ignoradas)</span>}
            {rel.puladas > 0 && <span className="chip chip-yellow">{rel.puladas} sem conta/nome (puladas)</span>}
            <span className="small">Volume {brl(rel.volume_total)} · Receita {brl(rel.receita_total)}</span>
          </div>
          <div className="small" style={{ marginBottom: 8 }}>{Object.entries(rel.por_etapa).map(([k, n]) => `${LABEL[k]}: ${n}`).join(' · ')}</div>
          {rel.sem_cadastro > 0 && <div className="alert warn" style={{ marginBottom: 8 }}>{rel.sem_cadastro} operações são de contas que não estão em Clientes. Elas entram com o nome/conta da planilha, e você pode cadastrar os clientes depois.</div>}
          {rel.responsaveis_nao_encontrados.length > 0 && <div className="alert warn" style={{ marginBottom: 8 }}>Responsáveis sem usuário na plataforma (ficam em seu nome): {rel.responsaveis_nao_encontrados.join(', ')}.</div>}
          {rel.total_erros > 0 && <div className="alert warn" style={{ marginBottom: 8 }}>{rel.total_erros} avisos de leitura{rel.total_erros > rel.erros.length ? ` (mostrando ${rel.erros.length})` : ''}:
            <ul style={{ margin: '6px 0 0 18px' }}>{rel.erros.slice(0, 12).map((e, i) => <li key={i}>linha {e.linha}: {e.msg}</li>)}</ul></div>}
          {rel.amostra.length > 0 && <div className="scroll-x"><table className="data-table">
            <thead><tr><th>Cliente</th><th>Ativo</th><th>Tipo</th><th>Volume</th><th>Etapa</th><th>Data</th></tr></thead>
            <tbody>{rel.amostra.map((a, i) => <tr key={i}><td>{a.cliente}</td><td className="mono">{a.ativo || '—'}</td><td>{a.tipo}</td><td>{brl(a.volume)}</td><td>{LABEL[a.etapa]}</td><td>{a.data}</td></tr>)}</tbody></table>
            <div className="muted small" style={{ marginTop: 4 }}>Primeiras linhas, para conferir se as colunas foram lidas certo.</div></div>}
        </div>
      )}

      <div className="step-title" style={{ marginTop: 28 }}>Importações anteriores</div>
      {!lotes ? <Spinner /> : lotes.length === 0 ? <div className="muted small">Nenhuma importação feita ainda.</div> : (
        <table className="data-table"><thead><tr><th>Arquivo</th><th>Operações</th><th>Quando</th><th>Por</th><th /></tr></thead>
          <tbody>{lotes.map((l) => <tr key={l.lote}><td>{l.arquivo}</td><td>{l.operacoes}</td><td>{dtime(l.importado_em)}</td><td>{l.por}</td>
            <td><button className="btn btn-danger-ghost btn-sm" onClick={() => desfazer(l)}>Desfazer</button></td></tr>)}</tbody></table>
      )}
    </div>
  )
}
