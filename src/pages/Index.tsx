import { useEffect, useState } from 'react'
import { useRealtime } from '@/hooks/use-realtime'
import { getPrograms, getTransactions, type Program, type Transaction } from '@/services/api'
import DashboardCards from '@/components/DashboardCards'
import DashboardTable from '@/components/DashboardTable'
import DashboardCharts from '@/components/DashboardCharts'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatNumber } from '@/lib/format'
import { Plus, Settings2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

export default function Index() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const loadData = async () => {
    try {
      const [p, t] = await Promise.all([getPrograms(), getTransactions()])
      setPrograms(p ?? [])
      setTransactions(Array.isArray(t) ? t : [])
    } catch (e) {
      console.error('Failed to load dashboard data', e)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  useRealtime('programs', loadData)
  useRealtime('transactions', loadData)

  const totalMiles = programs.reduce((acc, p) => acc + p.balance, 0)
  const totalValue = programs.reduce((acc, p) => acc + p.total_inventory_value, 0)
  const globalAvgCost = totalMiles > 0 ? totalValue / (totalMiles / 1000) : 0

  if (isLoading) {
    return (
      <div className="flex h-full w-full items-center justify-center">
        <div className="animate-pulse text-lg text-muted-foreground">Carregando painel...</div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Resumo consolidado do seu portfólio de milhas.
          </p>
        </div>
        <div className="flex w-full sm:w-auto items-center gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="w-full sm:w-auto">
                <Settings2 className="w-4 h-4 mr-2" />
                Novo Programa
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adicionar Programa</DialogTitle>
              </DialogHeader>
              <div className="py-8 text-center text-muted-foreground">
                Módulo em desenvolvimento.
              </div>
            </DialogContent>
          </Dialog>

          <Dialog>
            <DialogTrigger asChild>
              <Button className="w-full sm:w-auto">
                <Plus className="w-4 h-4 mr-2" />
                Registrar Movimentação
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar Movimentação</DialogTitle>
              </DialogHeader>
              <div className="py-8 text-center text-muted-foreground">
                Módulo em desenvolvimento.
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Global Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-6">
        <div className="p-6 md:p-8 bg-slate-900 text-white dark:bg-white dark:text-slate-900 rounded-2xl shadow-elevation relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
            </svg>
          </div>
          <h2 className="text-sm font-semibold opacity-80 uppercase tracking-wider">
            Total de Milhas
          </h2>
          <div className="text-4xl md:text-5xl font-extrabold mt-3 tracking-tighter tabular-nums">
            {formatNumber(totalMiles)}
          </div>
        </div>
        <div className="p-6 md:p-8 bg-card border border-border rounded-2xl shadow-subtle flex flex-col justify-center">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
            Custo Médio Global
          </h2>
          <div className="text-4xl md:text-5xl font-extrabold mt-3 tracking-tighter tabular-nums text-foreground">
            {formatCurrency(globalAvgCost)}{' '}
            <span className="text-lg md:text-xl font-normal text-muted-foreground">/ milheiro</span>
          </div>
        </div>
      </div>

      {/* Programs Grid */}
      <div>
        <h3 className="text-xl font-bold mb-4">Meus Programas</h3>
        <DashboardCards programs={programs} />
      </div>

      {/* Charts & Table */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 xl:gap-8 items-start">
        <DashboardCharts programs={programs} transactions={transactions} />
        <DashboardTable transactions={transactions} />
      </div>
    </div>
  )
}
