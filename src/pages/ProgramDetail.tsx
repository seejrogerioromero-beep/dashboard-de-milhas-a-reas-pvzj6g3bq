import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import {
  getProgramById,
  getTransactionsByProgram,
  deleteProgram,
  deleteTransaction,
  type Program,
  type Transaction,
  ORIGIN_PROGRAM_LABELS,
  DESTINATION_PROGRAM_LABELS,
} from '@/services/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { decryptSensitiveText } from '@/lib/crypto'
import { exportTransactionsToCsv } from '@/lib/exportCsv'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { CostScenarioSelector } from '@/components/CostScenarioSelector'
import { ProgramFormDialog } from '@/components/ProgramFormDialog'
import { TransactionFormDialog } from '@/components/TransactionFormDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ArrowLeft,
  Plane,
  Building2,
  CreditCard,
  Pencil,
  Trash2,
  Plus,
  Download,
  Shield,
  Eye,
  EyeOff,
  User,
  Calendar,
  FileText,
  AlertTriangle,
  MoreVertical,
  Target,
  ExternalLink,
  Info,
  Sparkles,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react'
import { toast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'

const TYPE_MAP: Record<string, string> = {
  saldo_inicial: 'Saldo Inicial',
  voo: 'Voo',
  clube: 'Clube',
  cartao: 'Cartão',
  resgate: 'Resgate',
  reembolso: 'Reembolso',
  compra_milhas: 'Compra de milhas',
  nomad: 'Compra de milhas',
  outro: 'Outro',
}

const PAYMENT_MAP: Record<string, string> = {
  cartao_credito: 'Cartão de crédito',
  debito_conta: 'Débito em conta',
  sem_custo: 'Sem custo',
  outro: 'Outro',
}

export default function ProgramDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { scenario, isAlternative, getProgramAvgCost, getProgramInventoryValue } = useCostScenario()

  const [program, setProgram] = useState<Program | null>(null)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  // Dialogs
  const [programDialog, setProgramDialog] = useState(false)
  const [txDialog, setTxDialog] = useState(false)
  const [editTx, setEditTx] = useState<Transaction | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<{
    type: 'program' | 'transaction'
    id: string
    name: string
  } | null>(null)

  // Senha revelada
  const [passwordRevealed, setPasswordRevealed] = useState(false)
  const [decryptedPassword, setDecryptedPassword] = useState('')
  const [decrypting, setDecrypting] = useState(false)

  const loadData = async () => {
    if (!id) return
    try {
      const [p, t] = await Promise.all([getProgramById(id), getTransactionsByProgram(id)])
      setProgram(p)
      setTransactions(Array.isArray(t) ? t : [])
    } catch (e) {
      console.error('Erro ao carregar dados do programa', e)
      toast({
        title: 'Programa não encontrado',
        description: 'Não foi possível carregar os dados deste programa.',
        variant: 'destructive',
      })
      navigate('/')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [id])

  const togglePasswordReveal = async () => {
    if (passwordRevealed) {
      setPasswordRevealed(false)
      return
    }
    if (!program?.encrypted_password) {
      setDecryptedPassword('(Sem senha cadastrada)')
      setPasswordRevealed(true)
      return
    }
    setDecrypting(true)
    try {
      const plain = await decryptSensitiveText(program.encrypted_password)
      setDecryptedPassword(plain || '(Erro ao decodificar)')
      setPasswordRevealed(true)
    } catch {
      setDecryptedPassword('(Erro)')
      setPasswordRevealed(true)
    } finally {
      setDecrypting(false)
    }
  }

  const handleExportCsv = () => {
    if (!program || transactions.length === 0) {
      toast({
        title: 'Nenhum dado para exportar',
        description: 'Não há movimentações cadastradas para este programa.',
        variant: 'destructive',
      })
      return
    }
    const map = new Map<string, Program>()
    map.set(program.id, program)
    exportTransactionsToCsv(
      transactions,
      map,
      `movimentacoes_${program.slug || 'programa'}`,
      scenario,
    )
    toast({
      title: 'Exportação concluída!',
      description: `${transactions.length} movimentação(ões) exportada(s) para CSV compatível com Excel (${isAlternative ? 'Cenário Alternativo' : 'Custo Oficial'}).`,
    })
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    try {
      if (deleteTarget.type === 'program') {
        await deleteProgram(deleteTarget.id)
        toast({ title: 'Programa excluído com sucesso!' })
        navigate('/')
      } else {
        await deleteTransaction(deleteTarget.id)
        toast({ title: 'Movimentação excluída com sucesso!' })
        loadData()
      }
    } catch (err) {
      toast({
        title: 'Erro ao excluir',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setDeleteTarget(null)
    }
  }

  // Identifica se o programa possui apenas o saldo inicial consolidado como ponto de partida
  const isOnlyInitialBalance = useMemo(() => {
    return transactions.length === 1 && transactions[0]?.type === 'saldo_inicial'
  }, [transactions])

  // Gráfico de evolução do saldo acumulado ao longo do tempo (ordem cronológica)
  const chartData = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      if (program) {
        return [
          {
            date: 'Atual',
            saldo: program.balance || 0,
            formattedDate: 'Saldo Atual',
          },
        ]
      }
      return []
    }

    // Ordena do mais antigo para o mais novo
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )

    // Agrupa ou mapeia para pontos no tempo
    return sorted.map((tx) => {
      let label = ''
      try {
        label = new Date(tx.date).toLocaleDateString('pt-BR', {
          day: '2-digit',
          month: '2-digit',
          year: '2-digit',
        })
      } catch {
        label = tx.date
      }
      return {
        date: label,
        saldo: tx.balance_after,
        formattedDate: label,
      }
    })
  }, [transactions, program])

  const getTypeIcon = (t?: string) => {
    if (t === 'cartão de crédito') return <CreditCard className="w-5 h-5 text-purple-600" />
    if (t === 'banco') return <Building2 className="w-5 h-5 text-blue-600" />
    return <Plane className="w-5 h-5 text-emerald-600" />
  }

  if (loading || !program) {
    return (
      <div className="space-y-6 pb-12">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-44 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
          <Skeleton className="h-28 rounded-xl" />
        </div>
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    )
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Barra de navegação e ações */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => navigate('/')} className="h-9 gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            Voltar
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="p-1.5 bg-primary/10 rounded-lg">{getTypeIcon(program.type)}</span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                {program.name}
              </h1>
              <Badge variant="secondary" className="uppercase text-xs ml-1">
                {program.type || 'aéreo'}
              </Badge>
            </div>
            {program.holder_name && (
              <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                <User className="w-3 h-3" /> Titular: <strong>{program.holder_name}</strong>
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <CostScenarioSelector />
          {program.login_url && (
            <Button
              variant="outline"
              size="sm"
              asChild
              className="flex-1 sm:flex-initial text-primary border-primary/30 hover:bg-primary/10 gap-1.5"
            >
              <a
                href={program.login_url}
                target="_blank"
                rel="noopener noreferrer"
                title={`Abrir página de login do ${program.name} em outra janela`}
              >
                <span>Abrir login</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-initial"
            onClick={() => setProgramDialog(true)}
          >
            <Pencil className="w-4 h-4 mr-2" />
            Editar Programa
          </Button>
          <Button
            size="sm"
            className="flex-1 sm:flex-initial"
            onClick={() => {
              setEditTx(null)
              setTxDialog(true)
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Nova Movimentação
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-9 w-9 p-0 text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            onClick={() =>
              setDeleteTarget({
                type: 'program',
                id: program.id,
                name: program.name,
              })
            }
            title="Excluir Programa"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Alerta de vencimento se houver */}
      {program.alert_message && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-center gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
          <span>
            <strong>Atenção:</strong> {program.alert_message}
          </span>
        </div>
      )}

      {/* Resumo financeiro e métricas do programa com gradientes elegantes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 xl:gap-6">
        <div className="p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-blue-950 text-white rounded-2xl shadow-elevation relative overflow-hidden border border-indigo-900/40">
          <span className="text-xs font-bold text-sky-200/90 uppercase tracking-wider">
            Saldo Atual
          </span>
          <div className="text-3xl sm:text-4xl font-black mt-2 tracking-tight tabular-nums">
            {formatNumber(program.balance)}
            <span className="text-sm font-normal opacity-70 ml-1.5">milhas/pts</span>
          </div>
        </div>

        <div className="p-6 bg-gradient-to-br from-card to-amber-50/20 dark:to-amber-950/10 border border-border rounded-2xl shadow-subtle">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Custo Médio (R$ / milheiro)</span>
            {isAlternative ? (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                CENÁRIO ALTERNATIVO
              </span>
            ) : (
              <span className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/60 px-1.5 py-0.5 rounded">
                OFICIAL
              </span>
            )}
          </span>
          <div
            className={`text-3xl sm:text-4xl font-black mt-2 tracking-tight tabular-nums ${
              isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
            }`}
          >
            {formatCurrency(getProgramAvgCost(program))}
            <span className="text-sm font-normal text-muted-foreground ml-1.5">/ 1.000 milhas</span>
          </div>
        </div>

        <div className="p-6 bg-gradient-to-br from-card to-emerald-50/20 dark:to-emerald-950/10 border border-border rounded-2xl shadow-subtle">
          <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center justify-between">
            <span>Custo Total do Estoque</span>
            {isAlternative && (
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded">
                CENÁRIO ALTERNATIVO
              </span>
            )}
          </span>
          <div
            className={`text-3xl sm:text-4xl font-black mt-2 tracking-tight tabular-nums ${
              isAlternative
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`}
          >
            {formatCurrency(getProgramInventoryValue(program))}
          </div>
        </div>
      </div>

      {/* Meta de Resgate do Programa se definida */}
      {Boolean(program.target_miles && program.target_miles > 0) && (
        <Card className="shadow-subtle border-border bg-gradient-to-r from-slate-50 to-white dark:from-slate-900/60 dark:to-slate-900/20">
          <CardContent className="pt-6">
            {(() => {
              const target = program.target_miles || 0
              const current = program.balance || 0
              const pct = Math.min(100, Math.max(0, (current / target) * 100))
              const isMet = current >= target
              return (
                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Target className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-foreground">
                          {program.target_description || 'Meta de Resgate'}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          {isMet
                            ? 'Parabéns! Meta alcançada para resgate.'
                            : `Faltam ${formatNumber(Math.max(0, target - current))} milhas para atingir o objetivo.`}
                        </p>
                      </div>
                    </div>
                    <div className="text-right sm:text-right">
                      <span
                        className={`text-xl font-bold tabular-nums ${isMet ? 'text-emerald-600 dark:text-emerald-400' : 'text-primary'}`}
                      >
                        {pct.toFixed(1)}%
                      </span>
                      <span className="text-xs text-muted-foreground block">
                        {formatNumber(current)} de {formatNumber(target)} pts
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 rounded-full ${
                        isMet ? 'bg-emerald-500' : 'bg-primary'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })()}
          </CardContent>
        </Card>
      )}

      {/* Gráfico de Evolução do Saldo ao Longo do Tempo */}
      <Card className="shadow-subtle bg-card">
        <CardHeader className="pb-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base font-semibold">
                Evolução do Saldo ao Longo do Tempo
              </CardTitle>
              <p className="text-xs text-muted-foreground">
                {isOnlyInitialBalance
                  ? 'Ponto de partida consolidado. O gráfico passará a exibir evolução contínua conforme novas movimentações forem registradas.'
                  : 'Histórico baseado nas movimentações registradas neste programa'}
              </p>
            </div>
            {isOnlyInitialBalance && (
              <Badge
                variant="outline"
                className="text-xs text-muted-foreground border-border bg-slate-50 dark:bg-slate-900/60 w-fit font-normal"
              >
                Ponto de partida consolidado
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {chartData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-muted-foreground text-sm">
              Sem dados históricos disponíveis para este programa.
            </div>
          ) : (
            <ChartContainer
              config={{
                saldo: {
                  label: 'Saldo Acumulado',
                  color: 'hsl(var(--primary))',
                },
              }}
              className="h-[280px] w-full"
            >
              <AreaChart data={chartData} margin={{ top: 10, right: 15, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="programSaldoFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
                  tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`)}
                  dx={-10}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      formatter={(val) => `${formatNumber(Number(val))} pts`}
                      labelFormatter={(_, payload) => payload[0]?.payload?.formattedDate || ''}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="saldo"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2.5}
                  fill="url(#programSaldoFill)"
                  activeDot={{ r: 5, fill: 'hsl(var(--primary))' }}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Informações detalhadas do programa (Acesso & Documentos) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Card: Acesso e Credenciais */}
        <Card className="shadow-subtle">
          <CardHeader className="pb-3 border-b">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" />
                Credenciais & Login
              </CardTitle>
              {program.login_url && (
                <a
                  href={program.login_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline inline-flex items-center gap-1 text-xs font-medium"
                >
                  <span>Acessar portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-sm">
            {program.login_url && (
              <div className="flex justify-between items-center py-1 border-b border-border/50">
                <span className="text-muted-foreground text-xs">Página de Login:</span>
                <a
                  href={program.login_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-1 truncate max-w-[220px]"
                  title={program.login_url}
                >
                  <span className="truncate">{program.login_url}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            )}
            <div className="flex justify-between items-center py-1 border-b border-border/50">
              <span className="text-muted-foreground text-xs">Número Fidelidade:</span>
              <span className="font-mono font-medium text-foreground">
                {program.loyalty_number || '—'}
              </span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border/50">
              <span className="text-muted-foreground text-xs">Senha de Acesso:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-medium text-foreground">
                  {passwordRevealed
                    ? decryptedPassword
                    : program.encrypted_password
                      ? '••••••••'
                      : '—'}
                </span>
                {program.encrypted_password && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0"
                    onClick={togglePasswordReveal}
                    disabled={decrypting}
                    title={passwordRevealed ? 'Ocultar' : 'Exibir'}
                  >
                    {passwordRevealed ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-muted-foreground text-xs">Validade Milhas:</span>
              <span className="font-medium text-foreground">
                {program.miles_expiry_date
                  ? new Date(program.miles_expiry_date).toLocaleDateString('pt-BR')
                  : 'Sem data cadastrada'}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Card: Titular e Documentos */}
        <Card className="shadow-subtle">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              Titular e Documentos
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-3 text-sm">
            <div className="flex justify-between items-center py-1 border-b border-border/50">
              <span className="text-muted-foreground text-xs">Titular:</span>
              <span className="font-medium text-foreground">{program.holder_name || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border/50">
              <span className="text-muted-foreground text-xs">Documento (RG/CPF):</span>
              <span className="font-mono text-foreground">{program.identity_doc || '—'}</span>
            </div>
            <div className="flex justify-between items-center py-1 border-b border-border/50">
              <span className="text-muted-foreground text-xs">Passaporte:</span>
              <span className="font-mono text-foreground">
                {program.passport_number || '—'}{' '}
                {program.passport_expiry &&
                  ` (Val: ${new Date(program.passport_expiry).toLocaleDateString('pt-BR')})`}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-muted-foreground text-xs">Visto Americano:</span>
              <span className="font-mono text-foreground">
                {program.visa_number
                  ? `${program.visa_number} (${program.visa_type || 'B1/B2'})`
                  : '—'}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Movimentações deste Programa */}
      <Card className="shadow-subtle bg-card">
        <CardHeader className="pb-3 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-base font-semibold">Movimentações do Programa</CardTitle>
            <p className="text-xs text-muted-foreground">
              {transactions.length} movimentação(ões) registrada(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="text-xs h-8"
              title="Exportar movimentações para CSV"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Exportar
            </Button>
            <Button
              size="sm"
              onClick={() => {
                setEditTx(null)
                setTxDialog(true)
              }}
              className="text-xs h-8"
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" />
              Registrar Movimentação
            </Button>
          </div>
        </CardHeader>
        {isOnlyInitialBalance && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-border/70 flex items-start sm:items-center gap-2.5 text-xs text-muted-foreground">
            <Info className="w-4 h-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
            <span>
              <strong>Histórico inicia no saldo atual:</strong> este programa utiliza o saldo
              consolidado como ponto de partida. Registre novas movimentações para construir o
              histórico daqui em diante.
            </span>
          </div>
        )}

        <CardContent className="p-0 overflow-x-auto">
          <Table>
            <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
              <TableRow>
                <TableHead className="pl-6">Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Qtd.</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead className="text-right">R$ / Milheiro</TableHead>
                <TableHead className="text-right">Saldo Acumulado</TableHead>
                <TableHead className="text-right">Custo Total do Estoque</TableHead>
                <TableHead>Restrições / Bônus</TableHead>
                <TableHead>Regras da Movimentação</TableHead>
                <TableHead>Observações</TableHead>
                <TableHead className="pr-6 w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={11} className="text-center h-24 text-muted-foreground">
                    Nenhuma movimentação registrada para este programa.
                  </TableCell>
                </TableRow>
              ) : (
                transactions.map((tx) => {
                  const hasRestrictions =
                    tx.is_bonus ||
                    tx.miles_expiry_date ||
                    tx.expected_credit_date ||
                    tx.origin_program ||
                    tx.destination_program

                  return (
                    <TableRow
                      key={tx.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-900/40"
                    >
                      <TableCell className="whitespace-nowrap pl-6 text-muted-foreground text-xs font-mono">
                        {new Date(tx.date).toLocaleDateString('pt-BR')}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="secondary"
                          className="font-medium text-xs bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200 border border-slate-200/60 dark:border-slate-700"
                        >
                          {TYPE_MAP[tx.type] || tx.type}
                        </Badge>
                      </TableCell>
                      <TableCell
                        className={`text-right font-bold tabular-nums text-xs ${
                          tx.is_credit
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.is_credit ? '+' : '-'}
                        {formatNumber(tx.quantity)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {tx.payment_method ? (
                          <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-medium border border-border/50">
                            {PAYMENT_MAP[tx.payment_method] || tx.payment_method}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs text-muted-foreground">
                        {tx.unit_cost > 0 ? formatCurrency(tx.unit_cost) : '—'}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs font-medium text-foreground">
                        {formatNumber(tx.balance_after)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-xs font-semibold text-foreground">
                        {(() => {
                          const effCost = isAlternative
                            ? getProgramAvgCost(program)
                            : tx.unit_cost > 0
                              ? tx.unit_cost
                              : program.avg_cost || 0
                          const totalInv = (tx.balance_after / 1000) * effCost
                          return (
                            <span
                              className={
                                isAlternative
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-foreground'
                              }
                            >
                              {formatCurrency(totalInv)}
                            </span>
                          )
                        })()}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-[220px]">
                        {hasRestrictions ? (
                          <div className="flex flex-wrap items-center gap-1">
                            {tx.is_bonus && (
                              <Badge
                                variant="outline"
                                className="text-[10px] px-1.5 py-0 h-4 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700 flex items-center gap-0.5"
                                title={tx.bonus_description || 'Movimentação com bônus'}
                              >
                                <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                                <span>{tx.bonus_description ? tx.bonus_description : 'Bônus'}</span>
                              </Badge>
                            )}
                            {tx.miles_expiry_date && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800"
                                title={`Validade: ${new Date(tx.miles_expiry_date).toLocaleDateString('pt-BR')}`}
                              >
                                <Calendar className="w-2.5 h-2.5" />
                                <span>
                                  Exp: {new Date(tx.miles_expiry_date).toLocaleDateString('pt-BR')}
                                </span>
                              </span>
                            )}
                            {tx.expected_credit_date && (
                              <span
                                className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800"
                                title={`Previsão de crédito: ${new Date(tx.expected_credit_date).toLocaleDateString('pt-BR')}`}
                              >
                                <span>
                                  Prev:{' '}
                                  {new Date(tx.expected_credit_date).toLocaleDateString('pt-BR')}
                                </span>
                              </span>
                            )}
                            {(tx.origin_program || tx.destination_program) && (
                              <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200">
                                <span>
                                  {tx.origin_program
                                    ? ORIGIN_PROGRAM_LABELS[tx.origin_program] || tx.origin_program
                                    : '—'}
                                </span>
                                <ArrowRight className="w-2.5 h-2.5" />
                                <span>
                                  {tx.destination_program
                                    ? DESTINATION_PROGRAM_LABELS[tx.destination_program] ||
                                      tx.destination_program
                                    : '—'}
                                </span>
                              </span>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell
                        className="text-xs text-muted-foreground max-w-xs truncate"
                        title={tx.rules || ''}
                      >
                        {tx.rules ? (
                          <span className="text-slate-700 dark:text-slate-300 font-medium">
                            {tx.rules}
                          </span>
                        ) : (
                          '—'
                        )}
                      </TableCell>
                      <TableCell
                        className="text-xs text-muted-foreground max-w-xs truncate"
                        title={tx.notes || ''}
                      >
                        {tx.notes || '—'}
                      </TableCell>
                      <TableCell className="pr-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => {
                                setEditTx(tx)
                                setTxDialog(true)
                              }}
                            >
                              <Pencil className="w-4 h-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() =>
                                setDeleteTarget({
                                  type: 'transaction',
                                  id: tx.id,
                                  name: 'movimentação',
                                })
                              }
                              className="text-rose-600"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Diálogos de Edição e Criação */}
      <ProgramFormDialog
        open={programDialog}
        onOpenChange={setProgramDialog}
        program={program}
        onSaved={loadData}
      />

      <TransactionFormDialog
        open={txDialog}
        onOpenChange={(v) => {
          setTxDialog(v)
          if (!v) setEditTx(null)
        }}
        transaction={editTx}
        programs={[program]}
        onSaved={loadData}
      />

      {/* Diálogo de confirmação de exclusão */}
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
