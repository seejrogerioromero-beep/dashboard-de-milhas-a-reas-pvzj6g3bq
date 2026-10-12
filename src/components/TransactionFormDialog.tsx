import { useState, useEffect } from 'react'
import {
  Program,
  Transaction,
  TRANSACTION_TYPES,
  PAYMENT_METHODS,
  ORIGIN_PROGRAMS,
  DESTINATION_PROGRAMS,
  createTransaction,
  updateTransaction,
  TransactionInputData,
} from '@/services/api'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { formatCurrency } from '@/lib/format'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { toast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { Loader2, Sparkles, ShieldAlert, ArrowRight } from 'lucide-react'

const TYPE_LABELS: Record<string, string> = {
  saldo_inicial: 'Saldo Inicial',
  voo: 'Voo',
  clube: 'Clube',
  cartao: 'Cartão',
  resgate: 'Resgate',
  reembolso: 'Reembolso',
  compra_milhas: 'Compra de milhas',
  outro: 'Outro',
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  transaction?: Transaction | null
  programs: Program[]
  onSaved: () => void
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  transaction,
  programs,
  onSaved,
}: Props) {
  const { getProgramAvgCost, isAlternative } = useCostScenario()

  const [form, setForm] = useState({
    date: '',
    program_id: '',
    type: '',
    quantity: '',
    is_credit: true,
    total_amount_paid: '',
    unit_cost: '',
    payment_method: 'sem_custo',
    // Restrições da movimentação
    is_bonus: false,
    bonus_quantity: '',
    bonus_description: '',
    miles_expiry_date: '',
    expected_credit_date: '',
    origin_program: '',
    destination_program: '',
    rules: '',
    notes: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      const initialType =
        transaction?.type === 'nomad' ? 'compra_milhas' : transaction?.type || 'clube'
      const isResgate = initialType === 'resgate'
      const initialCredit = isResgate ? false : (transaction?.is_credit ?? true)
      const qtyNum = transaction?.quantity || 0
      const unitCostNum = transaction?.unit_cost || 0
      const initialTotalPaid =
        unitCostNum > 0 && qtyNum > 0 ? ((qtyNum / 1000) * unitCostNum).toFixed(2) : ''

      setForm({
        date: transaction
          ? transaction.date.split(' ')[0].split('T')[0]
          : new Date().toISOString().split('T')[0],
        program_id: transaction?.program_id || programs[0]?.id || '',
        type: initialType,
        quantity: transaction ? String(transaction.quantity) : '',
        is_credit: initialCredit,
        total_amount_paid: initialTotalPaid,
        unit_cost: transaction ? String(transaction.unit_cost) : '',
        payment_method:
          transaction?.payment_method || (unitCostNum > 0 ? 'cartao_credito' : 'sem_custo'),
        is_bonus: Boolean(transaction?.is_bonus),
        bonus_quantity: transaction?.bonus_quantity ? String(transaction.bonus_quantity) : '',
        bonus_description: transaction?.bonus_description || '',
        miles_expiry_date: transaction?.miles_expiry_date
          ? transaction.miles_expiry_date.split(' ')[0].split('T')[0]
          : '',
        expected_credit_date: transaction?.expected_credit_date
          ? transaction.expected_credit_date.split(' ')[0].split('T')[0]
          : '',
        origin_program: transaction?.origin_program || '',
        destination_program: transaction?.destination_program || '',
        rules: transaction?.rules || '',
        notes: transaction?.notes || '',
      })
    }
  }, [open, transaction, programs])

  const set = (key: string, val: string | boolean) => {
    setForm((prev) => {
      const next = { ...prev, [key]: val }

      // Se mudar o tipo para resgate: direção deve obrigatoriamente ser débito (is_credit = false)
      if (key === 'type' && val === 'resgate') {
        next.is_credit = false
      }

      // Se o usuário digitar o valor total pago em R$ e houver quantidade, recalcular o unit_cost
      // O custo efetivo do milheiro é diluído sobre a quantidade total creditada (base + bônus)
      if (key === 'total_amount_paid') {
        const total = parseFloat(String(val))
        const qty = parseFloat(next.quantity) || 0
        const bonus = next.is_bonus ? parseFloat(next.bonus_quantity) || 0 : 0
        const totalQty = qty + bonus
        if (!isNaN(total) && total > 0 && totalQty > 0) {
          next.unit_cost = (total / (totalQty / 1000)).toFixed(2)
        } else if (val === '') {
          next.unit_cost = ''
        }
      }

      // Se o usuário alterar o unit_cost manualmente, atualizar o total pago informado
      if (key === 'unit_cost') {
        const uc = parseFloat(String(val))
        const qty = parseFloat(next.quantity) || 0
        const bonus = next.is_bonus ? parseFloat(next.bonus_quantity) || 0 : 0
        const totalQty = qty + bonus
        if (!isNaN(uc) && uc > 0 && totalQty > 0) {
          next.total_amount_paid = ((totalQty / 1000) * uc).toFixed(2)
        } else if (val === '') {
          next.total_amount_paid = ''
        }
      }

      // Se a quantidade mudar e houver total_amount_paid ou unit_cost
      if (key === 'quantity' || key === 'bonus_quantity' || key === 'is_bonus') {
        const qty = parseFloat(next.quantity) || 0
        const bonus = next.is_bonus ? parseFloat(next.bonus_quantity) || 0 : 0
        const totalQty = qty + bonus
        const total = parseFloat(next.total_amount_paid)
        if (!isNaN(total) && total > 0 && totalQty > 0) {
          next.unit_cost = (total / (totalQty / 1000)).toFixed(2)
        }
      }

      return next
    })
  }

  const handleSubmit = async () => {
    if (!form.program_id) {
      toast({ title: 'Selecione um programa', variant: 'destructive' })
      return
    }
    if (!form.type) {
      toast({ title: 'Selecione o tipo de movimentação', variant: 'destructive' })
      return
    }
    if (!form.quantity || Number(form.quantity) <= 0) {
      toast({ title: 'Informe uma quantidade válida maior que zero', variant: 'destructive' })
      return
    }

    setSaving(true)
    try {
      const prog = programs.find((p) => p.id === form.program_id)
      const qty = Number(form.quantity)
      const bonusQty = form.is_bonus ? Number(form.bonus_quantity) || 0 : 0
      const totalCreditReceived = qty + bonusQty
      const currentBalance = prog?.balance || 0
      const oldEffect = transaction
        ? transaction.is_credit
          ? transaction.quantity + (transaction.bonus_quantity || 0)
          : -transaction.quantity
        : 0
      const newEffect = form.is_credit ? totalCreditReceived : -qty
      const balanceAfter = Math.max(0, currentBalance - oldEffect + newEffect)

      const payload: TransactionInputData = {
        program_id: form.program_id,
        date: form.date ? new Date(form.date).toISOString() : new Date().toISOString(),
        type: form.type === 'nomad' ? 'compra_milhas' : form.type,
        quantity: qty,
        is_credit: form.type === 'resgate' ? false : form.is_credit,
        unit_cost: Number(form.unit_cost) || 0,
        payment_method: form.payment_method || 'sem_custo',
        is_bonus: form.is_bonus,
        bonus_quantity: bonusQty,
        bonus_description: form.bonus_description.trim(),
        miles_expiry_date: form.miles_expiry_date
          ? new Date(form.miles_expiry_date).toISOString()
          : null,
        expected_credit_date: form.expected_credit_date
          ? new Date(form.expected_credit_date).toISOString()
          : null,
        origin_program: form.origin_program || undefined,
        destination_program: form.destination_program || undefined,
        rules: form.rules.trim(),
        notes: form.notes.trim(),
        balance_after: balanceAfter,
      }

      if (transaction) {
        await updateTransaction(transaction.id, payload)
        toast({ title: 'Movimentação atualizada com sucesso!' })
      } else {
        await createTransaction(payload)
        toast({ title: 'Movimentação registrada com sucesso!' })
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      toast({
        title: 'Erro ao salvar movimentação',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {transaction ? 'Editar Movimentação' : 'Registrar Movimentação'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Dados Principais */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tx-date">Data *</Label>
              <Input
                id="tx-date"
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-program">Programa *</Label>
              <Select value={form.program_id} onValueChange={(v) => set('program_id', v)}>
                <SelectTrigger id="tx-program">
                  <SelectValue placeholder="Selecione o programa..." />
                </SelectTrigger>
                <SelectContent>
                  {programs
                    .slice()
                    .sort((a, b) => {
                      const orderA = a.sort_order ?? 999
                      const orderB = b.sort_order ?? 999
                      if (orderA !== orderB) return orderA - orderB
                      return (b.balance || 0) - (a.balance || 0)
                    })
                    .map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tx-type">Tipo *</Label>
              <Select value={form.type} onValueChange={(v) => set('type', v)}>
                <SelectTrigger id="tx-type">
                  <SelectValue placeholder="Selecione o tipo..." />
                </SelectTrigger>
                <SelectContent>
                  {TRANSACTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t] || t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-qty">Quantidade de Milhas *</Label>
              <Input
                id="tx-qty"
                type="number"
                value={form.quantity}
                onChange={(e) => set('quantity', e.target.value)}
                placeholder="Ex: 10000"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tx-cost">Custo / 1k (R$)</Label>
              <Input
                id="tx-cost"
                type="number"
                step="0.01"
                value={form.unit_cost}
                onChange={(e) => set('unit_cost', e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="flex flex-col justify-end">
              <div className="flex items-center justify-between pt-2">
                <Label
                  htmlFor="tx-credit"
                  className={`text-xs ${form.type === 'resgate' ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'}`}
                >
                  {form.is_credit ? 'Entrada (Crédito)' : 'Saída (Débito)'}
                  {form.type === 'resgate' && (
                    <span className="block text-[10px] text-muted-foreground">
                      Resgate é sempre débito
                    </span>
                  )}
                </Label>
                <Switch
                  id="tx-credit"
                  checked={form.is_credit}
                  disabled={form.type === 'resgate'}
                  onCheckedChange={(v) => set('is_credit', v)}
                />
              </div>
            </div>
          </div>

          {/* CUSTOS CALCULADOS EM TEMPO REAL E FORMA DE PAGAMENTO */}
          {(() => {
            const selectedProg = programs.find((p) => p.id === form.program_id)
            const qtyNum = parseFloat(form.quantity) || 0
            const bonusNum = form.is_bonus ? parseFloat(form.bonus_quantity) || 0 : 0
            const totalMilesReceived = qtyNum + bonusNum
            const progAvgCost = selectedProg ? getProgramAvgCost(selectedProg) : 0
            const baseThousands = qtyNum / 1000
            const totalThousands = totalMilesReceived / 1000

            // Custo estimado da movimentação pelo custo médio atual do programa
            const estimatedProgramCost =
              totalThousands > 0 && progAvgCost > 0 ? totalThousands * progAvgCost : 0

            // Custo por milheiro resultante do valor financeiro informado diluído pelo total recebido (base + bônus)
            const unitCostNum = parseFloat(form.unit_cost) || 0
            const totalPaidNum = parseFloat(form.total_amount_paid) || 0
            const calculatedTotalFromUnit =
              unitCostNum > 0 && totalThousands > 0 ? unitCostNum * totalThousands : 0
            const effectiveTotalPaid = totalPaidNum > 0 ? totalPaidNum : calculatedTotalFromUnit

            return (
              <div className="space-y-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-border/80 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label htmlFor="tx-total-paid" className="text-xs">
                      Valor Financeiro Pago (R$)
                    </Label>
                    <Input
                      id="tx-total-paid"
                      type="number"
                      step="0.01"
                      value={form.total_amount_paid}
                      onChange={(e) => set('total_amount_paid', e.target.value)}
                      placeholder="Ex: 350.00"
                      className="h-8 text-xs"
                    />
                    <span className="text-[10px] text-muted-foreground block">
                      Opcional — dilui sobre o lote total
                    </span>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="tx-payment-method" className="text-xs">
                      Forma de Pagamento
                    </Label>
                    <Select
                      value={form.payment_method}
                      onValueChange={(v) => set('payment_method', v)}
                    >
                      <SelectTrigger id="tx-payment-method" className="h-8 text-xs">
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_METHODS.map((pm) => (
                          <SelectItem key={pm.value} value={pm.value}>
                            {pm.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Exibição automática e transparente dos custos */}
                <div className="pt-2 border-t border-border/60 grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[10px] uppercase font-medium text-muted-foreground block">
                      Custo Total da Movimentação
                    </span>
                    <span className="text-sm font-bold text-foreground tabular-nums">
                      {estimatedProgramCost > 0 ? formatCurrency(estimatedProgramCost) : '—'}
                    </span>
                    <span className="text-[10px] text-muted-foreground block">
                      {selectedProg
                        ? `(${totalThousands.toFixed(1)}k pts × ${formatCurrency(progAvgCost)})`
                        : 'Selecione um programa'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] uppercase font-medium text-muted-foreground block">
                      Custo / Milheiro Resultante (Diluído)
                    </span>
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {unitCostNum > 0 ? formatCurrency(unitCostNum) : '—'}
                    </span>
                    <span className="text-[10px] text-muted-foreground block">
                      {effectiveTotalPaid > 0 && totalThousands > 0
                        ? `${formatCurrency(effectiveTotalPaid)} ÷ ${totalThousands.toFixed(1)}k milhas totais`
                        : 'Calculado se valor R$ informado'}
                    </span>
                  </div>
                </div>
              </div>
            )
          })()}

          {/* SEÇÃO AGRUPADA: RESTRIÇÕES DA MOVIMENTAÇÃO */}
          <div className="p-3.5 rounded-xl bg-gradient-to-br from-indigo-50/50 via-sky-50/30 to-slate-50 dark:from-slate-900/80 dark:via-indigo-950/20 dark:to-slate-900/60 border border-sky-200/60 dark:border-sky-900/40 space-y-3.5">
            <div className="flex items-center justify-between border-b border-sky-200/60 dark:border-sky-900/40 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-400">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-foreground">Restrições da Movimentação</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Bônus, validade das milhas creditadas, data prevista e programas
                  </p>
                </div>
              </div>
            </div>

            {/* BÔNUS: Switch / Combo + Descrição */}
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg bg-background/80 border border-border/60">
                <div className="space-y-0.5">
                  <Label
                    htmlFor="tx-bonus-switch"
                    className="text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    Esta movimentação é um Bônus?
                  </Label>
                  <p className="text-[10px] text-muted-foreground">
                    Identifica créditos provenientes de campanhas promocionais bonificadas
                  </p>
                </div>
                <Switch
                  id="tx-bonus-switch"
                  checked={form.is_bonus}
                  onCheckedChange={(v) => set('is_bonus', v)}
                />
              </div>

              {form.is_bonus && (
                <div className="space-y-2 p-2.5 rounded-lg bg-background/90 border border-sky-300 dark:border-sky-800 animate-in fade-in duration-200">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label
                        htmlFor="tx-bonus-qty"
                        className="text-[11px] font-semibold text-sky-700 dark:text-sky-300"
                      >
                        Milhas de Bônus Recebidas
                      </Label>
                      <Input
                        id="tx-bonus-qty"
                        type="number"
                        value={form.bonus_quantity}
                        onChange={(e) => set('bonus_quantity', e.target.value)}
                        placeholder="Ex: 10000"
                        className="h-8 text-xs bg-background font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="tx-bonus-desc" className="text-[11px] font-medium">
                        Descrição / Campanha
                      </Label>
                      <Input
                        id="tx-bonus-desc"
                        value={form.bonus_description}
                        onChange={(e) => set('bonus_description', e.target.value)}
                        placeholder="Ex: 100% bônus Livelo"
                        className="h-8 text-xs bg-background"
                      />
                    </div>
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    Ao definir bônus no mesmo lote, o custo pago em R$ é diluído sobre o total
                    creditado (base + bônus), refletindo o milheiro real mais barato sem custo zero
                    isolado.
                  </p>
                </div>
              )}
            </div>

            {/* DATAS: Validade das Milhas Creditadas & Data Prevista de Crédito */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="tx-miles-expiry" className="text-[11px] font-medium">
                  Validade das Milhas Creditadas
                </Label>
                <Input
                  id="tx-miles-expiry"
                  type="date"
                  value={form.miles_expiry_date}
                  onChange={(e) => set('miles_expiry_date', e.target.value)}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground block">
                  Quando essas milhas expiram
                </span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="tx-expected-credit" className="text-[11px] font-medium">
                  Data Prevista de Crédito
                </Label>
                <Input
                  id="tx-expected-credit"
                  type="date"
                  value={form.expected_credit_date}
                  onChange={(e) => set('expected_credit_date', e.target.value)}
                  className="h-8 text-xs bg-background"
                />
                <span className="text-[10px] text-muted-foreground block">
                  Se ainda não caiu de imediato
                </span>
              </div>
            </div>

            {/* COMBOS: Programa de Origem & Programa de Destino */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1">
                <Label htmlFor="tx-origin-program" className="text-[11px] font-medium">
                  Programa de Origem
                </Label>
                <Select
                  value={form.origin_program || 'none'}
                  onValueChange={(v) => set('origin_program', v === 'none' ? '' : v)}
                >
                  <SelectTrigger id="tx-origin-program" className="h-8 text-xs bg-background">
                    <SelectValue placeholder="Selecione origem..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum / Não aplicável</SelectItem>
                    {ORIGIN_PROGRAMS.map((op) => (
                      <SelectItem key={op.value} value={op.value}>
                        {op.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-[10px] text-muted-foreground block">
                  Livelo, Esfera, Banco, etc.
                </span>
              </div>

              <div className="space-y-1">
                <Label htmlFor="tx-dest-program" className="text-[11px] font-medium">
                  Programa de Destino
                </Label>
                <Select
                  value={form.destination_program || 'none'}
                  onValueChange={(v) => set('destination_program', v === 'none' ? '' : v)}
                >
                  <SelectTrigger id="tx-dest-program" className="h-8 text-xs bg-background">
                    <SelectValue placeholder="Selecione destino..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum / Não aplicável</SelectItem>
                    {DESTINATION_PROGRAMS.map((dp) => (
                      <SelectItem key={dp.value} value={dp.value}>
                        {dp.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-[10px] text-muted-foreground block">
                  Smiles, Azul, Latam, etc.
                </span>
              </div>
            </div>
          </div>

          {/* CAMPO DEDICADO: REGRAS DA MOVIMENTAÇÃO */}
          <div className="space-y-1.5">
            <Label htmlFor="tx-rules" className="text-xs font-semibold">
              Regras da Movimentação
            </Label>
            <Textarea
              id="tx-rules"
              value={form.rules}
              onChange={(e) => set('rules', e.target.value)}
              placeholder="Ex: Válido por 24 meses; bônus expira em 6 meses; regras do clube 10.000..."
              rows={2}
              className="text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              Condições específicas, expiração de bônus, regras do clube ou fidelidade.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-notes" className="text-xs">
              Observações Gerais
            </Label>
            <Textarea
              id="tx-notes"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Ex: Transferência bonificada 100%, compra de passagem..."
              rows={2}
              className="text-xs"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {transaction ? 'Salvar Alterações' : 'Registrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
