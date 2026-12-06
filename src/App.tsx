import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Layout } from './components/Layout'
import { MIDIA_CELULAR } from './lib/useAgora'
import { Agenda } from './pages/Agenda'
import { Pacientes } from './pages/Pacientes'
import { Prontuario } from './pages/Prontuario'
import { Orcamentos } from './pages/Orcamentos'
import { OrcamentoDetalhe } from './pages/OrcamentoDetalhe'
import { Financeiro } from './pages/Financeiro'
import { Caixa } from './pages/Caixa'
import { Relatorios } from './pages/Relatorios'
import { Configuracoes } from './pages/Configuracoes'
import { SeuDia } from './pages/SeuDia'
import { NaoEncontrada } from './pages/NaoEncontrada'
import { OrcamentoPaciente } from './pages/paciente/OrcamentoPaciente'
import { AgendarPaciente } from './pages/paciente/AgendarPaciente'

/** Página inicial: no celular abre "Seu dia"; no computador, a Agenda. */
function Inicio() {
  const celular = window.matchMedia(MIDIA_CELULAR).matches
  return <Navigate to={celular ? '/hoje' : '/agenda'} replace />
}

/** Volta ao topo e atualiza o título da aba a cada troca de página. */
function AoNavegar() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export function App() {
  return (
    <>
      <AoNavegar />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Inicio />} />
          <Route path="hoje" element={<SeuDia />} />
          <Route path="agenda" element={<Agenda />} />
          <Route path="pacientes" element={<Pacientes />} />
          <Route path="pacientes/:id" element={<Prontuario />} />
          <Route path="orcamentos" element={<Orcamentos />} />
          <Route path="orcamentos/:id" element={<OrcamentoDetalhe />} />
          <Route path="caixa" element={<Caixa />} />
          <Route path="financeiro" element={<Financeiro />} />
          <Route path="relatorios" element={<Relatorios />} />
          <Route path="configuracoes" element={<Configuracoes />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Route>
        <Route path="p/orcamento/:id" element={<OrcamentoPaciente />} />
        <Route path="p/agendar" element={<AgendarPaciente />} />
      </Routes>
    </>
  )
}
