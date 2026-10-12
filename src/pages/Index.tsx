import { useEffect, useState } from 'react'
import { useRealtime } from '@/hooks/use-realtime'
import {
  getPrograms,
  getTransactions,
  deleteProgram,
  deleteTransaction,
  sortProgramsByOfficialOrder,
  type Program,
  type Transaction,
} from '@/services/api'
import DashboardCards from '@/components/DashboardCards'
import DashboardTable from '@/components/DashboardTable'
import DashboardCharts from '@/components/DashboardCharts'
import { ExpiryPanel } from '@/components/ExpiryPanel'
import { ProgramFormDialog } from '@/components/ProgramFormDialog'
import { TransactionFormDialog } from '@/components/TransactionFormDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatNumber } from '@/lib/format'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { CostScenarioSelector } from '@/components/CostScenarioSelector'
import { Plus, Settings2, Users, User, ArrowRightLeft } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'

type DeleteTarget = { type: 'program' | 'transaction'; id: string; name: string }

export default function Index() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const { isAlternative, getProgramAvgCost, getProgramInventoryValue, applyScenarioToPrograms } =
    useCostScenario()
  const [isLoading, setIsLoading] = useState(true)
  const [programDialog, setProgramDialog] = useState(false)
  const [txDialog, setTxDialog] = useState(false)
  const [editProgram, setEditProgram] = useState<Program | null>(null)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null)
  const [selectedPerson, setSelectedPerson] = useState<string>('all')

  const loadData = async () => {
    try {
      const [p, t] = await Promise.all([getPrograms(), getTransactions()])
      setPrograms(sortProgramsByOfficialOrder(p ?? []))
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

  // Lista única de titulares cadastrados
  const distinctPersons = Array.from(
    new Set(
      programs
        .map((p) => p.holder_name?.trim())
        .filter((h): h is string => Boolean(h && h.length > 0)),
    ),
  ).sort()

  // Programas filtrados pela pessoa selecionada (ou todos no consolidado)
  const filteredPrograms =
    selectedPerson === 'all'
      ? programs
      : programs.filter((p) => (p.holder_name || '').trim() === selectedPerson)

  const filteredProgramIds = new Set(filteredPrograms.map((p) => p.id))

  // Transações filtradas correspondentes aos programas da pessoa selecionada
  const filteredTransactions =
    selectedPerson === 'all'
      ? transactions
      : transactions.filter((t) => filteredProgramIds.has(t.program_id))

  const totalMiles = filteredPrograms.reduce((a, p) => a + (p.balance || 0), 0)
  const totalValue = filteredPrograms.reduce(
    (a, p) => a + (isAlternative ? getProgramInventoryValue(p) : p.total_inventory_value || 0),
    0,
  )
  const globalAvgCost = totalMiles > 0 ? totalValue / (totalMiles / 1000) : 0

  // Métricas agregadas por titular para a visão comparativa
  const holderComparisonList = (() => {
    const holders = distinctPersons.length > 0 ? distinctPersons : ['Rogério Romero']
    const globalTotalMiles = programs.reduce((acc, p) => acc + (p.balance || 0), 0)

    return holders.map((holder) => {
      const holderProgs = programs.filter(
        (p) => (p.holder_name || '').trim().toLowerCase() === holder.trim().toLowerCase(),
      )
      const miles = holderProgs.reduce((acc, p) => acc + (p.balance || 0), 0)
      const value = holderProgs.reduce(
        (acc, p) =>
          acc + (isAlternative ? getProgramInventoryValue(p) : p.total_inventory_value || 0),
        0,
      )
      const avgCost = miles > 0 ? value / (miles / 1000) : 0
      const sharePct = globalTotalMiles > 0 ? (miles / globalTotalMiles) * 100 : 0

      return {
        holder,
        programsCount: holderProgs.length,
        miles,
        value,
        avgCost,
        sharePct,
      }
    })
  })()

  const handleEditProgram = (p: Program) => {
    setEditProgram(p)
    setProgramDialog(true)
  }
  const handleDeleteProgram = (p: Program) =>
    setDeleteTarget({ type: 'program', id: p.id, name: p.name })
  const handleEditTx = (t: Transaction) => {
    setEditTx(t)
    setTxDialog(true)
  }
  const handleDeleteTx = (t: Transaction) =>
    setDeleteTarget({ type: 'transaction', id: t.id, name: 'movimentação' })

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'program') await deleteProgram(deleteTarget.id)
      else await deleteTransaction(deleteTarget.id)
      toast({ title: `${deleteTarget.type === 'program' ? 'Programa' : 'Movimentação'} excluído!` })
      loadData()
    } catch (err) {
      toast({ title: 'Erro ao excluir', description: getErrorMessage(err), variant: 'destructive' })
    } finally {
      setDeleteTarget(null)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-8 pb-12">
        <div className="flex justify-between gap-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Skeleton className="h-32 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {selectedPerson === 'all'
              ? 'Visão consolidada de todos os programas e titulares.'
              : `Portfólio filtrado para ${selectedPerson}.`}
          </p>
        </div>
        <div className="flex flex-wrap w-full sm:w-auto items-center gap-3">
          {/* Toggle de Cenário de Custos */}
          <CostScenarioSelector />

          {/* Seletor / Filtro por Pessoa */}
          <div className="flex items-center gap-2 bg-card border rounded-lg px-2.5 py-1 shadow-sm w-full sm:w-auto">
            <Users className="w-4 h-4 text-muted-foreground shrink-0" />
            <span className="text-xs font-medium text-muted-foreground whitespace-nowrap">
              Titular:
            </span>
            <Select value={selectedPerson} onValueChange={setSelectedPerson}>
              <SelectTrigger className="h-8 border-0 bg-transparent shadow-none text-xs focus:ring-0 min-w-[140px]">
                <SelectValue placeholder="Todos os Titulares" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-primary" />
                    <span>Todos (Consolidado)</span>
                  </div>
                </SelectItem>
                {distinctPersons.map((person) => (
                  <SelectItem key={person} value={person}>
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{person}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            variant="outline"
            className="flex-1 sm:flex-initial"
            onClick={() => {
              setEditProgram(null)
              setProgramDialog(true)
            }}
          >
            <Settings2 className="w-4 h-4 mr-2" /> Novo Programa
          </Button>
          <Button
            className="flex-1 sm:flex-initial"
            onClick={() => {
              setEditTx(null)
              setTxDialog(true)
            }}
          >
            <Plus className="w-4 h-4 mr-2" /> Registrar Movimentação
          </Button>
        </div>
      </div>

      {selectedPerson !== 'all' && (
        <div className="flex items-center justify-between bg-primary/10 border border-primary/20 text-primary px-4 py-2.5 rounded-xl text-xs sm:text-sm">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 shrink-0" />
            <span>
              Exibindo apenas programas e movimentações de <strong>{selectedPerson}</strong> (
              {filteredPrograms.length} programa(s))
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelectedPerson('all')}
            className="h-7 text-xs hover:bg-primary/20"
          >
            Ver Consolidado
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 xl:gap-6">
        <div className="p-6 md:p-8 bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl shadow-elevation relative overflow-hidden border border-indigo-900/40">
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <svg className="w-36 h-36" fill="currentColor" viewBox="0 0 24 24">
              <path d="M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
            </svg>
          </div>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 text-white/90 text-[11px] font-medium tracking-wide uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
              Total de Milhas Acumuladas
            </div>
            <div className="text-4xl md:text-5xl font-black mt-3 tracking-tight tabular-nums bg-gradient-to-r from-white via-sky-100 to-indigo-100 bg-clip-text text-transparent">
              {formatNumber(totalMiles)}
              <span className="text-xl md:text-2xl font-normal text-sky-200/80 ml-2">pts</span>
            </div>
            <p className="text-xs text-sky-200/70 mt-2 font-medium">
              Distribuídas em {filteredPrograms.length} programa(s) cadastrado(s)
            </p>
          </div>
        </div>

        <div className="p-6 md:p-8 bg-gradient-to-br from-card via-sky-50/20 to-indigo-50/30 dark:from-card dark:via-slate-900/50 dark:to-indigo-950/20 border border-sky-100 dark:border-sky-950 rounded-2xl shadow-subtle flex flex-col justify-center relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
              Custo Médio Global
            </span>
            {isAlternative ? (
              <Badge
                variant="outline"
                className="text-[10px] text-amber-700 dark:text-amber-300 border-amber-300 bg-amber-50 dark:bg-amber-950/40 font-semibold"
              >
                Cenário Alternativo
              </Badge>
            ) : (
              <Badge
                variant="outline"
                className="text-[10px] text-sky-700 dark:text-sky-300 border-sky-200 bg-sky-50 dark:bg-sky-950/40 font-semibold"
              >
                Custo Oficial
              </Badge>
            )}
          </div>
          <div
            className={`text-4xl md:text-5xl font-black mt-3 tracking-tight tabular-nums ${isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}`}
          >
            {formatCurrency(globalAvgCost)}{' '}
            <span className="text-lg md:text-xl font-normal text-muted-foreground">/ milheiro</span>
          </div>
          <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Valor consolidado do estoque:</span>
            <span
              className={`font-extrabold tabular-nums text-sm ${
                isAlternative
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {formatCurrency(totalValue)}
            </span>
          </div>
        </div>
      </div>

      {/* COMPARAÇÃO ENTRE TITULARES */}
      <Card className="border-border bg-card">
        <CardHeader className="pb-3 border-b">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-primary" />
                Comparação entre Titulares
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Visão lado a lado do saldo total de pontos, custo médio do milheiro e valor
                patrimonial por titular.
              </p>
            </div>
            {distinctPersons.length > 1 && (
              <Badge variant="outline" className="text-xs w-fit">
                {distinctPersons.length} Titulares Cadastrados
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div
            className={`grid gap-4 ${
              holderComparisonList.length === 1
                ? 'grid-cols-1 md:grid-cols-1'
                : holderComparisonList.length === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            {holderComparisonList.map((item) => (
              <div
                key={item.holder}
                className={`p-4 rounded-xl border transition-all ${
                  selectedPerson === item.holder
                    ? 'border-blue-500 bg-gradient-to-br from-blue-50/60 to-indigo-50/40 dark:from-blue-950/40 dark:to-indigo-950/20 ring-1 ring-blue-500/30 shadow-md'
                    : 'border-border/80 bg-gradient-to-br from-slate-50/60 to-transparent dark:from-slate-900/40 dark:to-transparent hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between pb-3 border-b border-border/60">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 text-white flex items-center justify-center font-bold text-sm shadow-sm">
                      {item.holder.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                        {item.holder}
                        {selectedPerson === item.holder && (
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
                            Filtrado
                          </Badge>
                        )}
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        {item.programsCount} programa(s) cadastrado(s)
                      </p>
                    </div>
                  </div>
                  {holderComparisonList.length > 1 && (
                    <span className="text-xs font-semibold tabular-nums text-muted-foreground">
                      {item.sharePct.toFixed(1)}% do total
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 mt-3 pt-1">
                  <div>
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                      Saldo Total
                    </span>
                    <span className="text-lg font-extrabold text-foreground tabular-nums">
                      {formatNumber(item.miles)}
                    </span>
                    <span className="text-[11px] text-muted-foreground ml-1">pts</span>
                  </div>

                  <div>
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider block">
                      Custo Médio (R$ / milheiro)
                      {isAlternative && <span className="text-amber-600 ml-1">(alt)</span>}
                    </span>
                    <span
                      className={`text-lg font-extrabold tabular-nums ${
                        isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(item.avgCost)}
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-border/60 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    Custo total do estoque
                    {isAlternative && <span className="text-amber-600 ml-1">(alt)</span>}:
                  </span>
                  <span
                    className={`font-semibold tabular-nums ${
                      isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                    }`}
                  >
                    {formatCurrency(item.value)}
                  </span>
                </div>

                {holderComparisonList.length > 1 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full mt-3 h-7 text-xs font-medium"
                    onClick={() =>
                      setSelectedPerson(selectedPerson === item.holder ? 'all' : item.holder)
                    }
                  >
                    {selectedPerson === item.holder
                      ? 'Ver Consolidado Geral'
                      : `Filtrar apenas ${item.holder.split(' ')[0]}`}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* PAINEL DE MILHAS A VENCER */}
      <ExpiryPanel programs={filteredPrograms} transactions={filteredTransactions} />

      <div>
        <h3 className="text-xl font-bold mb-4">
          {selectedPerson === 'all'
            ? 'Meus Programas (Consolidado)'
            : `Programas de ${selectedPerson}`}
        </h3>
        <DashboardCards
          programs={filteredPrograms}
          transactions={filteredTransactions}
          onEdit={handleEditProgram}
          onDelete={handleDeleteProgram}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 xl:gap-8 items-start">
        <DashboardCharts programs={filteredPrograms} transactions={filteredTransactions} />
        <DashboardTable
          transactions={filteredTransactions}
          programs={filteredPrograms}
          onEdit={handleEditTx}
          onDelete={handleDeleteTx}
        />
      </div>

      <ProgramFormDialog
        open={programDialog}
        onOpenChange={(v) => {
          setProgramDialog(v)
          if (!v) setEditProgram(null)
        }}
        program={editProgram}
        onSaved={loadData}
      />
      <TransactionFormDialog
        open={txDialog}
        onOpenChange={(v) => {
          setTxDialog(v)
          if (!v) setEditTx(null)
        }}
        transaction={editTx}
        programs={programs}
        onSaved={loadData}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => {
          if (!v) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir {deleteTarget?.name}? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-rose-600 hover:bg-rose-700">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
