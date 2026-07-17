import { Program } from '@/services/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { AlertTriangle, Plane, MoreVertical, Pencil, Trash2 } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface DashboardCardsProps {
  programs?: Program[] | null
  onEdit?: (program: Program) => void
  onDelete?: (program: Program) => void
}

export default function DashboardCards({ programs, onEdit, onDelete }: DashboardCardsProps) {
  const safePrograms = programs ?? []
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-6">
      {safePrograms.map((p) => (
        <Card
          key={p.id}
          className="group hover:shadow-elevation transition-shadow duration-300 bg-surface border-border overflow-hidden relative"
        >
          <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-900/50 border-b">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <Plane className="w-4 h-4 text-primary" />
              {p.name}
            </CardTitle>
            {(onEdit || onDelete) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onEdit && (
                    <DropdownMenuItem onClick={() => onEdit(p)}>
                      <Pencil className="w-4 h-4 mr-2" /> Editar
                    </DropdownMenuItem>
                  )}
                  {onDelete && (
                    <DropdownMenuItem onClick={() => onDelete(p)} className="text-rose-600">
                      <Trash2 className="w-4 h-4 mr-2" /> Excluir
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            <div className="flex flex-col">
              <span className="text-sm font-medium text-muted-foreground mb-1">Saldo Atual</span>
              <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                {formatNumber(p.balance)}
                <span className="text-sm font-normal text-muted-foreground ml-1">mi</span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                  Custo Médio (1k)
                </span>
                <span className="font-semibold">{formatCurrency(p.avg_cost)}</span>
              </div>
              <div>
                <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                  Valor Estoque
                </span>
                <span className="font-semibold">{formatCurrency(p.total_inventory_value)}</span>
              </div>
            </div>
            {p.alert_message && (
              <div className="mt-4 pt-4 border-t border-border/50">
                <Badge
                  variant="outline"
                  className="bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30 w-full justify-start py-1.5 font-normal"
                >
                  <AlertTriangle className="w-4 h-4 mr-2 shrink-0" />
                  <span className="truncate">{p.alert_message}</span>
                </Badge>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
      {safePrograms.length === 0 && (
        <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
          Nenhum programa cadastrado. Adicione um para começar!
        </div>
      )}
    </div>
  )
}
