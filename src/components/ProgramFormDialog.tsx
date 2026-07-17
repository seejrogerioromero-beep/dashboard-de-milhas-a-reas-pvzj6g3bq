import { useState, useEffect } from 'react'
import { Program, PROGRAM_TYPES, createProgram, updateProgram } from '@/services/api'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { Loader2 } from 'lucide-react'

interface ProgramFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  program?: Program | null
  onSaved: () => void
}

export function ProgramFormDialog({
  open,
  onOpenChange,
  program,
  onSaved,
}: ProgramFormDialogProps) {
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [balance, setBalance] = useState('')
  const [avgCost, setAvgCost] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (open) {
      setName(program?.name || '')
      setType(program?.type || '')
      setBalance(program ? String(program.balance) : '')
      setAvgCost(program ? String(program.avg_cost) : '')
    }
  }, [open, program])

  const handleSubmit = async () => {
    if (!name.trim() || !type) {
      toast({ title: 'Preencha nome e tipo', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      if (program) {
        await updateProgram(program.id, { name, type })
        toast({ title: 'Programa atualizado!' })
      } else {
        await createProgram({
          name,
          type,
          balance: Number(balance) || 0,
          avg_cost: Number(avgCost) || 0,
        })
        toast({ title: 'Programa criado!' })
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
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{program ? 'Editar Programa' : 'Novo Programa'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="prog-name">Nome</Label>
            <Input
              id="prog-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Smiles"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="prog-type">Tipo</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="prog-type">
                <SelectValue placeholder="Selecione..." />
              </SelectTrigger>
              <SelectContent>
                {PROGRAM_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {!program && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prog-balance">Saldo Inicial</Label>
                <Input
                  id="prog-balance"
                  type="number"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prog-cost">Custo/1k (R$)</Label>
                <Input
                  id="prog-cost"
                  type="number"
                  step="0.01"
                  value={avgCost}
                  onChange={(e) => setAvgCost(e.target.value)}
                  placeholder="0.00"
                />
              </div>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {program ? 'Salvar' : 'Criar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
