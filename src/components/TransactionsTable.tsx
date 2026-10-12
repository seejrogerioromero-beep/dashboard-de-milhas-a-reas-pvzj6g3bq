import { Transaction } from '@/services/api'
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
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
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
              <TableHead className="text-right hidden sm:table-cell">Custo (1k)</TableHead>
              <TableHead className="text-right hidden md:table-cell">Saldo Acumulado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-8 text-slate-500">
                  Nenhuma movimentação encontrada.
                </TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => (
                <TableRow key={tx.id}>
                  <TableCell className="text-slate-600 whitespace-nowrap">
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
                        'flex items-center justify-end gap-1 font-medium',
                        tx.is_credit ? 'text-emerald-600' : 'text-rose-600',
                      )}
                    >
                      {tx.is_credit ? (
                        <ArrowUpRight className="w-3 h-3" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3" />
                      )}
                      {formatMiles(tx.quantity)}
                    </div>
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
