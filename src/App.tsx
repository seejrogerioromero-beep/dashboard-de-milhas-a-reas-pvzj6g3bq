import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from './hooks/use-auth'
import { CostScenarioProvider } from './hooks/use-cost-scenario'
import { ProtectedRoute } from './components/ProtectedRoute'

import Index from './pages/Index'
import Login from './pages/Login'
import Settings from './pages/Settings'
import Simulator from './pages/Simulator'
import ProgramDetail from './pages/ProgramDetail'
import NotFound from './pages/NotFound'
import Layout from './components/Layout'

const App = () => (
  <AuthProvider>
    <CostScenarioProvider>
      <BrowserRouter>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/login" element={<Login />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Index />} />
                <Route path="/transactions" element={<Index />} />
                <Route path="/simulator" element={<Simulator />} />
                <Route path="/programas/:id" element={<ProgramDetail />} />
                <Route path="/programs/:id" element={<ProgramDetail />} />
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
        </TooltipProvider>
      </BrowserRouter>
    </CostScenarioProvider>
  </AuthProvider>
)

export default App
