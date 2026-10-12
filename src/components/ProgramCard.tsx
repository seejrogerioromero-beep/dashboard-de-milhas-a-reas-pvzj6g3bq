import { Program } from '@/services/api'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatCurrency, formatMiles } from '@/lib/formatters'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { AlertTriangle, Plane } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ProgramCard({ program, className }: { program: Program; className?: string }) {
  const hasAlert = !!program.alert_message
  const { getProgramAvgCost, getProgramInventoryValue, isAlternative } = useCostScenario()

  const getProgramStyle = (slug?: string, name?: string) => {
    const s = (slug || name || '').toLowerCase()
    if (s.includes('latam')) {
      return {
        bar: 'bg-gradient-to-r from-red-600 via-rose-500 to-red-600',
        iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
      }
    }
    if (s.includes('smiles')) {
      return {
        bar: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600',
        iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
      }
    }
    if (s.includes('azul')) {
      return {
        bar: 'bg-gradient-to-r from-sky-500 via-blue-600 to-cyan-500',
        iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
      }
    }
    if (s.includes('livelo')) {
      return {
        bar: 'bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600',
        iconBg: 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
      }
    }
    if (s.includes('esfera')) {
      return {
        bar: 'bg-gradient-to-r from-red-600 via-red-500 to-amber-600',
        iconBg: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400',
      }
    }
    return {
      bar: 'bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500',
      iconBg: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
    }
  }

  const pStyle = getProgramStyle(program.slug, program.name)

  return (
    <Card
      className={cn(
        'overflow-hidden hover:shadow-lg transition-all duration-300 relative group bg-card border-border/80 rounded-xl',
        className,
      )}
    >
      <div className={`h-1.5 w-full ${pStyle.bar}`} />
      {hasAlert && <div className="absolute top-1.5 left-0 w-full h-0.5 bg-amber-500" />}
      <CardContent className="p-5 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl ${pStyle.iconBg} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-300 shadow-sm`}
            >
              <Plane className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-foreground leading-none">{program.name}</h3>
              <p className="text-xs text-muted-foreground mt-1">
                R$ / milheiro:{' '}
                <span
                  className={
                    isAlternative ? 'text-amber-600 font-semibold' : 'font-medium text-foreground'
                  }
                >
                  {formatCurrency(getProgramAvgCost(program))}
                </span>
                {isAlternative && <span className="text-xs text-amber-600 ml-1">(alt)</span>}
              </p>
            </div>
          </div>
          {hasAlert && (
            <Badge
              variant="outline"
              className="bg-amber-50 text-amber-700 border-amber-200 gap-1 pl-1.5"
            >
              <AlertTriangle className="w-3 h-3 text-amber-600" />
              Alerta
            </Badge>
          )}
        </div>
        <div>
          <div className="flex justify-between items-baseline mb-1">
            <p className="text-sm font-medium text-slate-500">Saldo Atual</p>
            <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              {formatMiles(program.balance)}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 my-2 p-2 rounded bg-slate-50 dark:bg-slate-900/60 border border-border/80 text-xs">
            <div>
              <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 block">
                Disponível
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatMiles(
                  program.balance_available !== undefined
                    ? program.balance_available
                    : program.balance,
                )}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400 block">
                A Receber
              </span>
              <span className="font-bold text-foreground tabular-nums">
                {formatMiles(program.balance_pending || 0)}
              </span>
            </div>
          </div>

          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">Custo Total do Estoque</span>
            <span
              className={`font-medium ${isAlternative ? 'text-amber-600 font-semibold' : 'text-slate-700 dark:text-slate-300'}`}
            >
              {formatCurrency(getProgramInventoryValue(program))}
            </span>
          </div>
        </div>

        {hasAlert && (
          <div className="mt-2 text-xs text-amber-600 bg-amber-50 p-2 rounded flex items-center gap-1.5 sm:hidden">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>{program.alert_message}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
