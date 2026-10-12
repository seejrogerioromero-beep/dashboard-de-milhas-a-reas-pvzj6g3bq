import { useState, useMemo } from 'react'
import { Transaction, Program } from '@/services/api'
import { formatNumber } from '@/lib/format'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical, Pencil, Trash2, Filter, X, Download } from 'lucide-react'
import { exportTransactionsToCsv } from '@/lib/exportCsv'
import { toast } from '@/hooks/use-toast'
import { useCostScenario, getEffectiveAvgCost } from '@/hooks/use-cost-scenario'

interface DashboardTableProps {
  transactions?: Transaction[] | null
  programs?: Program[] | null
  onEdit?: (tx: Transaction) => void
  onDelete?: (tx: Transaction) => void
}

const typeMap: Record<string, string> = {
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

const paymentMap: Record<string, string> = {
  cartao_credito: 'Cartão de crédito',
  debito_conta: 'Débito em conta',
  sem_custo: 'Sem custo',
  outro: 'Outro',
}

export default function DashboardTable({
  transactions,
  programs = [],
  onEdit,
  onDelete,
}: DashboardTableProps) {
  const safe = transactions ?? []
  const hasActions = Boolean(onEdit || onDelete)
  const { scenario, isAlternative, getProgramAvgCost } = useCostScenario()

  // Filtros avançados
  const [filterProgram, setFilterProgram] = useState<string>('all')
  const [filterType, setFilterType] = useState<string>('all')
  const [startDate, setStartDate] = useState<string>('')
  const [endDate, setEndDate] = useState<string>('')
  const [showFilters, setShowFilters] = useState<boolean>(false)

  const hasActiveFilters =
    filterProgram !== 'all' || filterType !== 'all' || startDate !== '' || endDate !== ''

  const clearFilters = () => {
    setFilterProgram('all')
    setFilterType('all')
    setStartDate('')
    setEndDate('')
  }

  const handleExportCsv = () => {
    if (filteredTransactions.length === 0) {
      toast({
        title: 'Nenhum dado para exportar',
        description: 'A lista atual não possui movimentações com os filtros selecionados.',
        variant: 'destructive',
      })
      return
    }

    const progMap = new Map<string, Program>()
    ;(programs || []).forEach((p) => progMap.set(p.id, p))

    exportTransactionsToCsv(filteredTransactions, progMap, 'movimentacoes_milhas', scenario)
    toast({
      title: 'Exportação concluída!',
      description: `${filteredTransactions.length} movimentação(ões) exportada(s) para CSV compatível com Excel (${isAlternative ? 'Cenário Alternativo' : 'Custo Oficial'}).`,
    })
  }

  const filteredTransactions = useMemo(() => {
    return safe.filter((tx) => {
      if (filterProgram !== 'all' && tx.program_id !== filterProgram) {
        return false
      }
      if (filterType !== 'all' && tx.type !== filterType) {
        return false
      }
      if (startDate) {
        const txDate = tx.date.split('T')[0].split(' ')[0]
        if (txDate < startDate) return false
      }
      if (endDate) {
        const txDate = tx.date.split('T')[0].split(' ')[0]
        if (txDate > endDate) return false
      }
      return true
    })
  }, [safe, filterProgram, filterType, startDate, endDate])

  const availablePrograms = useMemo(() => {
    if (programs && programs.length > 0) return programs
    // Extrai programas das movimentações se não passados
    const map = new Map<string, string>()
    safe.forEach((t) => {
      if (t.program_id && t.expand?.program_id?.name) {
        map.set(t.program_id, t.expand.program_id.name)
      }
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [programs, safe])

  return (
    <Card className="shadow-subtle flex flex-col h-full bg-card">
      <CardHeader className="pb-3 border-b border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-lg">Movimentações de Milhas</CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {filteredTransactions.length} registro(s) encontrado(s)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportCsv}
              className="text-xs h-8"
              title="Exportar dados filtrados para CSV (Excel)"
            >
              <Download className="w-3.5 h-3.5 mr-1.5" />
              Exportar
            </Button>
            <Button
              variant={showFilters || hasActiveFilters ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
              className="text-xs h-8"
            >
              <Filter className="w-3.5 h-3.5 mr-1.5" />
              Filtros
              {hasActiveFilters && <span className="ml-1.5 w-2 h-2 rounded-full bg-primary" />}
            </Button>
            {hasActiveFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="text-xs h-8 text-muted-foreground hover:text-foreground"
                title="Limpar filtros"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* PAINEL DE FILTROS AVANÇADOS */}
        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-3 mt-2 border-t border-border/60 text-xs">
            <div>
              <label className="text-muted-foreground mb-1 block">Por Programa:</label>
              <Select value={filterProgram} onValueChange={setFilterProgram}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Todos os programas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Programas</SelectItem>
                  {availablePrograms.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-muted-foreground mb-1 block">Por Tipo:</label>
              <Select value={filterType} onValueChange={setFilterType}>
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue placeholder="Todos os tipos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os Tipos</SelectItem>
                  {Object.entries(typeMap).map(([val, label]) => (
                    <SelectItem key={val} value={val}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-muted-foreground mb-1 block">A partir de:</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div>
              <label className="text-muted-foreground mb-1 block">Até:</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </div>
        )}
      </CardHeader>

      <CardContent className="overflow-x-auto flex-1 p-0">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
            <TableRow>
              <TableHead className="pl-6">Data</TableHead>
              <TableHead>Programa</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Qtd.</TableHead>
              <TableHead>Pagamento</TableHead>
              <TableHead className="text-right">Saldo Final</TableHead>
              <TableHead className="text-right">Custo Total do Estoque</TableHead>
              {hasActions && <TableHead className="pr-6 w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={hasActions ? 8 : 7}
                  className="text-center h-24 text-muted-foreground"
                >
                  {hasActiveFilters
                    ? 'Nenhuma movimentação corresponde aos filtros selecionados.'
                    : 'Nenhuma movimentação registrada.'}
                </TableCell>
              </TableRow>
            ) : (
              filteredTransactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap pl-6 text-muted-foreground text-xs">
                    {new Date(t.date).toLocaleDateString('pt-BR')}
                  </TableCell>
                  <TableCell className="font-medium text-xs">
                    {t.expand?.program_id?.name || 'Desconhecido'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className="font-normal text-xs bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {typeMap[t.type] || t.type}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={`text-right font-semibold tabular-nums text-xs ${
                      t.is_credit ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {t.is_credit ? '+' : '-'}
                    {formatNumber(t.quantity)}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                    {t.payment_method ? (
                      <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[11px]">
                        {paymentMap[t.payment_method] || t.payment_method}
                      </span>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground text-xs font-medium">
                    {formatNumber(t.balance_after)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums text-xs font-semibold text-foreground">
                    {(() => {
                      const prog =
                        t.expand?.program_id || (programs || []).find((p) => p.id === t.program_id)
                      const costPerThousand =
                        isAlternative && prog
                          ? getProgramAvgCost(prog)
                          : t.unit_cost > 0
                            ? t.unit_cost
                            : prog
                              ? prog.avg_cost
                              : 0
                      const totalInv = (t.balance_after / 1000) * costPerThousand
                      return totalInv > 0 ? (
                        <span
                          className={
                            isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                          }
                        >
                          {`R$ ${totalInv.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                        </span>
                      ) : (
                        '—'
                      )
                    })()}
                  </TableCell>
                  {hasActions && (
                    <TableCell className="pr-6">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {onEdit && (
                            <DropdownMenuItem onClick={() => onEdit(t)}>
                              <Pencil className="w-4 h-4 mr-2" />
                              Editar
                            </DropdownMenuItem>
                          )}
                          {onDelete && (
                            <DropdownMenuItem onClick={() => onDelete(t)} className="text-rose-600">
                              <Trash2 className="w-4 h-4 mr-2" />
                              Excluir
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
