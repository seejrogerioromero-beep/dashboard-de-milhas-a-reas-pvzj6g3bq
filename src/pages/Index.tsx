import { useEffect, useState } from 'react'
import { useRealtime } from '@/hooks/use-realtime'
import {
  getPrograms,
  getTransactions,
  deleteProgram,
  deleteTransaction,
  type Program,
  type Transaction,
} from '@/services/api'
import DashboardCards from '@/components/DashboardCards'
import DashboardTable from '@/components/DashboardTable'
import DashboardCharts from '@/components/DashboardCharts'
import { ProgramFormDialog } from '@/components/ProgramFormDialog'
import { TransactionFormDialog } from '@/components/TransactionFormDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatNumber } from '@/lib/format'
import { Plus, Settings2, Users, User } from 'lucide-react'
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
  const totalValue = filteredPrograms.reduce((a, p) => a + (p.total_inventory_value || 0), 0)
  const globalAvgCost = totalMiles > 0 ? totalValue / (totalMiles / 1000) : 0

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

      <div>
        <h3 className="text-xl font-bold mb-4">
          {selectedPerson === 'all'
            ? 'Meus Programas (Consolidado)'
            : `Programas de ${selectedPerson}`}
        </h3>
        <DashboardCards
          programs={filteredPrograms}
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
