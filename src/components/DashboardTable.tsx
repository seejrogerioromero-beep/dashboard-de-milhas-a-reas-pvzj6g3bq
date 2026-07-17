import { Transaction } from '@/services/api'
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

interface DashboardTableProps {
  transactions?: Transaction[] | null
}

const typeMap: Record<string, string> = {
  saldo_inicial: 'Saldo Inicial',
  voo: 'Voo',
  clube: 'Clube',
  cartao: 'Cartão',
  resgate: 'Resgate',
  reembolso: 'Reembolso',
  nomad: 'Nomad',
}

export default function DashboardTable({ transactions }: DashboardTableProps) {
  const safeTransactions = transactions ?? []
  return (
    <Card className="shadow-subtle flex flex-col h-full">
      <CardHeader>
        <CardTitle className="text-lg">Movimentações Recentes</CardTitle>
      </CardHeader>
      <CardContent className="overflow-x-auto flex-1 p-0">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-slate-900/50">
            <TableRow>
              <TableHead className="pl-6">Data</TableHead>
              <TableHead>Programa</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead className="text-right">Qtd.</TableHead>
              <TableHead className="text-right pr-6">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {safeTransactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center h-24 text-muted-foreground">
                  Nenhuma movimentação registrada.
                </TableCell>
              </TableRow>
            ) : (
              safeTransactions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="whitespace-nowrap pl-6 text-muted-foreground">
                    {new Date(t.date).toLocaleDateString('pt-BR')}
                  </TableCell>
                  <TableCell className="font-medium">
                    {t.expand?.program_id?.name || 'Desconhecido'}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className="font-normal capitalize bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {typeMap[t.type] || t.type}
                    </Badge>
                  </TableCell>
                  <TableCell
                    className={`text-right font-semibold tabular-nums ${t.is_credit ? 'text-emerald-600' : 'text-rose-600'}`}
                  >
                    {t.is_credit ? '+' : '-'}
                    {formatNumber(t.quantity)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums pr-6 text-muted-foreground">
                    {formatNumber(t.balance_after)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
