import { useMemo } from 'react'
import { Program, Transaction } from '@/services/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from '@/components/ui/chart'
import {
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts'
import { formatCurrency, formatMiles } from '@/lib/formatters'

const MOCK_HISTORY_DATA = [
  { month: 'Jan', total: 120000 },
  { month: 'Fev', total: 145000 },
  { month: 'Mar', total: 140000 },
  { month: 'Abr', total: 180000 },
  { month: 'Mai', total: 210000 },
  { month: 'Jun', total: 205000 },
  { month: 'Jul', total: 250000 },
  { month: 'Ago', total: 240000 },
  { month: 'Set', total: 290000 },
  { month: 'Out', total: 310000 },
  { month: 'Nov', total: 295000 },
  { month: 'Dez', total: 337000 },
]

export function HistoryChart({
  transactions = [],
  programs = [],
}: {
  transactions?: Transaction[]
  programs?: Program[]
}) {
  // Se temos movimentações e programas, calcula histórico real acumulado dos últimos 12 meses
  const historyData = (() => {
    const currentTotal = (programs || []).reduce((acc, p) => acc + (p.balance || 0), 0)

    if (!transactions || transactions.length === 0) {
      // Se não há movimentações no filtro, mostra pontos baseados no saldo atual
      return [{ month: 'Saldo Atual', total: currentTotal }]
    }

    // Ordenar todas as transações por data crescente
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    )

    // Agrupa por Mês/Ano (ex: Jan/26, Fev/26) pegando o último saldo conhecido
    const monthNames = [
      'Jan',
      'Fev',
      'Mar',
      'Abr',
      'Mai',
      'Jun',
      'Jul',
      'Ago',
      'Set',
      'Out',
      'Nov',
      'Dez',
    ]

    const monthlyMap = new Map<string, number>()

    sorted.forEach((tx) => {
      try {
        const d = new Date(tx.date)
        const key = `${monthNames[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`
        // tx.balance_after é o saldo pós-movimentação
        monthlyMap.set(key, tx.balance_after)
      } catch {
        // ignore
      }
    })

    if (monthlyMap.size === 0) {
      return [{ month: 'Atual', total: currentTotal }]
    }

    const data = Array.from(monthlyMap.entries()).map(([month, total]) => ({
      month,
      total,
    }))

    // Se tiver apenas 1 ponto, adiciona o estado consolidado atual para renderizar curva suave
    if (data.length === 1 && currentTotal !== data[0].total) {
      data.push({ month: 'Atual', total: currentTotal })
    }

    return data
  })()

  return (
    <Card className="bg-card border-border shadow-subtle overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400" />
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-foreground flex items-center justify-between">
          <span>Evolução do Saldo</span>
          <span className="text-xs font-normal text-muted-foreground">Histórico mensal</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            total: {
              label: 'Total de Milhas',
              color: '#2563eb',
            },
          }}
          className="h-[300px] w-full"
        >
          <AreaChart data={historyData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              dy={10}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : `${val}`)}
              dx={-10}
            />
            <ChartTooltip
              content={<ChartTooltipContent formatter={(val) => formatMiles(val as number)} />}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="#2563eb"
              strokeWidth={2.5}
              fill="url(#fillTotal)"
              activeDot={{ r: 5, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export function CostComparisonChart({ programs }: { programs: Program[] }) {
  const { getProgramAvgCost, isAlternative } = useCostScenario()

  const data = useMemo(() => {
    return programs
      .filter((p) => p.balance > 0)
      .map((p) => ({
        name: p.name.split(' ')[0],
        cost: getProgramAvgCost(p),
        fullName: p.name,
      }))
      .sort((a, b) => a.cost - b.cost)
  }, [programs, getProgramAvgCost])

  return (
    <Card className="bg-card border-border shadow-subtle overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500" />
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-foreground flex items-center justify-between">
          <span>Custo Médio por Programa (R$ / milheiro)</span>
          {isAlternative ? (
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded">
              Cenário Alternativo
            </span>
          ) : (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
              Custo Oficial
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            cost: {
              label: 'R$ / milheiro',
              color: '#0d9488',
            },
          }}
          className="h-[300px] w-full"
        >
          <BarChart
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 20, left: -20, bottom: 0 }}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              horizontal={true}
              vertical={false}
              stroke="hsl(var(--border))"
            />
            <XAxis
              type="number"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }}
              tickFormatter={(val) => `R$ ${val}`}
            />
            <YAxis
              type="category"
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: 'hsl(var(--foreground))', fontSize: 12, fontWeight: 500 }}
            />
            <ChartTooltip
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.4 }}
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => payload[0]?.payload?.fullName || ''}
                  formatter={(val) => formatCurrency(val as number)}
                />
              }
            />
            <Bar dataKey="cost" fill="#0d9488" radius={[0, 6, 6, 0]} barSize={22} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export default function DashboardCharts({
  programs,
  transactions,
}: {
  programs: Program[]
  transactions: Transaction[]
}) {
  return (
    <div className="space-y-6">
      <HistoryChart transactions={transactions} programs={programs} />
      <CostComparisonChart programs={programs} />
    </div>
  )
}
