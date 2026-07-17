import { Program, Transaction } from '@/services/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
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

export function HistoryChart() {
  return (
    <Card className="bg-white border-slate-200">
      <CardHeader>
        <CardTitle className="text-base font-semibold text-slate-900">
          Evolução do Saldo Global
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            total: {
              label: 'Total de Milhas',
              color: 'hsl(var(--primary))',
            },
          }}
          className="h-[300px] w-full"
        >
          <AreaChart data={MOCK_HISTORY_DATA} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="fillTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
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
              tickFormatter={(val) => `${val / 1000}k`}
              dx={-10}
            />
            <ChartTooltip
              content={<ChartTooltipContent formatter={(val) => formatMiles(val as number)} />}
            />
            <Area
              type="monotone"
              dataKey="total"
              stroke="hsl(var(--primary))"
              strokeWidth={2}
              fill="url(#fillTotal)"
              activeDot={{ r: 4, fill: 'hsl(var(--primary))' }}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export function CostComparisonChart({ programs }: { programs: Program[] }) {
  const data = programs
    .filter((p) => p.balance > 0)
    .sort((a, b) => a.avg_cost - b.avg_cost)
    .map((p) => ({
      name: p.name.split(' ')[0], // Short name
      cost: p.avg_cost,
      fullName: p.name,
    }))

  return (
    <Card className="bg-white border-slate-200">
      <CardHeader>
        <CardTitle className="text-base font-semibold text-slate-900">
          Custo Médio por Programa
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={{
            cost: {
              label: 'Custo por 1k',
              color: 'hsl(var(--primary))',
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
            <Bar dataKey="cost" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={24} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}

export default function DashboardCharts({
  programs,
  transactions: _transactions,
}: {
  programs: Program[]
  transactions: Transaction[]
}) {
  return (
    <div className="space-y-6">
      <HistoryChart />
      <CostComparisonChart programs={programs} />
    </div>
  )
}
