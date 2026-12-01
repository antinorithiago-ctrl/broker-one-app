import { B3_ICONS } from './icons'

// As 4 frentes de trabalho (a ordem aqui é a ordem em todo o sistema)
export const FRENTES = [
  { key: 'cambio_derivativos', label: 'Câmbio e Derivativos', cor: '#0D5FC2', icon: B3_ICONS.cambio },
  { key: 'seguros', label: 'Seguros Corporate', cor: '#7C4DDB', icon: B3_ICONS.seguros },
  { key: 'investor', label: 'Investor PJ', cor: '#0092FF', icon: B3_ICONS.investor },
  { key: 'credito', label: 'Crédito PJ', cor: '#E8920C', icon: B3_ICONS.credito },
]
export const FRENTE = Object.fromEntries(FRENTES.map((f) => [f.key, f]))
export const frenteLabel = (k) => FRENTE[k]?.label || 'Sem frente'
