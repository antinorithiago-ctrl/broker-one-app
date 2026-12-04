import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth'
import Login from './pages/Login'
import Layout from './pages/Layout'
import Home from './pages/Home'
import Frente from './pages/Frente'
import Agenda from './pages/Agenda'
import Pessoas from './pages/Pessoas'
import Pilott from './pages/Pilott'
import Clientes from './pages/Clientes'
import Usuarios from './pages/Usuarios'
import MesaCredito from './pages/credito/MesaCredito'
import Parametrizacao from './pages/credito/Parametrizacao'
import { Spinner } from './ui'

export default function App() {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Login />
  const adm = user.nivel >= 5
  const cred = !!user.credito
  const casa = cred ? '/credito/mesa' : '/pilott'          // onde cai quem não é admin
  const so = (el) => (adm ? el : <Navigate to={casa} replace />)
  const soCred = (el) => (cred ? el : <Navigate to={casa} replace />)
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={so(<Home />)} />
        <Route path="frente/:key" element={so(<Frente />)} />
        <Route path="agenda" element={so(<Agenda />)} />
        <Route path="pessoas" element={so(<Pessoas />)} />
        <Route path="credito/mesa" element={soCred(<MesaCredito />)} />
        <Route path="credito/termo-caixa" element={<Navigate to="/credito/mesa" replace />} />
        <Route path="credito/parametrizacao" element={soCred(<Parametrizacao />)} />
        <Route path="pilott" element={adm || !cred ? <Pilott /> : <Navigate to={casa} replace />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="usuarios" element={so(<Usuarios />)} />
        <Route path="*" element={<Navigate to={adm ? '/' : casa} replace />} />
      </Route>
    </Routes>
  )
}
