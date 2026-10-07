import { Transaction, Program } from '@/services/api'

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
  nomad: 'Nomad',
  outro: 'Outro',
}

/**
 * Exporta uma lista de movimentações para CSV compatível com Microsoft Excel PT-BR.
 * Inclui:
 * - BOM UTF-8 (\uFEFF) para abrir direto sem corromper acentos no Excel
 * - Separador ponto-e-vírgula (;) padrão das planilhas em português
 * - Colunas: data, programa, tipo de lançamento, milhas, crédito/débito, saldo acumulado, custo total do estoque, observações
 */
export function exportTransactionsToCsv(
  transactions: Transaction[],
  programsMap: Map<string, Program> | Record<string, Program>,
  filenamePrefix = 'movimentacoes_milhas',
) {
  const headers = [
    'Data',
    'Programa',
    'Tipo de Lançamento',
    'Milhas',
    'Crédito/Débito',
    'Saldo Acumulado',
    'Custo Total do Estoque (R$)',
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
    const typeLabel = TYPE_LABELS[tx.type] || tx.type || 'Outro'

    // Milhas
    const miles = formatNumberPtBr(tx.quantity || 0)

    // Crédito/Débito
    const creditDebit = tx.is_credit ? 'Crédito' : 'Débito'

    // Saldo acumulado
    const balanceAfter = formatNumberPtBr(tx.balance_after || 0)

    // Custo total do estoque: se o programa tiver custo médio ou unit_cost da movimentação
    const inventoryValue =
      tx.unit_cost && tx.balance_after
        ? (tx.balance_after / 1000) * tx.unit_cost
        : program?.total_inventory_value || 0
    const costFormatted = formatNumberPtBr(inventoryValue)

    // Observações
    const notes = tx.notes || ''

    return [
      escapeCsvCell(formattedDate),
      escapeCsvCell(programName),
      escapeCsvCell(typeLabel),
      escapeCsvCell(miles),
      escapeCsvCell(creditDebit),
      escapeCsvCell(balanceAfter),
      escapeCsvCell(costFormatted),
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
