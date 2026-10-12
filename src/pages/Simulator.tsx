import { useState, useEffect } from 'react'
import { getPrograms, Program, sortProgramsByOfficialOrder } from '@/services/api'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { CostScenarioSelector } from '@/components/CostScenarioSelector'
import { formatCurrency, formatNumber } from '@/lib/format'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Calculator,
  Plane,
  Coins,
  DollarSign,
  TrendingUp,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  RotateCcw,
} from 'lucide-react'

export default function Simulator() {
  const [programs, setPrograms] = useState<Program[]>([])
  const [selectedProgramId, setSelectedProgramId] = useState<string>('')
  const [milesNeeded, setMilesNeeded] = useState<string>('30000')
  const [feesBRL, setFeesBRL] = useState<string>('75.00')
  const [cashPriceBRL, setCashPriceBRL] = useState<string>('850.00')
  const [customUnitCost, setCustomUnitCost] = useState<string>('')
  const [useCustomCost, setUseCustomCost] = useState<boolean>(false)

  const { getProgramAvgCost, isAlternative } = useCostScenario()

  useEffect(() => {
    getPrograms().then((res) => {
      const sorted = sortProgramsByOfficialOrder(res ?? [])
      setPrograms(sorted)
      if (sorted.length > 0 && !selectedProgramId) {
        setSelectedProgramId(sorted[0].id)
      }
    })
  }, [])

  const selectedProgram = programs.find((p) => p.id === selectedProgramId)
  const defaultAvgCost = selectedProgram ? getProgramAvgCost(selectedProgram) : 0
  const effectiveAvgCost =
    useCustomCost && customUnitCost !== '' ? parseFloat(customUnitCost) || 0 : defaultAvgCost

  const milesNum = parseFloat(milesNeeded) || 0
  const feesNum = parseFloat(feesBRL) || 0
  const cashNum = parseFloat(cashPriceBRL) || 0

  // Cálculo: custo em milhas = (milhas / 1000) * avg_cost + taxas
  const milesCostOnly = (milesNum / 1000) * effectiveAvgCost
  const totalMilesOptionCost = milesCostOnly + feesNum

  // Comparação
  const diff = Math.abs(cashNum - totalMilesOptionCost)
  const milesIsCheaper = totalMilesOptionCost < cashNum
  const isEqual = Math.abs(totalMilesOptionCost - cashNum) < 0.01

  // CPM implícito da passagem pagante: (Preço Dinheiro - Taxas) ÷ (Milhas / 1000)
  const implicitCPM =
    milesNum > 0 && cashNum > feesNum ? (cashNum - feesNum) / (milesNum / 1000) : 0

  // Economia percentual
  const savingsPct =
    cashNum > 0
      ? (Math.abs(cashNum - totalMilesOptionCost) /
          (milesIsCheaper ? cashNum : totalMilesOptionCost)) *
        100
      : 0

  const handleReset = () => {
    setMilesNeeded('30000')
    setFeesBRL('75.00')
    setCashPriceBRL('850.00')
    setCustomUnitCost('')
    setUseCustomCost(false)
  }

  return (
    <div className="space-y-6 animate-fade-in pb-12 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md">
              <Calculator className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <span>Simulador de Emissão</span>
          </h1>
          <p className="text-muted-foreground mt-1 text-xs sm:text-sm">
            Compare emitir com milhas vs. pagar em dinheiro usando o custo real ponderado do seu
            milheiro.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CostScenarioSelector />
          <Button variant="outline" size="sm" onClick={handleReset} className="h-9 text-xs">
            <RotateCcw className="w-3.5 h-3.5 mr-1" /> Redefinir
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Formulário de Parâmetros */}
        <Card className="lg:col-span-5 border-border bg-card shadow-sm">
          <CardHeader className="pb-3 border-b">
            <CardTitle className="text-base font-semibold">Dados da Passagem</CardTitle>
            <CardDescription className="text-xs">
              Informe os dados da emissão para calcular a recomendação ótima.
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            {/* Seletor de Programa */}
            <div className="space-y-1.5">
              <Label htmlFor="sim-program" className="text-xs font-semibold">
                Programa de Fidelidade
              </Label>
              <Select value={selectedProgramId} onValueChange={setSelectedProgramId}>
                <SelectTrigger id="sim-program" className="h-9 text-xs">
                  <SelectValue placeholder="Selecione o programa..." />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      <span className="font-medium">{p.name}</span>{' '}
                      <span className="text-muted-foreground text-[11px]">
                        ({formatCurrency(getProgramAvgCost(p))}/milheiro • Saldo:{' '}
                        {formatNumber(p.balance)})
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Custo Médio Aplicado */}
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-border/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground font-medium">Custo Médio do Programa:</span>
                <span className="font-bold text-foreground tabular-nums">
                  {formatCurrency(effectiveAvgCost)} / 1k
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[11px]">
                <button
                  type="button"
                  onClick={() => setUseCustomCost(!useCustomCost)}
                  className="text-primary hover:underline font-medium"
                >
                  {useCustomCost ? 'Usar custo médio automático' : 'Informar custo diferente'}
                </button>
                {useCustomCost && (
                  <div className="w-24">
                    <Input
                      type="number"
                      step="0.01"
                      value={customUnitCost}
                      onChange={(e) => setCustomUnitCost(e.target.value)}
                      placeholder={String(defaultAvgCost.toFixed(2))}
                      className="h-6 text-xs text-right"
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Milhas Necessárias */}
            <div className="space-y-1.5">
              <Label htmlFor="sim-miles" className="text-xs font-semibold">
                Milhas Necessárias (trecho ou ida/volta)
              </Label>
              <div className="relative">
                <Input
                  id="sim-miles"
                  type="number"
                  value={milesNeeded}
                  onChange={(e) => setMilesNeeded(e.target.value)}
                  placeholder="Ex: 35000"
                  className="pr-12 text-sm font-mono"
                />
                <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-medium">
                  pts
                </span>
              </div>
              {selectedProgram && (
                <div className="flex justify-between items-center text-[11px] text-muted-foreground">
                  <span>
                    Saldo disponível:{' '}
                    {formatNumber(selectedProgram.balance_available ?? selectedProgram.balance)}
                  </span>
                  {(selectedProgram.balance_available ?? selectedProgram.balance) < milesNum ? (
                    <span className="text-rose-500 font-medium">Saldo insuficiente</span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      Saldo suficiente
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Taxas de Embarque em R$ */}
            <div className="space-y-1.5">
              <Label htmlFor="sim-fees" className="text-xs font-semibold">
                Taxas de Embarque / Emissão (R$)
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-muted-foreground font-medium">
                  R$
                </span>
                <Input
                  id="sim-fees"
                  type="number"
                  step="0.01"
                  value={feesBRL}
                  onChange={(e) => setFeesBRL(e.target.value)}
                  placeholder="0.00"
                  className="pl-9 text-sm font-mono"
                />
              </div>
            </div>

            {/* Preço da Passagem no Pagante em R$ */}
            <div className="space-y-1.5">
              <Label htmlFor="sim-cash" className="text-xs font-semibold">
                Preço da Mesma Passagem em Dinheiro (R$)
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-xs text-muted-foreground font-medium">
                  R$
                </span>
                <Input
                  id="sim-cash"
                  type="number"
                  step="0.01"
                  value={cashPriceBRL}
                  onChange={(e) => setCashPriceBRL(e.target.value)}
                  placeholder="0.00"
                  className="pl-9 text-sm font-mono font-bold"
                />
              </div>
              <span className="text-[10px] text-muted-foreground">
                Valor total final cobrado na compra pagante (já com taxas).
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Resultado & Recomendação Estratégica */}
        <div className="lg:col-span-7 space-y-4">
          {/* Card Principal de Recomendação */}
          <Card
            className={`border shadow-md overflow-hidden ${
              isEqual
                ? 'border-border bg-card'
                : milesIsCheaper
                  ? 'border-emerald-500/80 bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/30 dark:from-emerald-950/40 dark:via-slate-900 dark:to-emerald-950/20'
                  : 'border-blue-500/80 bg-gradient-to-br from-blue-50/70 via-white to-blue-50/30 dark:from-blue-950/40 dark:via-slate-900 dark:to-blue-950/20'
            }`}
          >
            <div
              className={`h-2 w-full ${
                isEqual
                  ? 'bg-slate-400'
                  : milesIsCheaper
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                    : 'bg-gradient-to-r from-blue-600 to-indigo-600'
              }`}
            />

            <CardContent className="pt-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <span className="text-[11px] uppercase font-bold tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    Recomendação Inteligente
                  </span>
                  <h3 className="text-xl sm:text-2xl font-black text-foreground">
                    {isEqual ? (
                      'Ambas as opções têm o mesmo custo'
                    ) : milesIsCheaper ? (
                      <span className="text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                        <TrendingDown className="w-6 h-6 shrink-0" />
                        Emitir com Milhas é a Melhor Escolha!
                      </span>
                    ) : (
                      <span className="text-blue-700 dark:text-blue-400 flex items-center gap-2">
                        <DollarSign className="w-6 h-6 shrink-0" />
                        Pagar em Dinheiro é Mais Barato!
                      </span>
                    )}
                  </h3>
                </div>

                {!isEqual && (
                  <Badge
                    className={`text-xs px-3 py-1 font-bold ${
                      milesIsCheaper ? 'bg-emerald-600 text-white' : 'bg-blue-600 text-white'
                    }`}
                  >
                    Economia de {savingsPct.toFixed(1)}%
                  </Badge>
                )}
              </div>

              {/* Destaque da Diferença em R$ */}
              <div className="p-4 rounded-xl bg-background/90 border border-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs text-muted-foreground block font-medium">
                    Diferença a seu favor:
                  </span>
                  <span className="text-3xl sm:text-4xl font-black text-foreground tabular-nums">
                    {formatCurrency(diff)}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground max-w-[240px]">
                  {milesIsCheaper ? (
                    <span>
                      Você economiza <strong>{formatCurrency(diff)}</strong> emitindo com pontos em
                      vez de gastar na passagem pagante.
                    </span>
                  ) : (
                    <span>
                      Suas milhas no programa valem mais guardadas. Pagar em dinheiro economiza{' '}
                      <strong>{formatCurrency(diff)}</strong> do seu estoque.
                    </span>
                  )}
                </div>
              </div>

              {/* Comparativo Lado a Lado */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {/* Opção Milhas */}
                <div
                  className={`p-4 rounded-xl border ${
                    milesIsCheaper
                      ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 ring-1 ring-emerald-500/40'
                      : 'border-border bg-slate-50/60 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-border/50">
                    <span className="font-bold text-xs uppercase flex items-center gap-1.5 text-foreground">
                      <Plane className="w-3.5 h-3.5 text-primary" /> Opção com Milhas
                    </span>
                    {milesIsCheaper && (
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 border-emerald-300 font-bold"
                      >
                        Vencedora
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Custo das milhas:</span>
                      <span className="font-mono font-medium">{formatCurrency(milesCostOnly)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>
                        ({(milesNum / 1000).toFixed(1)}k × {formatCurrency(effectiveAvgCost)})
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Taxas de embarque:</span>
                      <span className="font-mono font-medium">+{formatCurrency(feesNum)}</span>
                    </div>
                    <div className="pt-2 border-t border-border flex justify-between items-baseline">
                      <span className="font-bold text-foreground">Custo Total:</span>
                      <span className="text-lg font-black text-foreground tabular-nums">
                        {formatCurrency(totalMilesOptionCost)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Opção Dinheiro */}
                <div
                  className={`p-4 rounded-xl border ${
                    !milesIsCheaper && !isEqual
                      ? 'border-blue-400 bg-blue-50/50 dark:bg-blue-950/30 ring-1 ring-blue-500/40'
                      : 'border-border bg-slate-50/60 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="flex items-center justify-between pb-2 border-b border-border/50">
                    <span className="font-bold text-xs uppercase flex items-center gap-1.5 text-foreground">
                      <Coins className="w-3.5 h-3.5 text-blue-600" /> Opção em Dinheiro
                    </span>
                    {!milesIsCheaper && !isEqual && (
                      <Badge
                        variant="outline"
                        className="text-[10px] bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 border-blue-300 font-bold"
                      >
                        Vencedora
                      </Badge>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Preço pagante final:</span>
                      <span className="font-mono font-medium">{formatCurrency(cashNum)}</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-muted-foreground">
                      <span>(Já inclui passagens e taxas)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">CPM Implícito gerado:</span>
                      <span className="font-mono font-semibold text-primary">
                        {implicitCPM > 0 ? `${formatCurrency(implicitCPM)} / 1k` : '—'}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-border flex justify-between items-baseline">
                      <span className="font-bold text-foreground">Custo Total:</span>
                      <span className="text-lg font-black text-foreground tabular-nums">
                        {formatCurrency(cashNum)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Análise Estratégica Adicional */}
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-primary" />
                Análise Estratégica do Resgate
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2 text-muted-foreground">
              <p>
                <strong>Valor de venda / CPM gerado:</strong> Esta emissão está valorizando suas
                milhas a <strong className="text-foreground">{formatCurrency(implicitCPM)}</strong>{' '}
                por milheiro. Como seu custo médio de aquisição é de{' '}
                <strong className="text-foreground">{formatCurrency(effectiveAvgCost)}</strong>,
                {implicitCPM > effectiveAvgCost ? (
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {' '}
                    você está obtendo um retorno de +
                    {(((implicitCPM - effectiveAvgCost) / effectiveAvgCost) * 100 || 0).toFixed(0)}%
                    sobre o capital investido nessas milhas.
                  </span>
                ) : (
                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                    {' '}
                    o resgate queima milhas a um valor abaixo do custo médio de compra. Se possível,
                    prefira pagar em dinheiro.
                  </span>
                )}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
