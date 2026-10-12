import { useMemo } from 'react'
import { Program, Transaction } from '@/services/api'
import { formatNumber } from '@/lib/format'
import { formatDate } from '@/lib/formatters'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { AlertTriangle, Clock, Calendar, ShieldCheck } from 'lucide-react'

interface ExpiryItem {
  id: string
  programName: string
  holderName: string
  quantity: number
  expiryDate: Date
  daysRemaining: number
  tier: 'urgent' | 'warning' | 'normal' // urgent (<30), warning (<60), normal (<=90)
}

interface ExpiryPanelProps {
  programs: Program[]
  transactions?: Transaction[]
}

export function ExpiryPanel({ programs, transactions = [] }: ExpiryPanelProps) {
  const items = useMemo(() => {
    const now = new Date()
    const nowTime = now.getTime()
    const list: ExpiryItem[] = []

    // 1. Vencimentos específicos de transações de crédito com miles_expiry_date
    const txByProg = new Map<string, Program>()
    programs.forEach((p) => txByProg.set(p.id, p))

    const activeTxExpiries = transactions.filter(
      (t) => t.is_credit && t.miles_expiry_date && t.quantity > 0,
    )

    const progsWithTxExpiry = new Set<string>()

    for (const tx of activeTxExpiries) {
      const p = txByProg.get(tx.program_id)
      if (!p) continue
      const exp = new Date(tx.miles_expiry_date as string)
      const diffDays = Math.ceil((exp.getTime() - nowTime) / (1000 * 60 * 60 * 24))

      if (diffDays >= 0 && diffDays <= 90) {
        progsWithTxExpiry.add(p.id)
        list.push({
          id: `tx-${tx.id}`,
          programName: p.name,
          holderName: p.holder_name || 'Titular Principal',
          quantity: tx.quantity + (tx.bonus_quantity || 0),
          expiryDate: exp,
          daysRemaining: diffDays,
          tier: diffDays <= 30 ? 'urgent' : diffDays <= 60 ? 'warning' : 'normal',
        })
      }
    }

    // 2. Programas que possuem miles_expiry_date cadastrado diretamente
    for (const p of programs) {
      if (p.miles_expiry_date && (p.balance || 0) > 0) {
        const exp = new Date(p.miles_expiry_date)
        const diffDays = Math.ceil((exp.getTime() - nowTime) / (1000 * 60 * 60 * 24))

        if (diffDays >= 0 && diffDays <= 90 && !progsWithTxExpiry.has(p.id)) {
          list.push({
            id: `prog-${p.id}`,
            programName: p.name,
            holderName: p.holder_name || 'Titular Principal',
            quantity: p.balance,
            expiryDate: exp,
            daysRemaining: diffDays,
            tier: diffDays <= 30 ? 'urgent' : diffDays <= 60 ? 'warning' : 'normal',
          })
        }
      }
    }

    // Ordenar do vencimento mais próximo para o mais distante
    return list.sort((a, b) => a.daysRemaining - b.daysRemaining)
  }, [programs, transactions])

  const counts = useMemo(() => {
    return {
      urgent: items.filter((i) => i.tier === 'urgent').length,
      warning: items.filter((i) => i.tier === 'warning').length,
      normal: items.filter((i) => i.tier === 'normal').length,
    }
  }, [items])

  if (items.length === 0) {
    return (
      <Card className="border-border bg-card">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              Milhas a Vencer
            </CardTitle>
            <Badge
              variant="outline"
              className="text-xs text-emerald-600 dark:text-emerald-400 border-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 font-medium"
            >
              <ShieldCheck className="w-3.5 h-3.5 mr-1" />
              Sem milhas a vencer em 90 dias
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <p className="text-xs text-muted-foreground">
            Nenhuma milha cadastrada tem expiração prevista para os próximos 90 dias. Seu saldo está
            seguro!
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border bg-card">
      <CardHeader className="pb-3 border-b">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Milhas a Vencer
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              Acompanhamento proativo de expiração por faixas: &lt;30 dias, &lt;60 dias e até 90
              dias.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {counts.urgent > 0 && (
              <Badge
                variant="outline"
                className="text-[11px] bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-300 font-bold"
              >
                {counts.urgent} &lt; 30 dias (Urgente)
              </Badge>
            )}
            {counts.warning > 0 && (
              <Badge
                variant="outline"
                className="text-[11px] bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-300 font-bold"
              >
                {counts.warning} &lt; 60 dias (Atenção)
              </Badge>
            )}
            {counts.normal > 0 && (
              <Badge
                variant="outline"
                className="text-[11px] bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-border font-medium"
              >
                {counts.normal} até 90 dias
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {items.map((item) => {
            const isUrgent = item.tier === 'urgent'
            const isWarning = item.tier === 'warning'

            const cardClasses = isUrgent
              ? 'border-rose-400 bg-gradient-to-br from-rose-50/80 via-white to-rose-50/40 dark:from-rose-950/40 dark:via-slate-900 dark:to-rose-950/20 shadow-sm ring-1 ring-rose-400/40'
              : isWarning
                ? 'border-amber-400 bg-gradient-to-br from-amber-50/80 via-white to-amber-50/30 dark:from-amber-950/40 dark:via-slate-900 dark:to-amber-950/20 shadow-sm ring-1 ring-amber-400/30'
                : 'border-border/80 bg-gradient-to-br from-slate-50/60 to-transparent dark:from-slate-900/40 dark:to-transparent'

            const badgeClasses = isUrgent
              ? 'bg-rose-600 text-white font-bold'
              : isWarning
                ? 'bg-amber-500 text-white font-bold'
                : 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200'

            return (
              <div
                key={item.id}
                className={`p-3.5 rounded-xl border transition-all ${cardClasses}`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-border/50">
                  <div>
                    <span className="font-bold text-sm text-foreground block truncate">
                      {item.programName}
                    </span>
                    <span className="text-[11px] text-muted-foreground block truncate">
                      Titular: {item.holderName}
                    </span>
                  </div>
                  <Badge className={`text-[10px] px-2 py-0.5 ${badgeClasses}`}>
                    {item.daysRemaining === 0
                      ? 'Vence hoje!'
                      : item.daysRemaining === 1
                        ? '1 dia'
                        : `${item.daysRemaining} dias`}
                  </Badge>
                </div>

                <div className="mt-2.5 flex items-end justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-semibold text-muted-foreground block">
                      Quantidade a vencer
                    </span>
                    <span
                      className={`text-lg font-black tabular-nums ${isUrgent ? 'text-rose-600 dark:text-rose-400' : isWarning ? 'text-amber-700 dark:text-amber-400' : 'text-foreground'}`}
                    >
                      {formatNumber(item.quantity)}
                    </span>
                    <span className="text-xs text-muted-foreground ml-1">pts</span>
                  </div>

                  <div className="text-right text-[11px] text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-muted-foreground" />
                    <span>{formatDate(item.expiryDate.toISOString())}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
