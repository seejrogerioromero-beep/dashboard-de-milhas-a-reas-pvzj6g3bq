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
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MoreVertical, Pencil, Trash2 } from 'lucide-react'

interface DashboardTableProps {
  transactions?: Transaction[] | null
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
  nomad: 'Nomad',
  outro: 'Outro',
}

export default function DashboardTable({ transactions, onEdit, onDelete }: DashboardTableProps) {
  const safe = transactions ?? []
  const hasActions = onEdit || onDelete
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
              <TableHead className="text-right">Saldo</TableHead>
              {hasActions && <TableHead className="pr-6 w-12" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {safe.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={hasActions ? 6 : 5}
                  className="text-center h-24 text-muted-foreground"
                >
                  Nenhuma movimentação registrada.
                </TableCell>
              </TableRow>
            ) : (
              safe.map((t) => (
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
                    className={`text-right font-semibold tabular-nums ${
                      t.is_credit ? 'text-emerald-600' : 'text-rose-600'
                    }`}
                  >
                    {t.is_credit ? '+' : '-'}
                    {formatNumber(t.quantity)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums pr-6 text-muted-foreground">
                    {formatNumber(t.balance_after)}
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
