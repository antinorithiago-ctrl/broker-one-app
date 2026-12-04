import { useState } from 'react'
import { Icon, ICONS, Topbar } from '../../ui'
import Simulador from './Simulador'
import Funil from './Funil'
import Analise from './Analise'
import ImportarPipeline from './ImportarPipeline'
import ImportarOperacoes from './ImportarOperacoes'
import SolicitacaoModal from './SolicitacaoModal'
import OperacaoModal from './OperacaoModal'

export default function MesaCredito() {
  const [aba, setAba] = useState('funil')
  const [key, setKey] = useState(0)
  const [simKey, setSimKey] = useState(0)
  const [nova, setNova] = useState(false)
  const [aberta, setAberta] = useState(null)       // {id, simular}
  const [modoImp, setModoImp] = useState('pipeline')
  const recarrega = () => setKey((k) => k + 1)
  return (
    <div className="page active" style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <Topbar title="Mesa de Crédito" sub="Operações" right={<button className="btn btn-primary btn-sm" onClick={() => setNova(true)}><Icon d={ICONS.plus} /> Nova solicitação</button>} />
      <div className="tabs">
        <button className={'tab' + (aba === 'funil' ? ' active' : '')} onClick={() => setAba('funil')}>Funil</button>
        <button className={'tab' + (aba === 'analise' ? ' active' : '')} onClick={() => setAba('analise')}>Produção</button>
        <button className={'tab' + (aba === 'sim' ? ' active' : '')} onClick={() => setAba('sim')}>Simulador Termo Caixa</button>
        <button className={'tab' + (aba === 'imp' ? ' active' : '')} onClick={() => setAba('imp')}>Importar planilha</button>
      </div>
      <div className="page-body">
        {aba === 'funil' && <Funil reloadKey={key} onNova={() => setNova(true)} />}
        {aba === 'analise' && <Analise />}
        {aba === 'sim' && <Simulador key={simKey} onSaved={() => { recarrega(); setSimKey((k) => k + 1); setAba('funil') }} />}
        {aba === 'imp' && <>
          <div className="seg" style={{ marginBottom: 14 }}>
            <button className={modoImp === 'pipeline' ? 'on' : ''} onClick={() => setModoImp('pipeline')}>Pipeline do crédito (Pipe Geral)</button>
            <button className={modoImp === 'outra' ? 'on' : ''} onClick={() => setModoImp('outra')}>Outra planilha (avançado)</button>
          </div>
          {modoImp === 'pipeline' ? <ImportarPipeline onImportado={recarrega} /> : <ImportarOperacoes onImportado={recarrega} />}
        </>}
      </div>
      {nova && <SolicitacaoModal onClose={() => setNova(false)} onCriada={(op, simular) => { setNova(false); recarrega(); setAba('funil'); setAberta({ id: op.id, simular }) }} />}
      {aberta && <OperacaoModal id={aberta.id} abrirSimulacao={aberta.simular} onClose={() => setAberta(null)} onChanged={recarrega} />}
    </div>
  )
}
