import { useState, useEffect } from 'react'
import {
  Program,
  Transaction,
  TRANSACTION_TYPES,
  createTransaction,
  updateTransaction,
} from '@/services/api'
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
import { Loader2 } from 'lucide-react'

const TYPE_LABELS: Record<string, string> = {
  saldo_inicial: 'Saldo Inicial',
  voo: 'Voo',
  clube: 'Clube',
  cartao: 'Cartão',
  resgate: 'Resgate',
  reembolso: 'Reembolso',
  nomad: 'Nomad',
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
  const [form, setForm] = useState({
    date: '',
    program_id: '',
    type: '',
    quantity: '',
    is_credit: true,
    unit_cost: '',
    notes: '',
  })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setForm({
        date: transaction
          ? transaction.date.split(' ')[0].split('T')[0]
          : new Date().toISOString().split('T')[0],
        program_id: transaction?.program_id || programs[0]?.id || '',
        type: transaction?.type || '',
        quantity: transaction ? String(transaction.quantity) : '',
        is_credit: transaction?.is_credit ?? true,
        unit_cost: transaction ? String(transaction.unit_cost) : '',
        notes: transaction?.notes || '',
      })
    }
  }, [open, transaction, programs])

  const set = (key: string, val: string | boolean) => setForm((prev) => ({ ...prev, [key]: val }))

  const handleSubmit = async () => {
    if (!form.program_id || !form.type || !form.quantity) {
      toast({ title: 'Preencha os campos obrigatórios', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const prog = programs.find((p) => p.id === form.program_id)
      const qty = Number(form.quantity)
      const currentBalance = prog?.balance || 0
      const oldEffect = transaction
        ? transaction.is_credit
          ? transaction.quantity
          : -transaction.quantity
        : 0
      const newEffect = form.is_credit ? qty : -qty
      const balanceAfter = currentBalance - oldEffect + newEffect

      const payload = {
        program_id: form.program_id,
        date: form.date,
        type: form.type,
        quantity: qty,
        is_credit: form.is_credit,
        unit_cost: Number(form.unit_cost) || 0,
        notes: form.notes,
        balance_after: balanceAfter,
      }

      if (transaction) {
        await updateTransaction(transaction.id, payload)
        toast({ title: 'Movimentação atualizada!' })
      } else {
        await createTransaction(payload)
        toast({ title: 'Movimentação registrada!' })
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      toast({
        title: 'Erro',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>
            {transaction ? 'Editar Movimentação' : 'Registrar Movimentação'}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tx-date">Data</Label>
              <Input
                id="tx-date"
                type="date"
                value={form.date}
                onChange={(e) => set('date', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-program">Programa</Label>
              <Select value={form.program_id} onValueChange={(v) => set('program_id', v)}>
                <SelectTrigger id="tx-program">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {programs.map((p) => (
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
              <Label htmlFor="tx-type">Tipo</Label>
              <Select value={form.type} onValueChange={(v) => set('type', v)}>
                <SelectTrigger id="tx-type">
                  <SelectValue placeholder="Selecione..." />
                </SelectTrigger>
                <SelectContent>
                  {TRANSACTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tx-qty">Quantidade</Label>
              <Input
                id="tx-qty"
                type="number"
                value={form.quantity}
                onChange={(e) => set('quantity', e.target.value)}
                placeholder="0"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="tx-cost">Custo/1k (R$)</Label>
              <Input
                id="tx-cost"
                type="number"
                step="0.01"
                value={form.unit_cost}
                onChange={(e) => set('unit_cost', e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div className="flex items-center justify-between pt-6">
              <Label htmlFor="tx-credit">Crédito</Label>
              <Switch
                id="tx-credit"
                checked={form.is_credit}
                onCheckedChange={(v) => set('is_credit', v)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="tx-notes">Observações</Label>
            <Textarea
              id="tx-notes"
              value={form.notes}
              onChange={(e) => set('notes', e.target.value)}
              placeholder="Opcional..."
              rows={2}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {transaction ? 'Salvar' : 'Registrar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
