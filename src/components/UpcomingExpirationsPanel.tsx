import { Program } from '@/services/api'
import { formatNumber, formatCurrency } from '@/lib/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Calendar,
  AlertTriangle,
  ExternalLink,
  Clock,
  Plane,
  Building2,
  CreditCard,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface UpcomingExpirationsPanelProps {
  programs: Program[]
  selectedPerson?: string
}

type ExpiryCategory = 'expired' | 'critical' | 'warning' | 'normal'

interface ProgramWithExpiry {
  program: Program
  expDate: Date
  daysLeft: number
  category: ExpiryCategory
  badgeText: string
}

export function UpcomingExpirationsPanel({
  programs,
  selectedPerson,
}: UpcomingExpirationsPanelProps) {
  const navigate = useNavigate()
  const { getProgramAvgCost, isAlternative } = useCostScenario()

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Filtra programas com data de validade cadastrada
  const items: ProgramWithExpiry[] = programs
    .filter((p) => Boolean(p.miles_expiry_date))
    .map((p) => {
      const expDate = new Date(p.miles_expiry_date as string)
      const diffTime = expDate.getTime() - today.getTime()
      const daysLeft = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      let category: ExpiryCategory = 'normal'
      let badgeText = ''

      if (daysLeft < 0) {
        category = 'expired'
        badgeText = `Vencido há ${Math.abs(daysLeft)} dia(s)`
      } else if (daysLeft <= 30) {
        category = 'critical'
        badgeText = daysLeft === 0 ? 'Vence hoje!' : `Vence em ${daysLeft} dia(s)`
      } else if (daysLeft <= 180) {
        category = 'warning'
        const months = Math.ceil(daysLeft / 30)
        badgeText = `Vence em ~${months} mês(es)`
      } else {
        category = 'normal'
        badgeText = expDate.toLocaleDateString('pt-BR')
      }

      return {
        program: p,
        expDate,
        daysLeft,
        category,
        badgeText,
      }
    })
    // Ordenar por urgência: menor dias restantes primeiro (vencidos e próximos no topo)
    .sort((a, b) => a.daysLeft - b.daysLeft)

  const getTypeIcon = (type: string) => {
    if (type === 'cartão de crédito')
      return <CreditCard className="w-3.5 h-3.5 text-purple-600 shrink-0" />
    if (type === 'banco') return <Building2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
    return <Plane className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
  }

  const urgentCount = items.filter(
    (i) => i.category === 'expired' || i.category === 'critical',
  ).length

  return (
    <Card className="border-border bg-card shadow-subtle">
      <CardHeader className="pb-3 border-b">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                Próximos Vencimentos de Milhas
                {urgentCount > 0 && (
                  <Badge variant="destructive" className="text-[11px] px-2 py-0.5">
                    {urgentCount} urgente(s)
                  </Badge>
                )}
              </CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {selectedPerson && selectedPerson !== 'all'
                  ? `Prazos de validade das milhas para ${selectedPerson}, ordenados por urgência.`
                  : 'Monitoramento de validade de todos os programas, ordenados por urgência.'}
              </p>
            </div>
          </div>
          {items.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {items.length} programa(s) monitorado(s)
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {items.length === 0 ? (
          <div className="py-6 text-center text-xs text-muted-foreground flex flex-col items-center justify-center gap-1.5">
            <Calendar className="w-6 h-6 text-muted-foreground/50" />
            <p>Nenhum vencimento cadastrado — defina a validade nas edições do programa.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map(({ program: p, expDate, category, badgeText }) => {
              const isExpired = category === 'expired'
              const isCritical = category === 'critical'
              const isWarning = category === 'warning'

              return (
                <div
                  key={p.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between ${
                    isExpired
                      ? 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/30'
                      : isCritical
                        ? 'border-rose-300 bg-rose-50/30 dark:bg-rose-950/20'
                        : isWarning
                          ? 'border-amber-300 bg-amber-50/30 dark:bg-amber-950/20'
                          : 'border-border/80 bg-slate-50/40 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 truncate">
                        {getTypeIcon(p.type)}
                        <span
                          onClick={() => navigate(`/programas/${p.id}`)}
                          className="font-bold text-sm text-foreground truncate cursor-pointer hover:text-primary transition-colors"
                          title="Ver detalhes do programa"
                        >
                          {p.name}
                        </span>
                      </div>
                      <Badge
                        variant="outline"
                        className={`text-[11px] font-medium shrink-0 ${
                          isExpired || isCritical
                            ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200 border-rose-300'
                            : isWarning
                              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200 border-amber-300'
                              : 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200 border-emerald-300'
                        }`}
                      >
                        {(isExpired || isCritical || isWarning) && (
                          <AlertTriangle className="w-3 h-3 mr-1" />
                        )}
                        {badgeText}
                      </Badge>
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between text-xs">
                      <span className="text-muted-foreground">Milhas em risco:</span>
                      <span className="font-extrabold text-foreground tabular-nums text-sm">
                        {formatNumber(p.balance)}
                        <span className="text-[11px] font-normal text-muted-foreground ml-1">
                          pts
                        </span>
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Data de validade:</span>
                      <span className="font-medium text-foreground">
                        {expDate.toLocaleDateString('pt-BR')}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>
                        Custo do estoque em risco
                        {isAlternative && (
                          <span className="text-[10px] text-amber-600 ml-1">(alt)</span>
                        )}
                        :
                      </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                        }`}
                      >
                        {formatCurrency((p.balance / 1000) * getProgramAvgCost(p))}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 pt-2 border-t border-border/50 flex items-center justify-between gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/programas/${p.id}`)}
                      className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground"
                    >
                      Ver detalhes
                    </Button>
                    {p.login_url && (
                      <a
                        href={p.login_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-primary hover:underline font-medium py-1 px-2"
                        title={`Abrir login do ${p.name}`}
                      >
                        <span>Acessar</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
export default UpcomingExpirationsPanel
