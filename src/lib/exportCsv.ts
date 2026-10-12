import {
  Transaction,
  Program,
  ORIGIN_PROGRAM_LABELS,
  DESTINATION_PROGRAM_LABELS,
} from '@/services/api'
import { CostScenario, getEffectiveAvgCost } from '@/hooks/use-cost-scenario'

/**
 * Escapa uma célula individual para formato CSV padrão RFC 4180
 */
function escapeCsvCell(val: string | number | boolean | null | undefined): string {
  if (val === null || val === undefined) return '""'
  const str = String(val).replace(/"/g, '""')
  return `"${str}"`
}

/**
 * Formata número no padrão brasileiro para Excel (com vírgula decimal)
 */
function formatNumberPtBr(num: number): string {
  if (isNaN(num)) return '0'
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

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

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cartao_credito: 'Cartão de crédito',
  debito_conta: 'Débito em conta',
  sem_custo: 'Sem custo',
  outro: 'Outro',
}

/**
 * Exporta uma lista de movimentações para CSV compatível com Microsoft Excel PT-BR.
 * Inclui:
 * - BOM UTF-8 (\uFEFF) para abrir direto sem corromper acentos no Excel
 * - Separador ponto-e-vírgula (;) padrão das planilhas em português
 * - Colunas: data, programa, tipo de lançamento, milhas, crédito/débito, saldo acumulado, custo total do estoque, observações
 */
/**
 * Exporta um backup completo de todos os programas e todas as movimentações
 * em uma estrutura tabular unificada e abrangente, compatível com Microsoft Excel (PT-BR).
 */
export function exportFullBackupToCsv(
  programs: Program[],
  transactions: Transaction[],
  filenamePrefix = 'backup_completo_milhas',
  scenario: CostScenario = 'official',
) {
  const progMap = new Map<string, Program>()
  programs.forEach((p) => progMap.set(p.id, p))

  const lines: string[] = []

  // SEÇÃO 1: PROGRAMAS DE MILHAS
  lines.push(escapeCsvCell('=== PROGRAMAS DE MILHAS E PONTOS ==='))
  const programHeaders = [
    'Nome do Programa',
    'Tipo',
    'Titular',
    'Saldo Atual',
    'Custo Médio / 1k (R$)',
    'Valor Total Estoque (R$)',
    'Nº de Fidelidade',
    'Validade das Milhas',
    'Meta de Resgate (Descrição)',
    'Milhas da Meta',
    'Progresso Meta (%)',
    'Doc Identidade / RG',
    'Passaporte',
    'Validade Passaporte',
    'Visto Americano',
    'Tipo Visto',
    'Validade Visto',
    'Alerta Personalizado',
  ]
  lines.push(programHeaders.map(escapeCsvCell).join(';'))

  programs.forEach((p) => {
    let expiryMilesStr = ''
    try {
      expiryMilesStr = p.miles_expiry_date
        ? new Date(p.miles_expiry_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      expiryMilesStr = p.miles_expiry_date || ''
    }

    let passExpiryStr = ''
    try {
      passExpiryStr = p.passport_expiry
        ? new Date(p.passport_expiry).toLocaleDateString('pt-BR')
        : ''
    } catch {
      passExpiryStr = p.passport_expiry || ''
    }

    let visaExpiryStr = ''
    try {
      visaExpiryStr = p.visa_expiry_date
        ? new Date(p.visa_expiry_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      visaExpiryStr = p.visa_expiry_date || ''
    }

    const targetPct =
      p.target_miles && p.target_miles > 0
        ? ((p.balance / p.target_miles) * 100).toFixed(1).replace('.', ',') + '%'
        : '—'

    lines.push(
      [
        escapeCsvCell(p.name),
        escapeCsvCell(p.type || 'aéreo'),
        escapeCsvCell(p.holder_name || 'Rogério Romero'),
        escapeCsvCell(formatNumberPtBr(p.balance || 0)),
        escapeCsvCell(
          formatNumberPtBr(
            scenario === 'alternative' ? getEffectiveAvgCost(p, 'alternative') : p.avg_cost || 0,
          ),
        ),
        escapeCsvCell(
          formatNumberPtBr(
            scenario === 'alternative'
              ? (p.balance / 1000) * getEffectiveAvgCost(p, 'alternative')
              : p.total_inventory_value || 0,
          ),
        ),
        escapeCsvCell(p.loyalty_number || ''),
        escapeCsvCell(expiryMilesStr),
        escapeCsvCell(p.target_description || ''),
        escapeCsvCell(p.target_miles ? formatNumberPtBr(p.target_miles) : ''),
        escapeCsvCell(targetPct),
        escapeCsvCell(p.identity_doc || ''),
        escapeCsvCell(p.passport_number || ''),
        escapeCsvCell(passExpiryStr),
        escapeCsvCell(p.visa_number || ''),
        escapeCsvCell(p.visa_type || ''),
        escapeCsvCell(visaExpiryStr),
        escapeCsvCell(p.alert_message || ''),
      ].join(';'),
    )
  })

  // Linha em branco separadora
  lines.push('')
  lines.push('')

  // SEÇÃO 2: HISTÓRICO DE MOVIMENTAÇÕES
  lines.push(escapeCsvCell('=== HISTÓRICO DE MOVIMENTAÇÕES ==='))
  const txHeaders = [
    'Data',
    'Programa',
    'Titular',
    'Tipo de Lançamento',
    'Quantidade',
    'Crédito/Débito',
    'Saldo Acumulado',
    'Custo Unitário 1k (R$)',
    'Forma de Pagamento',
    'É Bônus?',
    'Descrição do Bônus',
    'Validade das Milhas',
    'Data Prevista de Crédito',
    'Programa de Origem',
    'Programa de Destino',
    'Regras da Movimentação',
    'Observações',
  ]
  lines.push(txHeaders.map(escapeCsvCell).join(';'))

  // Ordenar transações por data decrescente
  const sortedTxs = [...transactions].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  )

  sortedTxs.forEach((tx) => {
    let formattedDate = ''
    try {
      formattedDate = tx.date ? new Date(tx.date).toLocaleDateString('pt-BR') : ''
    } catch {
      formattedDate = tx.date || ''
    }

    const prog = tx.expand?.program_id || progMap.get(tx.program_id)
    const progName = prog?.name || 'Desconhecido'
    const holder = prog?.holder_name || 'Rogério Romero'
    const typeLabel =
      TYPE_LABELS[tx.type] || (tx.type === 'nomad' ? 'Compra de milhas' : tx.type) || 'Outro'
    const creditDebit = tx.is_credit ? 'Crédito' : 'Débito'
    const paymentLabel = tx.payment_method
      ? PAYMENT_METHOD_LABELS[tx.payment_method] || tx.payment_method
      : ''
    const rules = tx.rules || ''

    let milesExpiryStr = ''
    try {
      milesExpiryStr = tx.miles_expiry_date
        ? new Date(tx.miles_expiry_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      milesExpiryStr = tx.miles_expiry_date || ''
    }

    let expectedCreditStr = ''
    try {
      expectedCreditStr = tx.expected_credit_date
        ? new Date(tx.expected_credit_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      expectedCreditStr = tx.expected_credit_date || ''
    }

    const originLabel = tx.origin_program
      ? ORIGIN_PROGRAM_LABELS[tx.origin_program] || tx.origin_program
      : ''
    const destLabel = tx.destination_program
      ? DESTINATION_PROGRAM_LABELS[tx.destination_program] || tx.destination_program
      : ''

    lines.push(
      [
        escapeCsvCell(formattedDate),
        escapeCsvCell(progName),
        escapeCsvCell(holder),
        escapeCsvCell(typeLabel),
        escapeCsvCell(formatNumberPtBr(tx.quantity || 0)),
        escapeCsvCell(creditDebit),
        escapeCsvCell(formatNumberPtBr(tx.balance_after || 0)),
        escapeCsvCell(tx.unit_cost ? formatNumberPtBr(tx.unit_cost) : '—'),
        escapeCsvCell(paymentLabel),
        escapeCsvCell(tx.is_bonus ? 'Sim' : 'Não'),
        escapeCsvCell(tx.bonus_description || ''),
        escapeCsvCell(milesExpiryStr),
        escapeCsvCell(expectedCreditStr),
        escapeCsvCell(originLabel),
        escapeCsvCell(destLabel),
        escapeCsvCell(rules),
        escapeCsvCell(tx.notes || ''),
      ].join(';'),
    )
  })

  // BOM UTF-8 + linhas com \r\n
  const csvContent = '\uFEFF' + lines.join('\r\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)

  const dateStamp = new Date().toISOString().split('T')[0]
  link.setAttribute('download', `${filenamePrefix}_${dateStamp}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  programsMap: Map<string, Program> | Record<string, Program>,
  filenamePrefix = 'movimentacoes_milhas',
  scenario: CostScenario = 'official',
) {
  const headers = [
    'Data',
    'Programa',
    'Tipo de Lançamento',
    'Milhas',
    'Crédito/Débito',
    'Saldo Acumulado',
    'Custo Total do Estoque (R$)',
    'Forma de Pagamento',
    'É Bônus?',
    'Descrição do Bônus',
    'Validade das Milhas',
    'Data Prevista de Crédito',
    'Programa de Origem',
    'Programa de Destino',
    'Regras da Movimentação',
    'Observações',
  ]

  const rows = (transactions || []).map((tx) => {
    // Data formatada pt-BR
    let formattedDate = ''
    try {
      formattedDate = tx.date ? new Date(tx.date).toLocaleDateString('pt-BR') : ''
    } catch {
      formattedDate = tx.date || ''
    }

    // Nome do programa
    const program =
      tx.expand?.program_id ||
      (programsMap instanceof Map ? programsMap.get(tx.program_id) : programsMap[tx.program_id])
    const programName = program?.name || 'Desconhecido'

    // Tipo
    const typeLabel =
      TYPE_LABELS[tx.type] || (tx.type === 'nomad' ? 'Compra de milhas' : tx.type) || 'Outro'

    // Milhas
    const miles = formatNumberPtBr(tx.quantity || 0)

    // Crédito/Débito
    const creditDebit = tx.is_credit ? 'Crédito' : 'Débito'

    // Saldo acumulado
    const balanceAfter = formatNumberPtBr(tx.balance_after || 0)

    // Custo total do estoque: (saldo pós-movimentação / 1000) * custo unitário do milheiro
    const effCost =
      scenario === 'alternative' && program
        ? getEffectiveAvgCost(program, 'alternative')
        : tx.unit_cost > 0
          ? tx.unit_cost
          : program?.avg_cost || 0
    const inventoryValue =
      effCost > 0 && tx.balance_after
        ? (tx.balance_after / 1000) * effCost
        : scenario === 'alternative' && program
          ? (program.balance / 1000) * effCost
          : program?.total_inventory_value || 0
    const costFormatted = formatNumberPtBr(inventoryValue)

    // Forma de pagamento e Regras
    const paymentLabel = tx.payment_method
      ? PAYMENT_METHOD_LABELS[tx.payment_method] || tx.payment_method
      : ''
    const rules = tx.rules || ''

    // Observações
    const notes = tx.notes || ''

    let milesExpiryStr = ''
    try {
      milesExpiryStr = tx.miles_expiry_date
        ? new Date(tx.miles_expiry_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      milesExpiryStr = tx.miles_expiry_date || ''
    }

    let expectedCreditStr = ''
    try {
      expectedCreditStr = tx.expected_credit_date
        ? new Date(tx.expected_credit_date).toLocaleDateString('pt-BR')
        : ''
    } catch {
      expectedCreditStr = tx.expected_credit_date || ''
    }

    const originLabel = tx.origin_program
      ? ORIGIN_PROGRAM_LABELS[tx.origin_program] || tx.origin_program
      : ''
    const destLabel = tx.destination_program
      ? DESTINATION_PROGRAM_LABELS[tx.destination_program] || tx.destination_program
      : ''

    return [
      escapeCsvCell(formattedDate),
      escapeCsvCell(programName),
      escapeCsvCell(typeLabel),
      escapeCsvCell(miles),
      escapeCsvCell(creditDebit),
      escapeCsvCell(balanceAfter),
      escapeCsvCell(costFormatted),
      escapeCsvCell(paymentLabel),
      escapeCsvCell(tx.is_bonus ? 'Sim' : 'Não'),
      escapeCsvCell(tx.bonus_description || ''),
      escapeCsvCell(milesExpiryStr),
      escapeCsvCell(expectedCreditStr),
      escapeCsvCell(originLabel),
      escapeCsvCell(destLabel),
      escapeCsvCell(rules),
      escapeCsvCell(notes),
    ].join(';')
  })

  // Montar conteúdo com BOM UTF-8
  const csvContent = '\uFEFF' + [headers.map(escapeCsvCell).join(';'), ...rows].join('\r\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.setAttribute('href', url)

  const dateStamp = new Date().toISOString().split('T')[0]
  link.setAttribute('download', `${filenamePrefix}_${dateStamp}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
