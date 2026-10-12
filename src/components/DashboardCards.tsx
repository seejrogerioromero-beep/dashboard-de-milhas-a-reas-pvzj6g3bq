import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Program, Transaction } from '@/services/api'
import { formatCurrency, formatNumber } from '@/lib/format'
import { formatDate } from '@/lib/formatters'
import { decryptSensitiveText } from '@/lib/crypto'
import { useCostScenario } from '@/hooks/use-cost-scenario'
import {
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
  Clock,
  CheckCircle2,
  Hourglass,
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
  transactions?: Transaction[] | null
  onEdit?: (program: Program) => void
  onDelete?: (program: Program) => void
}

export default function DashboardCards({
  programs,
  transactions = [],
  onEdit,
  onDelete,
}: DashboardCardsProps) {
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

  const getProgramTheme = (slug?: string, name?: string) => {
    const s = (slug || name || '').toLowerCase()
    if (s.includes('latam')) {
      return {
        accent: 'from-red-500 to-rose-600',
        badge:
          'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200 dark:border-rose-800',
        iconBg: 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
        borderTop: 'bg-gradient-to-r from-red-600 via-rose-500 to-red-600',
      }
    }
    if (s.includes('smiles')) {
      return {
        accent: 'from-amber-500 to-orange-500',
        badge:
          'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
        borderTop: 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600',
      }
    }
    if (s.includes('azul')) {
      return {
        accent: 'from-sky-500 to-blue-600',
        badge:
          'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200 dark:border-sky-800',
        iconBg: 'bg-sky-100 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400',
        borderTop: 'bg-gradient-to-r from-sky-500 via-blue-600 to-cyan-500',
      }
    }
    if (s.includes('livelo')) {
      return {
        accent: 'from-pink-500 to-rose-500',
        badge:
          'bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300 border-pink-200 dark:border-pink-800',
        iconBg: 'bg-pink-100 text-pink-600 dark:bg-pink-950/60 dark:text-pink-400',
        borderTop: 'bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600',
      }
    }
    if (s.includes('esfera')) {
      return {
        accent: 'from-red-600 to-red-700',
        badge:
          'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-800',
        iconBg: 'bg-red-100 text-red-600 dark:bg-red-950/60 dark:text-red-400',
        borderTop: 'bg-gradient-to-r from-red-600 via-red-500 to-amber-600',
      }
    }
    if (s.includes('tap')) {
      return {
        accent: 'from-emerald-500 to-teal-600',
        badge:
          'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
        iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
        borderTop: 'bg-gradient-to-r from-emerald-500 via-teal-500 to-green-600',
      }
    }
    if (s.includes('aadvantage') || s.includes('american')) {
      return {
        accent: 'from-blue-600 to-indigo-700',
        badge:
          'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-800',
        iconBg: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
        borderTop: 'bg-gradient-to-r from-blue-600 via-indigo-600 to-red-500',
      }
    }
    if (s.includes('iberia')) {
      return {
        accent: 'from-amber-600 to-red-600',
        badge:
          'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
        iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
        borderTop: 'bg-gradient-to-r from-red-600 via-amber-500 to-yellow-500',
      }
    }
    if (s.includes('accor')) {
      return {
        accent: 'from-slate-700 to-amber-600',
        badge: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200 border-slate-300',
        iconBg: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
        borderTop: 'bg-gradient-to-r from-slate-700 via-amber-600 to-slate-800',
      }
    }
    return {
      accent: 'from-blue-500 to-indigo-600',
      badge: 'bg-primary/10 text-primary border-primary/20',
      iconBg: 'bg-primary/10 text-primary',
      borderTop: 'bg-gradient-to-r from-blue-600 via-indigo-500 to-sky-500',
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
        const isExpanded = expandedId === p.id
        const isPasswordRevealed = !!revealedPasswords[p.id]

        const hasDetails =
          p.loyalty_number ||
          p.encrypted_password ||
          p.holder_name ||
          p.identity_doc ||
          p.passport_number ||
          p.visa_number

        const theme = getProgramTheme(p.slug, p.name)

        return (
          <Card
            key={p.id}
            className="group transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 bg-card border-border/80 overflow-hidden relative flex flex-col rounded-xl"
          >
            {/* Barra colorida no topo do card específica da identidade do programa */}
            <div className={`h-1.5 w-full ${theme.borderTop}`} />

            <CardHeader className="flex flex-row items-center justify-between pb-2 bg-gradient-to-b from-slate-50/70 to-transparent dark:from-slate-900/60 dark:to-transparent border-b border-border/60">
              <CardTitle
                onClick={() => navigate(`/programas/${p.id}`)}
                className="text-base font-bold flex items-center gap-2.5 truncate cursor-pointer hover:text-primary transition-colors"
                title="Clique para ver o histórico e detalhes do programa"
              >
                <div className={`p-1.5 rounded-lg ${theme.iconBg} shrink-0 shadow-sm`}>
                  {getTypeIcon(p.type)}
                </div>
                <span className="truncate">{p.name}</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-0 group-hover:opacity-60 transition-opacity" />
              </CardTitle>
              <div className="flex items-center gap-1">
                <Badge
                  variant="outline"
                  className={`text-[11px] uppercase font-semibold border ${theme.badge}`}
                >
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
                {/* SALDO CONSOLIDADO, DISPONÍVEL E PENDENTE */}
                {(() => {
                  const available =
                    p.balance_available !== undefined ? p.balance_available : p.balance
                  const pending = p.balance_pending || 0

                  // Buscar a data prevista da próxima transação pendente se houver
                  const pendingTxs = (transactions || []).filter(
                    (t) =>
                      t.program_id === p.id &&
                      t.is_credit &&
                      t.expected_credit_date &&
                      new Date(t.expected_credit_date) > new Date(),
                  )
                  const nextExpectedDate =
                    pendingTxs.length > 0
                      ? pendingTxs.sort(
                          (a, b) =>
                            new Date(a.expected_credit_date as string).getTime() -
                            new Date(b.expected_credit_date as string).getTime(),
                        )[0].expected_credit_date
                      : null

                  // Buscar a milha a vencer mais próxima
                  let closestExpiryDate: string | null = null
                  const nowTime = Date.now()

                  // Transações com vencimento
                  const progTxs = (transactions || []).filter(
                    (t) =>
                      t.program_id === p.id &&
                      t.is_credit &&
                      t.miles_expiry_date &&
                      new Date(t.miles_expiry_date).getTime() > nowTime,
                  )
                  if (progTxs.length > 0) {
                    progTxs.sort(
                      (a, b) =>
                        new Date(a.miles_expiry_date as string).getTime() -
                        new Date(b.miles_expiry_date as string).getTime(),
                    )
                    closestExpiryDate = progTxs[0].miles_expiry_date || null
                  } else if (
                    p.miles_expiry_date &&
                    new Date(p.miles_expiry_date).getTime() > nowTime
                  ) {
                    closestExpiryDate = p.miles_expiry_date
                  }

                  let expiryBadge = null
                  if (closestExpiryDate) {
                    const days = Math.ceil(
                      (new Date(closestExpiryDate).getTime() - nowTime) / (1000 * 60 * 60 * 24),
                    )
                    if (days <= 30) {
                      expiryBadge = (
                        <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-rose-500 animate-pulse" />
                          {formatDate(closestExpiryDate)} ({days}d)
                        </span>
                      )
                    } else if (days <= 60) {
                      expiryBadge = (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-500" />
                          {formatDate(closestExpiryDate)} ({days}d)
                        </span>
                      )
                    } else {
                      expiryBadge = (
                        <span className="text-foreground font-medium flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-muted-foreground" />
                          {formatDate(closestExpiryDate)} ({days}d)
                        </span>
                      )
                    }
                  }

                  return (
                    <div className="space-y-3">
                      {/* Saldo Total */}
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">
                            Saldo Total
                          </span>
                          <div className="text-2xl sm:text-3xl font-black tracking-tight tabular-nums text-foreground">
                            {formatNumber(p.balance)}
                            <span className="text-xs sm:text-sm font-normal text-muted-foreground ml-1">
                              pts
                            </span>
                          </div>
                        </div>

                        {/* Titular */}
                        {p.holder_name && (
                          <div className="text-right">
                            <span className="text-[10px] text-muted-foreground block">Titular</span>
                            <span className="text-xs font-medium text-foreground truncate max-w-[120px] block">
                              {p.holder_name.split(' ')[0]}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Divisão: Disponível vs Pendente (Item 2 & 8) */}
                      <div className="grid grid-cols-2 gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-border/80">
                        <div className="space-y-0.5">
                          <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Disponível
                          </span>
                          <span className="text-base sm:text-lg font-extrabold text-foreground tabular-nums block">
                            {formatNumber(available)}
                          </span>
                          <span className="text-[10px] text-muted-foreground block">
                            Já creditado
                          </span>
                        </div>

                        <div className="space-y-0.5 border-l border-border/60 pl-2.5">
                          <span className="text-[10px] uppercase font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                            <Hourglass className="w-3 h-3" /> A Receber
                          </span>
                          <span className="text-base sm:text-lg font-extrabold text-foreground tabular-nums block">
                            {formatNumber(pending)}
                          </span>
                          <span className="text-[10px] text-muted-foreground block truncate">
                            {nextExpectedDate
                              ? `Prev: ${formatDate(nextExpectedDate)}`
                              : 'Nenhum pendente'}
                          </span>
                        </div>
                      </div>

                      {/* Linha com Custo Médio Real e Próxima Milha a Vencer (Item 1, 4 & 8) */}
                      <div className="pt-2 border-t border-border grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold mb-0.5">
                            Custo Médio Real
                            {isAlternative && <span className="text-amber-600 ml-1">(alt)</span>}
                          </span>
                          <span
                            className={`font-black text-sm sm:text-base tabular-nums ${
                              isAlternative
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-foreground'
                            }`}
                          >
                            {formatCurrency(getProgramAvgCost(p))}
                            <span className="text-[10px] font-normal text-muted-foreground ml-0.5">
                              /1k
                            </span>
                          </span>
                        </div>

                        <div>
                          <span className="text-muted-foreground block text-[10px] uppercase font-semibold mb-0.5">
                            Próximo Vencimento
                          </span>
                          <div className="text-xs">
                            {expiryBadge || (
                              <span className="text-muted-foreground font-normal">
                                Sem data prevista
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Estoque Total em R$ */}
                      <div className="flex items-center justify-between text-[11px] pt-1 text-muted-foreground">
                        <span>Valor do estoque ({isAlternative ? 'alt' : 'real'}):</span>
                        <span className="font-bold text-foreground tabular-nums">
                          {formatCurrency(getProgramInventoryValue(p))}
                        </span>
                      </div>
                    </div>
                  )
                })()}

                {/* META DE RESGATE & PROGRESSO */}
                {Boolean(p.target_miles && p.target_miles > 0) && (
                  <div className="mt-3 pt-2.5 border-t border-border">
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
              </div>

              {/* DETALHES EXPANSÍVEIS (Login protegido, Titular, Passaporte, Visto) */}
              <div className="mt-3 pt-2.5 border-t border-border">
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleExpand(p.id)}
                    className="w-full text-xs text-muted-foreground hover:text-foreground flex items-center justify-between h-8 px-2"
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
                </div>

                {isExpanded && (
                  <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-900/60 rounded-lg border text-xs space-y-2.5 animate-in fade-in duration-200">
                    {/* Login & Senha Criptografada (SEM link de login direto) */}
                    <div className="space-y-1.5">
                      <span className="font-semibold text-foreground flex items-center gap-1">
                        <User className="w-3 h-3 text-primary" /> Login & Fidelidade
                      </span>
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
                          URL cadastrada: <span className="font-mono">{p.login_url}</span>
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
