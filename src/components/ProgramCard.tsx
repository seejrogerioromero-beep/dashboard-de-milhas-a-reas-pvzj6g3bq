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

  return (
    <Card
      className={cn(
        'overflow-hidden hover:shadow-elevation transition-shadow duration-300 relative group bg-white',
        className,
      )}
    >
      {hasAlert && <div className="absolute top-0 left-0 w-full h-1 bg-amber-500" />}
      <CardContent className="p-5 flex flex-col gap-4">
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
              <Plane className="w-5 h-5 text-slate-600" />
            </div>
            <div>
              <h3 className="font-semibold text-slate-900">{program.name}</h3>
              <p className="text-sm text-slate-500">
                R$ / milheiro:{' '}
                <span className={isAlternative ? 'text-amber-600 font-semibold' : ''}>
                  {formatCurrency(getProgramAvgCost(program))}
                </span>
                {isAlternative && <span className="text-xs text-amber-600 ml-1">(alt)</span>}
              </p>
            </div>
          </div>
          {hasAlert && (
            <Badge
              variant="outline"
              className="bg-amber-50 text-amber-600 border-amber-200 gap-1 pl-1.5 hidden sm:flex"
            >
              <AlertTriangle className="w-3 h-3" />
              Alerta
            </Badge>
          )}
        </div>

        <div>
          <div className="flex justify-between items-baseline mb-1">
            <p className="text-sm font-medium text-slate-500">Saldo Atual</p>
            <p className="text-2xl font-bold text-slate-900 tracking-tight">
              {formatMiles(program.balance)}
            </p>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-slate-500">Custo Total do Estoque</span>
            <span
              className={`font-medium ${isAlternative ? 'text-amber-600 font-semibold' : 'text-slate-700'}`}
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
