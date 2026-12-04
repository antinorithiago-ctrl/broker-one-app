// As 4 frentes de trabalho (a ordem aqui é a ordem em todo o sistema)
export const FRENTES = [
  { key: 'cambio_derivativos', label: 'Câmbio e Derivativos', cor: '#0D5FC2', icon: 'M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4' },
  { key: 'seguros', label: 'Seguros Corporate', cor: '#7C4DDB', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
  { key: 'investor', label: 'Investor PJ', cor: '#0092FF', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  { key: 'credito', label: 'Crédito PJ', cor: '#E8920C', icon: 'M2 7h20v10H2zM12 14a2 2 0 100-4 2 2 0 000 4zM6 12h.01M18 12h.01' },
]
export const FRENTE = Object.fromEntries(FRENTES.map((f) => [f.key, f]))
export const frenteLabel = (k) => FRENTE[k]?.label || 'Sem frente'
