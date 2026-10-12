import { Transaction, ORIGIN_PROGRAM_LABELS, DESTINATION_PROGRAM_LABELS } from '@/services/api'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatDate, formatMiles } from '@/lib/formatters'
import { ArrowDownRight, ArrowUpRight, Sparkles, Calendar, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

const TYPE_LABELS: Record<string, string> = {
  saldo_inicial: 'Saldo Inicial',
  voo: 'Voo',
  clube: 'Clube',
  cartao: 'Cartão',
  resgate: 'Resgate',
  reembolso: 'Reembolso',
  compra_milhas: 'Compra de milhas',
  nomad: 'Compra de milhas',
}

export function TransactionsTable({ transactions }: { transactions: Transaction[] }) {
  return (
    <Card className="overflow-hidden bg-white border-slate-200">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-slate-50">
            <TableRow>
              <TableHead className="w-[100px]">Data</TableHead>
              <TableHead>Programa</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Quantidade</TableHead>
              <TableHead>Restrições / Bônus</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Custo (1k)</TableHead>
              <TableHead className="text-right hidden md:table-cell">Saldo Acumulado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-slate-500">
                  Nenhuma movimentação encontrada.
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="text-slate-600 whitespace-nowrap font-mono text-xs">
                    {formatDate(tx.date)}
                  </TableCell>
                  <TableCell className="font-medium text-slate-900">
                    {tx.expand?.program_id?.name || 'Desconhecido'}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal text-slate-600">
                      {TYPE_LABELS[tx.type] || tx.type}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div
                      className={cn(
                        'flex items-center justify-end gap-1 font-bold tabular-nums',
                        tx.is_credit ? 'text-emerald-600' : 'text-rose-600',
                      )}
                    >
                      {tx.is_credit ? (
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowDownRight className="w-3.5 h-3.5" />
                      )}
                      {formatMiles(tx.quantity)}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">
                    {tx.is_bonus ||
                    tx.miles_expiry_date ||
                    tx.expected_credit_date ||
                    tx.origin_program ||
                    tx.destination_program ? (
                      <div className="flex flex-wrap items-center gap-1">
                        {tx.is_bonus && (
                          <Badge
                            variant="outline"
                            className="text-[10px] px-1.5 py-0 h-4 bg-amber-50 text-amber-700 border-amber-300 flex items-center gap-0.5"
                          >
                            <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                            <span>{tx.bonus_description || 'Bônus'}</span>
                          </Badge>
                        )}
                        {tx.miles_expiry_date && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded bg-orange-50 text-orange-700 border border-orange-200">
                            <Calendar className="w-2.5 h-2.5" />
                            <span>Exp: {formatDate(tx.miles_expiry_date)}</span>
                          </span>
                        )}
                        {(tx.origin_program || tx.destination_program) && (
                          <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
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
                      <span className="text-slate-400">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right text-slate-600 hidden sm:table-cell whitespace-nowrap">
                    {tx.unit_cost > 0 ? formatCurrency(tx.unit_cost) : '-'}
                  </TableCell>
                  <TableCell className="text-right font-medium text-slate-900 hidden md:table-cell">
                    {formatMiles(tx.balance_after)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Card>
  )
}
