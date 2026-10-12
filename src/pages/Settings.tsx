import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/use-auth'
import { toast } from '@/hooks/use-toast'
import pb from '@/lib/pocketbase/client'
import { User, Shield, KeyRound, CheckCircle2, Lock, Download, Database, Check } from 'lucide-react'
import { getPrograms, getTransactions, sortProgramsByOfficialOrder } from '@/services/api'
import { exportFullBackupToCsv } from '@/lib/exportCsv'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import { CostScenarioSelector } from '@/components/CostScenarioSelector'

export default function Settings() {
  const { user } = useAuth()
  const { scenario, isAlternative } = useCostScenario()
  const [name, setName] = useState(user?.name || '')
  const [oldPassword, setOldPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [exportingBackup, setExportingBackup] = useState(false)
  const [backupSuccess, setBackupSuccess] = useState(false)

  const handleExportFullBackup = async () => {
    setExportingBackup(true)
    setBackupSuccess(false)
    try {
      const [programs, transactions] = await Promise.all([getPrograms(), getTransactions()])

      exportFullBackupToCsv(
        sortProgramsByOfficialOrder(programs || []),
        transactions || [],
        'backup_completo_milhas',
        scenario,
      )

      setBackupSuccess(true)
      toast({
        title: 'Backup exportado com sucesso!',
        description: `Arquivo CSV gerado com ${programs.length} programa(s) e ${transactions.length} movimentação(ões) (${isAlternative ? 'Cenário Alternativo' : 'Custo Oficial'}).`,
      })
      setTimeout(() => setBackupSuccess(false), 3500)
    } catch (err: unknown) {
      toast({
        title: 'Erro ao gerar backup',
        description: err instanceof Error ? err.message : 'Falha ao buscar dados',
        variant: 'destructive',
      })
    } finally {
      setExportingBackup(false)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.id) return
    setSavingProfile(true)
    try {
      await pb.collection('users').update(user.id, { name })
      toast({ title: 'Perfil atualizado com sucesso!' })
    } catch (err: unknown) {
      toast({
        title: 'Erro ao atualizar perfil',
        description: err instanceof Error ? err.message : 'Falha na requisição',
        variant: 'destructive',
      })
    } finally {
      setSavingProfile(false)
    }
  }

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user?.id) return
    if (password !== passwordConfirm) {
      toast({ title: 'A nova senha e a confirmação não coincidem', variant: 'destructive' })
      return
    }
    if (password.length < 8) {
      toast({ title: 'A senha deve conter ao menos 8 caracteres', variant: 'destructive' })
      return
    }

    setSavingPassword(true)
    try {
      await pb.collection('users').update(user.id, {
        oldPassword,
        password,
        passwordConfirm,
      })
      toast({ title: 'Senha alterada com sucesso!' })
      setOldPassword('')
      setPassword('')
      setPasswordConfirm('')
    } catch (err: unknown) {
      toast({
        title: 'Erro ao alterar senha',
        description:
          err instanceof Error ? err.message : 'Verifique a senha atual e tente novamente',
        variant: 'destructive',
      })
    } finally {
      setSavingPassword(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl animate-fade-in pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Configurações</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Gerenciamento da sua conta, credenciais e preferências do sistema.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* DADOS DO USUÁRIO */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="w-5 h-5 text-primary" /> Meus Dados
            </CardTitle>
            <CardDescription>
              Atualize as informações de identificação do titular da conta.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="user-email">E-mail</Label>
                <Input id="user-email" value={user?.email || ''} disabled className="bg-muted" />
                <p className="text-xs text-muted-foreground">
                  O e-mail principal é utilizado para login.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="user-name">Nome Completo</Label>
                <Input
                  id="user-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Seu nome completo"
                />
              </div>

              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Salvando...' : 'Salvar Informações'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* SEGURANÇA E SENHA */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" /> Segurança & Senha
            </CardTitle>
            <CardDescription>Altere a sua senha de acesso ao Dashboard de Milhas.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="old-pass">Senha Atual</Label>
                <Input
                  id="old-pass"
                  type="password"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="new-pass">Nova Senha</Label>
                <Input
                  id="new-pass"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo de 8 caracteres"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-pass">Confirmar Nova Senha</Label>
                <Input
                  id="confirm-pass"
                  type="password"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder="Repita a nova senha"
                />
              </div>

              <Button type="submit" disabled={savingPassword} variant="secondary">
                {savingPassword ? 'Alterando...' : 'Atualizar Senha'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* PREFERÊNCIA DE CENÁRIO DE CUSTOS */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" /> Cenário de Custo do Milheiro
          </CardTitle>
          <CardDescription>
            Escolha qual tabela de custos médios utilizar nos cálculos de inventário e resumo.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <CostScenarioSelector showDescription />
          <p className="text-xs text-muted-foreground">
            Sua escolha fica salva neste navegador e altera imediatamente os valores exibidos no
            Dashboard, detalhes de programas e exportações CSV. O banco de dados sempre preserva os
            custos oficiais.
          </p>
        </CardContent>
      </Card>

      {/* BACKUP COMPLETO DA BASE */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Database className="w-5 h-5 text-primary" /> Backup Completo da Base
          </CardTitle>
          <CardDescription>
            Exporte todos os programas, dados de acesso, documentos e todas as movimentações
            históricas em um único arquivo compatível com Excel (CSV PT-BR com ponto e vírgula e BOM
            UTF-8).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            O backup completo é ideal para manter uma cópia de segurança física no seu computador ou
            para alimentar planilhas externas. Os valores refletem o cenário de custos atualmente
            ativo ({isAlternative ? 'Cenário Alternativo' : 'Oficial da Planilha'}).
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button onClick={handleExportFullBackup} disabled={exportingBackup} className="gap-2">
              {backupSuccess ? (
                <>
                  <Check className="w-4 h-4 text-emerald-300" /> Backup Gerado!
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  {exportingBackup ? 'Exportando base de dados...' : 'Exportar backup completo'}
                </>
              )}
            </Button>
            <span className="text-xs text-muted-foreground">
              Formato: CSV estruturado (Microsoft Excel UTF-8)
            </span>
          </div>
        </CardContent>
      </Card>
      {/* SEGURANÇA DAS CREDENCIAIS DOS PROGRAMAS */}
      <Card className="bg-slate-50 dark:bg-slate-900 border-border">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Criptografia de Credenciais nos Programas
          </CardTitle>
          <CardDescription>
            Como suas senhas e acessos aos programas de fidelidade são protegidos.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-foreground">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              <strong>Padrão AES-GCM (256 bits):</strong> Todas as senhas cadastradas nos programas
              (TAP, ALL, British, Qatar, Esfera, Iberia, etc.) são cifradas antes do envio.
            </span>
          </div>
          <div className="flex items-start gap-2">
            <Lock className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            <span>
              <strong>Privacidade de Tela:</strong> Os dados de login, passaporte e visto ficam
              recolhidos por padrão e as senhas só são reveladas mediante clique no ícone de
              exibição.
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
