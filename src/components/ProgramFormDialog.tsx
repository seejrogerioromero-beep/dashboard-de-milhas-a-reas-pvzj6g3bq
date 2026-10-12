import { useState, useEffect } from 'react'
import {
  Program,
  PROGRAM_TYPES,
  createProgram,
  updateProgram,
  getProgramDefaultSortOrder,
} from '@/services/api'
import { encryptSensitiveText, decryptSensitiveText } from '@/lib/crypto'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'
import { getErrorMessage } from '@/lib/pocketbase/errors'
import { Loader2, Eye, EyeOff, ShieldCheck, Lock } from 'lucide-react'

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
  // Dados Básicos
  const [name, setName] = useState('')
  const [type, setType] = useState('')
  const [balance, setBalance] = useState('')
  const [avgCost, setAvgCost] = useState('')
  const [alertMessage, setAlertMessage] = useState('')
  const [milesExpiryDate, setMilesExpiryDate] = useState('')

  // Meta de Resgate
  const [targetDescription, setTargetDescription] = useState('')
  const [targetMiles, setTargetMiles] = useState('')

  // Login e Credenciais
  const [loginUrl, setLoginUrl] = useState('')
  const [loyaltyNumber, setLoyaltyNumber] = useState('')
  const [rawPassword, setRawPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // Dados do Titular
  const [holderName, setHolderName] = useState('')
  const [identityDoc, setIdentityDoc] = useState('')
  const [passportNumber, setPassportNumber] = useState('')
  const [passportExpiry, setPassportExpiry] = useState('')

  // Visto Americano
  const [visaNumber, setVisaNumber] = useState('')
  const [visaType, setVisaType] = useState('')
  const [visaIssueDate, setVisaIssueDate] = useState('')
  const [visaExpiryDate, setVisaExpiryDate] = useState('')
  const [visaCountry, setVisaCountry] = useState('')

  // Ordem de Classificação
  const [sortOrder, setSortOrder] = useState<string>('')

  const [saving, setSaving] = useState(false)
  const [decrypting, setDecrypting] = useState(false)

  const toDateInputVal = (d?: string) => {
    if (!d) return ''
    return d.split('T')[0].split(' ')[0]
  }

  useEffect(() => {
    if (open) {
      setName(program?.name || '')
      setType(program?.type || '')
      setBalance(program ? String(program.balance) : '')
      setAvgCost(program ? String(program.avg_cost) : '')
      setAlertMessage(program?.alert_message || '')
      setMilesExpiryDate(toDateInputVal(program?.miles_expiry_date))
      setTargetDescription(program?.target_description || '')
      setTargetMiles(program?.target_miles ? String(program.target_miles) : '')

      setLoginUrl(program?.login_url || '')
      setLoyaltyNumber(program?.loyalty_number || '')
      setShowPassword(false)

      setHolderName(program?.holder_name || '')
      setIdentityDoc(program?.identity_doc || '')
      setPassportNumber(program?.passport_number || '')
      setPassportExpiry(toDateInputVal(program?.passport_expiry))

      setVisaNumber(program?.visa_number || '')
      setVisaType(program?.visa_type || 'B1/B2')
      setVisaIssueDate(toDateInputVal(program?.visa_issue_date))
      setVisaExpiryDate(toDateInputVal(program?.visa_expiry_date))
      setVisaCountry(program?.visa_country || 'Estados Unidos')
      setSortOrder(program?.sort_order !== undefined ? String(program.sort_order) : '')

      if (program?.encrypted_password) {
        setDecrypting(true)
        decryptSensitiveText(program.encrypted_password)
          .then((decrypted) => {
            setRawPassword(decrypted)
          })
          .catch(() => {
            setRawPassword('')
          })
          .finally(() => {
            setDecrypting(false)
          })
      } else {
        setRawPassword('')
      }
    }
  }, [open, program])

  const handleSubmit = async () => {
    if (!name.trim() || !type) {
      toast({ title: 'Preencha o nome e o tipo do programa', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      // Criptografar senha se foi preenchida
      let encryptedPassword = program?.encrypted_password || ''
      if (rawPassword.trim()) {
        encryptedPassword = await encryptSensitiveText(rawPassword)
      } else if (!rawPassword) {
        encryptedPassword = ''
      }

      const payload = {
        name: name.trim(),
        type,
        alert_message: alertMessage,
        miles_expiry_date: milesExpiryDate ? new Date(milesExpiryDate).toISOString() : '',
        login_url: loginUrl.trim(),
        loyalty_number: loyaltyNumber.trim(),
        encrypted_password: encryptedPassword,
        holder_name: holderName.trim(),
        identity_doc: identityDoc.trim(),
        passport_number: passportNumber.trim(),
        passport_expiry: passportExpiry ? new Date(passportExpiry).toISOString() : '',
        visa_number: visaNumber.trim(),
        visa_type: visaType.trim(),
        visa_issue_date: visaIssueDate ? new Date(visaIssueDate).toISOString() : '',
        visa_expiry_date: visaExpiryDate ? new Date(visaExpiryDate).toISOString() : '',
        visa_country: visaCountry.trim(),
        target_description: targetDescription.trim(),
        target_miles: targetMiles ? Number(targetMiles) : 0,
        sort_order: sortOrder !== '' ? Number(sortOrder) : getProgramDefaultSortOrder(name),
      }

      if (program) {
        await updateProgram(program.id, payload)
        toast({ title: 'Programa atualizado com sucesso!' })
      } else {
        await createProgram({
          ...payload,
          balance: Number(balance) || 0,
          avg_cost: Number(avgCost) || 0,
        })
        toast({ title: 'Programa criado com sucesso!' })
      }
      onSaved()
      onOpenChange(false)
    } catch (err) {
      toast({
        title: 'Erro ao salvar programa',
        description: getErrorMessage(err),
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {program ? `Editar Programa: ${program.name}` : 'Novo Programa de Fidelidade'}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="geral" className="w-full mt-2">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="geral">Geral & Saldo</TabsTrigger>
            <TabsTrigger value="meta">Meta</TabsTrigger>
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="titular">Titular</TabsTrigger>
            <TabsTrigger value="visto">Visto</TabsTrigger>
          </TabsList>

          {/* ABA 1: GERAL & SALDO */}
          <TabsContent value="geral" className="space-y-4 py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prog-name">Nome do Programa *</Label>
                <Input
                  id="prog-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: TAP Miles&Go, ALL, Smiles"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="prog-type">Tipo *</Label>
                <Select value={type} onValueChange={setType}>
                  <SelectTrigger id="prog-type">
                    <SelectValue placeholder="Selecione o tipo..." />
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
            </div>

            <div className="space-y-2">
              <Label htmlFor="prog-holder-quick">Pessoa / Titular da Conta</Label>
              <Input
                id="prog-holder-quick"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Ex: Rogério Romero, Camila Romero"
              />
              <p className="text-xs text-muted-foreground">
                Identifica o dono deste programa para permitir filtros por pessoa no dashboard
                consolidado.
              </p>
            </div>
            {!program && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-3 bg-slate-50 dark:bg-slate-900 rounded-lg border">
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
                  <Label htmlFor="prog-cost">Custo Médio / 1k (R$)</Label>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="prog-expiry">Data de Vencimento das Milhas (Opcional)</Label>
                <Input
                  id="prog-expiry"
                  type="date"
                  value={milesExpiryDate}
                  onChange={(e) => setMilesExpiryDate(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Preenchimento manual opcional para acompanhamento da validade.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="prog-alert">Mensagem de Observação / Alerta (Opcional)</Label>
                <Input
                  id="prog-alert"
                  value={alertMessage}
                  onChange={(e) => setAlertMessage(e.target.value)}
                  placeholder="Ex: Anotação opcional sobre a conta"
                />
              </div>
            </div>
          </TabsContent>

          {/* ABA 2: META DE RESGATE */}
          <TabsContent value="meta" className="space-y-4 py-3">
            <div className="p-3 bg-muted/60 rounded-lg text-xs text-muted-foreground">
              Defina um objetivo para este programa (ex: passagem de ida e volta, upgrade de classe
              ou estadia). O dashboard mostrará uma barra de progresso sóbria comparando o saldo
              atual com a meta estipulada.
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-desc">Descrição da Meta</Label>
              <Input
                id="target-desc"
                value={targetDescription}
                onChange={(e) => setTargetDescription(e.target.value)}
                placeholder="Ex: Passagem São Paulo ⇄ Miami executiva, 2 noites no resort"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="target-miles">Quantidade de Milhas / Pontos Necessária</Label>
              <Input
                id="target-miles"
                type="number"
                min="0"
                value={targetMiles}
                onChange={(e) => setTargetMiles(e.target.value)}
                placeholder="Ex: 60000, 180000"
              />
              <p className="text-xs text-muted-foreground">
                Deixe em branco ou zero se não desejar meta de resgate para este programa.
              </p>
            </div>
          </TabsContent>

          {/* ABA 3: LOGIN & SENHA CRIPTOGRAFADA */}
          <TabsContent value="login" className="space-y-4 py-3">
            <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-blue-600 dark:text-blue-400" />
              <div>
                <strong>Segurança de Credenciais:</strong> A senha é salva com criptografia AES-GCM
                de 256 bits antes de ir para o banco. Nunca fica em texto puro. O link direto abre o
                portal oficial do programa em uma nova janela.
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prog-login-url">Link Direto para o Login do Programa</Label>
              <Input
                id="prog-login-url"
                type="url"
                value={loginUrl}
                onChange={(e) => setLoginUrl(e.target.value)}
                placeholder="Ex: https://www.latampass.latam.com/ ou https://www.smiles.com.br/login"
              />
              <p className="text-xs text-muted-foreground">
                Permite abrir a página oficial de login do programa em outra aba diretamente pelos
                cards do dashboard.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="prog-loyalty">Número de Fidelidade</Label>
              <Input
                id="prog-loyalty"
                value={loyaltyNumber}
                onChange={(e) => setLoyaltyNumber(e.target.value)}
                placeholder="Ex: 893452109, BA09182736"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="prog-password">Senha de Acesso (Criptografada no banco)</Label>
              <div className="relative">
                <Input
                  id="prog-password"
                  type={showPassword ? 'text' : 'password'}
                  value={rawPassword}
                  onChange={(e) => setRawPassword(e.target.value)}
                  placeholder={decrypting ? 'Descriptografando...' : 'Digite a senha do programa'}
                  className="pr-10"
                  disabled={decrypting}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                <Lock className="w-3 h-3" /> Armazenamento seguro criptografado reversível.
              </p>
            </div>
          </TabsContent>

          {/* ABA 3: DADOS DO TITULAR & PASSAPORTE */}
          <TabsContent value="titular" className="space-y-4 py-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="holder-name">Nome Completo do Titular</Label>
                <Input
                  id="holder-name"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="Nome exatamente como nos documentos"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="holder-doc">Documento de Identidade (RG / CPF)</Label>
                <Input
                  id="holder-doc"
                  value={identityDoc}
                  onChange={(e) => setIdentityDoc(e.target.value)}
                  placeholder="Ex: MG-12.345.678"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
              <div className="space-y-2">
                <Label htmlFor="passport-num">Número do Passaporte</Label>
                <Input
                  id="passport-num"
                  value={passportNumber}
                  onChange={(e) => setPassportNumber(e.target.value)}
                  placeholder="Ex: FB892341"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="passport-exp">Validade do Passaporte</Label>
                <Input
                  id="passport-exp"
                  type="date"
                  value={passportExpiry}
                  onChange={(e) => setPassportExpiry(e.target.value)}
                />
              </div>
            </div>
          </TabsContent>

          {/* ABA 4: VISTO AMERICANO */}
          <TabsContent value="visto" className="space-y-4 py-3">
            <p className="text-xs text-muted-foreground">
              Informações comuns solicitadas em resgates e emissões de voos internacionais.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="visa-num">Número do Visto Americano</Label>
                <Input
                  id="visa-num"
                  value={visaNumber}
                  onChange={(e) => setVisaNumber(e.target.value)}
                  placeholder="Ex: E12345678 ou número em vermelho (Folha do Visto)"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="visa-type">Tipo do Visto</Label>
                <Input
                  id="visa-type"
                  value={visaType}
                  onChange={(e) => setVisaType(e.target.value)}
                  placeholder="Ex: B1/B2, F1, J1"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="visa-issue">Data de Emissão</Label>
                <Input
                  id="visa-issue"
                  type="date"
                  value={visaIssueDate}
                  onChange={(e) => setVisaIssueDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="visa-exp">Data de Validade</Label>
                <Input
                  id="visa-exp"
                  type="date"
                  value={visaExpiryDate}
                  onChange={(e) => setVisaExpiryDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="visa-country">País Emissor</Label>
                <Input
                  id="visa-country"
                  value={visaCountry}
                  onChange={(e) => setVisaCountry(e.target.value)}
                  placeholder="Estados Unidos"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {program ? 'Salvar Alterações' : 'Criar Programa'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
