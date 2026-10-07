import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Program } from '@/services/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { decryptSensitiveText } from '@/lib/crypto'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import {
  AlertTriangle,
  Plane,
  MoreVertical,
  Pencil,
  Trash2,
  ChevronDown,
  ChevronUp,
  User,
  Shield,
  Eye,
  EyeOff,
  Calendar,
  CreditCard,
  Building2,
  FileText,
  ExternalLink,
  Target,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface DashboardCardsProps {
  programs?: Program[] | null
  onEdit?: (program: Program) => void
  onDelete?: (program: Program) => void
}

interface ExpiryStatus {
  status: 'expired' | 'urgent' | 'warning' | 'ok' | 'none'
  message: string
  daysLeft?: number
}

function getExpiryStatus(dateStr?: string, customAlert?: string): ExpiryStatus {
  if (!dateStr) {
    if (customAlert) {
      return { status: 'warning', message: customAlert }
    }
    return { status: 'none', message: '' }
  }

  const expDate = new Date(dateStr)
  if (isNaN(expDate.getTime())) {
    return customAlert
      ? { status: 'warning', message: customAlert }
      : { status: 'none', message: '' }
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const diffTime = expDate.getTime() - today.getTime()
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

  if (diffDays < 0) {
    return {
      status: 'expired',
      message: `Milhas vencidas há ${Math.abs(diffDays)} dia(s)!`,
      daysLeft: diffDays,
    }
  }
  if (diffDays <= 30) {
    return {
      status: 'urgent',
      message: `Vence em ${diffDays} dia(s) (${expDate.toLocaleDateString('pt-BR')})`,
      daysLeft: diffDays,
    }
  }
  if (diffDays <= 180) {
    const months = Math.ceil(diffDays / 30)
    return {
      status: 'warning',
      message: `Vence em ~${months} mês(es) (${expDate.toLocaleDateString('pt-BR')})`,
      daysLeft: diffDays,
    }
  }

  return {
    status: 'ok',
    message: `Vence em ${expDate.toLocaleDateString('pt-BR')}`,
    daysLeft: diffDays,
  }
}

export default function DashboardCards({ programs, onEdit, onDelete }: DashboardCardsProps) {
  const safePrograms = programs ?? []
  const navigate = useNavigate()
  const { getProgramAvgCost, getProgramInventoryValue, isAlternative } = useCostScenario()
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, string>>({})
  const [decryptingId, setDecryptingId] = useState<string | null>(null)

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id)
  }

  const toggleRevealPassword = async (p: Program) => {
    if (revealedPasswords[p.id]) {
      const next = { ...revealedPasswords }
      delete next[p.id]
      setRevealedPasswords(next)
      return
    }

    if (!p.encrypted_password) {
      setRevealedPasswords((prev) => ({ ...prev, [p.id]: '(Sem senha cadastrada)' }))
      return
    }

    setDecryptingId(p.id)
    try {
      const plain = await decryptSensitiveText(p.encrypted_password)
      setRevealedPasswords((prev) => ({
        ...prev,
        [p.id]: plain || '(Não foi possível descriptografar)',
      }))
    } catch {
      setRevealedPasswords((prev) => ({ ...prev, [p.id]: '(Erro)' }))
    } finally {
      setDecryptingId(null)
    }
  }

  const getTypeIcon = (type: string) => {
    if (type === 'cartão de crédito') return <CreditCard className="w-4 h-4 text-purple-600" />
    if (type === 'banco') return <Building2 className="w-4 h-4 text-blue-600" />
    return <Plane className="w-4 h-4 text-emerald-600" />
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-6">
      {safePrograms.map((p) => {
        const expiry = getExpiryStatus(p.miles_expiry_date, p.alert_message)
        const isExpanded = expandedId === p.id
        const isPasswordRevealed = !!revealedPasswords[p.id]

        const hasDetails =
          p.loyalty_number ||
          p.encrypted_password ||
          p.holder_name ||
          p.identity_doc ||
          p.passport_number ||
          p.visa_number

        return (
          <Card
            key={p.id}
            className={`group transition-all duration-200 bg-surface border-border overflow-hidden relative flex flex-col ${
              expiry.status === 'urgent' || expiry.status === 'expired'
                ? 'border-rose-400 dark:border-rose-800'
                : expiry.status === 'warning'
                  ? 'border-amber-400 dark:border-amber-700'
                  : ''
            }`}
          >
            {/* Faixa superior de destaque de vencimento */}
            {expiry.status === 'expired' && (
              <div className="h-1.5 w-full bg-rose-600 animate-pulse" />
            )}
            {expiry.status === 'urgent' && <div className="h-1.5 w-full bg-rose-500" />}
            {expiry.status === 'warning' && <div className="h-1.5 w-full bg-amber-500" />}

            <CardHeader className="flex flex-row items-center justify-between pb-2 bg-slate-50/50 dark:bg-slate-900/50 border-b">
              <CardTitle
                onClick={() => navigate(`/programas/${p.id}`)}
                className="text-base font-bold flex items-center gap-2 truncate cursor-pointer hover:text-primary transition-colors"
                title="Clique para ver o histórico e detalhes do programa"
              >
                {getTypeIcon(p.type)}
                <span className="truncate">{p.name}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition-opacity" />
              </CardTitle>
              <div className="flex items-center gap-1">
                <Badge variant="secondary" className="text-xs uppercase font-medium">
                  {p.type || 'aéreo'}
                </Badge>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 opacity-70 group-hover:opacity-100 transition-opacity"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => navigate(`/programas/${p.id}`)}>
                      <ExternalLink className="w-4 h-4 mr-2" /> Ver Detalhes & Histórico
                    </DropdownMenuItem>
                    {p.login_url && (
                      <DropdownMenuItem asChild>
                        <a
                          href={p.login_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center cursor-pointer"
                        >
                          <ExternalLink className="w-4 h-4 mr-2 text-primary" /> Abrir Login
                        </a>
                      </DropdownMenuItem>
                    )}
                    {onEdit && (
                      <DropdownMenuItem onClick={() => onEdit(p)}>
                        <Pencil className="w-4 h-4 mr-2" /> Editar / Configurar
                      </DropdownMenuItem>
                    )}
                    {onDelete && (
                      <DropdownMenuItem onClick={() => onDelete(p)} className="text-rose-600">
                        <Trash2 className="w-4 h-4 mr-2" /> Excluir
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </CardHeader>

            <CardContent className="pt-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-muted-foreground mb-1">
                    Saldo Atual
                  </span>
                  <div className="text-3xl font-extrabold tracking-tight tabular-nums text-foreground">
                    {formatNumber(p.balance)}
                    <span className="text-sm font-normal text-muted-foreground ml-1">pts</span>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                      Custo Médio (R$ / milheiro)
                      {isAlternative && (
                        <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold lowercase">
                          (alt)
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-semibold ${
                        isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(getProgramAvgCost(p))}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-xs uppercase tracking-wider mb-1">
                      Custo Total do Estoque
                      {isAlternative && (
                        <span className="ml-1 text-[10px] text-amber-600 dark:text-amber-400 font-semibold lowercase">
                          (alt)
                        </span>
                      )}
                    </span>
                    <span
                      className={`font-semibold ${
                        isAlternative ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'
                      }`}
                    >
                      {formatCurrency(getProgramInventoryValue(p))}
                    </span>
                  </div>
                </div>

                {/* META DE RESGATE & PROGRESSO */}
                {Boolean(p.target_miles && p.target_miles > 0) && (
                  <div className="mt-4 pt-3 border-t border-border">
                    {(() => {
                      const targetMiles = p.target_miles || 0
                      const progressPct = Math.min(
                        100,
                        Math.max(0, (p.balance / targetMiles) * 100),
                      )
                      const isComplete = p.balance >= targetMiles
                      return (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className="text-muted-foreground flex items-center gap-1 font-medium truncate max-w-[170px]"
                              title={p.target_description || 'Meta de Resgate'}
                            >
                              <Target className="w-3.5 h-3.5 text-primary shrink-0" />
                              <span className="truncate">
                                {p.target_description || 'Meta de Resgate'}
                              </span>
                            </span>
                            <span
                              className={`tabular-nums font-semibold ${
                                isComplete
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : 'text-foreground'
                              }`}
                            >
                              {progressPct.toFixed(0)}%
                            </span>
                          </div>

                          {/* Barra de Progresso Sóbria */}
                          <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-300 rounded-full ${
                                isComplete ? 'bg-emerald-500' : 'bg-primary'
                              }`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>

                          <div className="flex justify-between items-center text-[11px] text-muted-foreground tabular-nums">
                            <span>{formatNumber(p.balance)}</span>
                            <span>meta: {formatNumber(targetMiles)} pts</span>
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )}

                {/* ALERTA DE VENCIMENTO DINÂMICO */}
                {expiry.status !== 'none' && (
                  <div className="mt-4">
                    <Badge
                      variant="outline"
                      className={`w-full justify-start py-1.5 font-normal text-xs ${
                        expiry.status === 'urgent' || expiry.status === 'expired'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                          : expiry.status === 'warning'
                            ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                            : 'bg-slate-50 text-slate-700 dark:bg-slate-900 border-slate-200'
                      }`}
                    >
                      <AlertTriangle className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                      <span className="truncate">{expiry.message}</span>
                    </Badge>
                  </div>
                )}
              </div>

              {/* DETALHES EXPANSÍVEIS (Login protegido, Titular, Passaporte, Visto) */}
              <div className="mt-4 pt-3 border-t border-border">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleExpand(p.id)}
                    className="flex-1 text-xs text-muted-foreground hover:text-foreground flex items-center justify-between h-8 px-2"
                  >
                    <span className="flex items-center gap-1.5 font-medium truncate">
                      <Shield className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {hasDetails ? 'Dados de Acesso & Documentos' : 'Adicionar Dados de Acesso'}
                      </span>
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 ml-1" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 ml-1" />
                    )}
                  </Button>

                  {p.login_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                      className="h-8 px-2.5 text-xs text-primary border-primary/30 hover:bg-primary/10 gap-1 shrink-0"
                    >
                      <a
                        href={p.login_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={`Abrir página de login do ${p.name} em outra janela`}
                      >
                        <span>Abrir login</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </Button>
                  )}
                </div>

                {isExpanded && (
                  <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border text-xs space-y-2.5 animate-in fade-in duration-200">
                    {/* Login & Senha Criptografada */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground flex items-center gap-1">
                          <User className="w-3 h-3 text-primary" /> Login & Fidelidade
                        </span>
                        {p.login_url && (
                          <a
                            href={p.login_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline inline-flex items-center gap-1 text-[11px] font-medium"
                          >
                            <span>Ir para o site</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                        <div>
                          Nº Fidelidade:
                          <span className="font-mono text-foreground font-medium block">
                            {p.loyalty_number || '—'}
                          </span>
                        </div>
                        <div>
                          Senha de Acesso:
                          <div className="flex items-center gap-1 mt-0.5">
                            <span className="font-mono text-foreground font-medium">
                              {isPasswordRevealed
                                ? revealedPasswords[p.id]
                                : p.encrypted_password
                                  ? '••••••••'
                                  : '—'}
                            </span>
                            {p.encrypted_password && (
                              <button
                                type="button"
                                onClick={() => toggleRevealPassword(p)}
                                disabled={decryptingId === p.id}
                                className="text-muted-foreground hover:text-foreground p-0.5 ml-1"
                                title={isPasswordRevealed ? 'Ocultar' : 'Exibir senha'}
                              >
                                {isPasswordRevealed ? (
                                  <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      {p.login_url && (
                        <div className="pt-1 text-[11px] text-muted-foreground truncate">
                          URL: <span className="text-foreground font-mono">{p.login_url}</span>
                        </div>
                      )}
                    </div>

                    {/* Titular e Passaporte */}
                    {(p.holder_name || p.identity_doc || p.passport_number) && (
                      <div className="space-y-1 pt-2 border-t border-border/60">
                        <span className="font-semibold text-foreground flex items-center gap-1">
                          <FileText className="w-3 h-3 text-primary" /> Titular & Passaporte
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                          <div>
                            Titular:
                            <span className="text-foreground block truncate">
                              {p.holder_name || '—'}
                            </span>
                          </div>
                          <div>
                            Doc / RG:
                            <span className="text-foreground block font-mono">
                              {p.identity_doc || '—'}
                            </span>
                          </div>
                          <div>
                            Passaporte:
                            <span className="font-mono text-foreground block">
                              {p.passport_number || '—'}
                            </span>
                          </div>
                          <div>
                            Validade Passaporte:
                            <span className="text-foreground block">
                              {p.passport_expiry
                                ? new Date(p.passport_expiry).toLocaleDateString('pt-BR')
                                : '—'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Visto Americano */}
                    {(p.visa_number || p.visa_type) && (
                      <div className="space-y-1 pt-2 border-t border-border/60">
                        <span className="font-semibold text-foreground flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-primary" /> Visto Americano (
                          {p.visa_type || 'B1/B2'})
                        </span>
                        <div className="grid grid-cols-2 gap-2 text-muted-foreground">
                          <div>
                            Nº do Visto:
                            <span className="font-mono text-foreground block">
                              {p.visa_number || '—'}
                            </span>
                          </div>
                          <div>
                            Validade do Visto:
                            <span className="text-foreground block">
                              {p.visa_expiry_date
                                ? new Date(p.visa_expiry_date).toLocaleDateString('pt-BR')
                                : '—'}
                            </span>
                          </div>
                          <div>
                            Emissão:
                            <span className="text-foreground block">
                              {p.visa_issue_date
                                ? new Date(p.visa_issue_date).toLocaleDateString('pt-BR')
                                : '—'}
                            </span>
                          </div>
                          <div>
                            País:
                            <span className="text-foreground block">
                              {p.visa_country || 'Estados Unidos'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {!hasDetails && (
                      <div className="text-muted-foreground py-1">
                        Nenhum dado pessoal ou login salvo. Clique em Editar para cadastrar.
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )
      })}
      {safePrograms.length === 0 && (
        <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
          Nenhum programa cadastrado. Adicione um para começar!
        </div>
      )}
    </div>
  )
}
