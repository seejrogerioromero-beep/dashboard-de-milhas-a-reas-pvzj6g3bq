import pb from '@/lib/pocketbase/client'

export interface Program {
  id: string
  name: string
  slug: string
  type: string
  balance: number
  balance_available?: number
  balance_pending?: number
  avg_cost: number
  total_inventory_value: number
  alert_message: string
  user_id: string
  created: string
  updated: string
  // Novos campos: Credenciais e Login
  login_url?: string
  loyalty_number?: string
  encrypted_password?: string
  // Detalhes Pessoais do Titular
  holder_name?: string
  identity_doc?: string
  passport_number?: string
  passport_expiry?: string
  // Visto Americano
  visa_number?: string
  visa_type?: string
  visa_issue_date?: string
  visa_expiry_date?: string
  visa_country?: string
  // Validade de Milhas para alertas dinâmicos
  miles_expiry_date?: string
  // Metas de Resgate
  target_description?: string
  target_miles?: number
  sort_order?: number
}

export interface Transaction {
  id: string
  user_id: string
  program_id: string
  date: string
  type: string
  quantity: number
  is_credit: boolean
  balance_after: number
  unit_cost: number
  notes: string
  rules?: string
  payment_method?: string
  // Restrições da movimentação
  is_bonus?: boolean
  bonus_quantity?: number
  bonus_description?: string
  miles_expiry_date?: string
  expected_credit_date?: string
  origin_program?: string
  destination_program?: string
  created: string
  updated: string
  expand?: {
    program_id?: Program
  }
}

export const PROGRAM_TYPES = ['banco', 'aéreo', 'cartão de crédito'] as const
export const TRANSACTION_TYPES = [
  'saldo_inicial',
  'voo',
  'clube',
  'cartao',
  'resgate',
  'reembolso',
  'compra_milhas',
  'outro',
] as const

export const PAYMENT_METHODS = [
  { value: 'cartao_credito', label: 'Cartão de crédito' },
  { value: 'debito_conta', label: 'Débito em conta' },
  { value: 'sem_custo', label: 'Sem custo' },
  { value: 'outro', label: 'Outro' },
] as const

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cartao_credito: 'Cartão de crédito',
  debito_conta: 'Débito em conta',
  sem_custo: 'Sem custo',
  outro: 'Outro',
}

export const ORIGIN_PROGRAMS = [
  { value: 'livelo', label: 'Livelo' },
  { value: 'esfera', label: 'Esfera' },
  { value: 'banco', label: 'Banco (C6, Inter, Itaú, etc)' },
  { value: 'cartao', label: 'Cartão de crédito' },
  { value: 'outro', label: 'Outro' },
] as const

export const ORIGIN_PROGRAM_LABELS: Record<string, string> = {
  livelo: 'Livelo',
  esfera: 'Esfera',
  banco: 'Banco',
  cartao: 'Cartão',
  outro: 'Outro',
}

export const DESTINATION_PROGRAMS = [
  { value: 'smiles', label: 'Smiles (Gol)' },
  { value: 'azul', label: 'Azul (TudoAzul)' },
  { value: 'latam', label: 'Latam Pass' },
  { value: 'tap', label: 'TAP Miles&Go' },
  { value: 'aadvantage', label: 'AAdvantage (American)' },
  { value: 'iberia', label: 'Iberia Plus' },
  { value: 'outro', label: 'Outro' },
] as const

export const DESTINATION_PROGRAM_LABELS: Record<string, string> = {
  smiles: 'Smiles',
  azul: 'Azul',
  latam: 'Latam',
  tap: 'TAP',
  aadvantage: 'AAdvantage',
  iberia: 'Iberia',
  outro: 'Outro',
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function getProgramDefaultSortOrder(name: string): number {
  const n = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  if (n.includes('latam')) return 10
  if (n.includes('smiles')) return 20
  if (n.includes('azul')) return 30
  if (n.includes('livelo')) return 40
  if (n.includes('esfera')) return 50
  if (n.includes('aadvantage') || n.includes('american')) return 60
  if (n.includes('tap')) return 70
  if (n.includes('iberia')) return 80
  if (n.includes('british')) return 90
  if (n.includes('qatar')) return 100
  if (n.includes('accor')) return 110
  if (n.includes('inter')) return 120
  return 999
}

export function sortProgramsByOfficialOrder(programs: Program[]): Program[] {
  return [...programs].sort((a, b) => {
    const orderA = a.sort_order ?? getProgramDefaultSortOrder(a.name)
    const orderB = b.sort_order ?? getProgramDefaultSortOrder(b.name)
    if (orderA !== orderB) return orderA - orderB
    return (b.balance || 0) - (a.balance || 0)
  })
}

export const getPrograms = async (): Promise<Program[]> => {
  return pb.collection('programs').getFullList<Program>({ sort: 'sort_order,-balance' })
}

export const getProgramById = async (id: string): Promise<Program> => {
  return pb.collection('programs').getOne<Program>(id)
}

export const getTransactionsByProgram = async (programId: string): Promise<Transaction[]> => {
  return pb.collection('transactions').getFullList<Transaction>({
    filter: `program_id = '${programId}'`,
    sort: '-date',
    expand: 'program_id',
    limit: 500,
  })
}

export const getTransactions = async (): Promise<Transaction[]> => {
  return pb.collection('transactions').getFullList<Transaction>({
    sort: '-date',
    expand: 'program_id',
    limit: 500,
  })
}

export interface ProgramInputData {
  name: string
  type: string
  balance?: number
  avg_cost?: number
  alert_message?: string
  login_url?: string
  loyalty_number?: string
  encrypted_password?: string
  holder_name?: string
  identity_doc?: string
  passport_number?: string
  passport_expiry?: string
  visa_number?: string
  visa_type?: string
  visa_issue_date?: string
  visa_expiry_date?: string
  visa_country?: string
  miles_expiry_date?: string
  target_description?: string
  target_miles?: number
  sort_order?: number
}

export const createProgram = async (data: ProgramInputData) => {
  const balance = data.balance || 0
  const avgCost = data.avg_cost || 0
  const payload: Record<string, unknown> = {
    name: data.name,
    slug: slugify(data.name),
    type: data.type,
    balance,
    avg_cost: avgCost,
    total_inventory_value: (balance / 1000) * avgCost,
    alert_message: data.alert_message || '',
    user_id: pb.authStore.record?.id,
  }

  if (data.login_url !== undefined) payload.login_url = data.login_url
  if (data.loyalty_number !== undefined) payload.loyalty_number = data.loyalty_number
  if (data.encrypted_password !== undefined) payload.encrypted_password = data.encrypted_password
  if (data.holder_name !== undefined) payload.holder_name = data.holder_name
  if (data.identity_doc !== undefined) payload.identity_doc = data.identity_doc
  if (data.passport_number !== undefined) payload.passport_number = data.passport_number
  if (data.passport_expiry) payload.passport_expiry = data.passport_expiry
  if (data.visa_number !== undefined) payload.visa_number = data.visa_number
  if (data.visa_type !== undefined) payload.visa_type = data.visa_type
  if (data.visa_issue_date) payload.visa_issue_date = data.visa_issue_date
  if (data.visa_expiry_date) payload.visa_expiry_date = data.visa_expiry_date
  if (data.visa_country !== undefined) payload.visa_country = data.visa_country
  if (data.miles_expiry_date) payload.miles_expiry_date = data.miles_expiry_date
  if (data.target_description !== undefined) payload.target_description = data.target_description
  if (data.target_miles !== undefined) payload.target_miles = data.target_miles
  payload.sort_order = data.sort_order ?? getProgramDefaultSortOrder(data.name)

  return pb.collection('programs').create(payload)
}

export const updateProgram = async (id: string, data: Partial<ProgramInputData>) => {
  const updateData: Record<string, unknown> = {}
  if (data.name) {
    updateData.name = data.name
    updateData.slug = slugify(data.name)
  }
  if (data.type !== undefined) updateData.type = data.type
  if (data.alert_message !== undefined) updateData.alert_message = data.alert_message
  if (data.login_url !== undefined) updateData.login_url = data.login_url
  if (data.loyalty_number !== undefined) updateData.loyalty_number = data.loyalty_number
  if (data.encrypted_password !== undefined) updateData.encrypted_password = data.encrypted_password
  if (data.holder_name !== undefined) updateData.holder_name = data.holder_name
  if (data.identity_doc !== undefined) updateData.identity_doc = data.identity_doc
  if (data.passport_number !== undefined) updateData.passport_number = data.passport_number
  if (data.passport_expiry !== undefined) updateData.passport_expiry = data.passport_expiry || null
  if (data.visa_number !== undefined) updateData.visa_number = data.visa_number
  if (data.visa_type !== undefined) updateData.visa_type = data.visa_type
  if (data.visa_issue_date !== undefined) updateData.visa_issue_date = data.visa_issue_date || null
  if (data.visa_expiry_date !== undefined)
    updateData.visa_expiry_date = data.visa_expiry_date || null
  if (data.visa_country !== undefined) updateData.visa_country = data.visa_country
  if (data.miles_expiry_date !== undefined)
    updateData.miles_expiry_date = data.miles_expiry_date || null
  if (data.target_description !== undefined) updateData.target_description = data.target_description
  if (data.target_miles !== undefined) updateData.target_miles = data.target_miles
  if (data.sort_order !== undefined) updateData.sort_order = data.sort_order

  return pb.collection('programs').update(id, updateData)
}

export const deleteProgram = async (id: string) => {
  const txs = await pb.collection('transactions').getFullList({
    filter: `program_id = '${id}'`,
  })
  for (const tx of txs) {
    await pb.collection('transactions').delete(tx.id)
  }
  return pb.collection('programs').delete(id)
}

export interface TransactionInputData {
  program_id: string
  date: string
  type: string
  quantity: number
  is_credit: boolean
  unit_cost: number
  notes?: string
  rules?: string
  payment_method?: string
  balance_after: number
  is_bonus?: boolean
  bonus_quantity?: number
  bonus_description?: string
  miles_expiry_date?: string | null
  expected_credit_date?: string | null
  origin_program?: string
  destination_program?: string
}

export const createTransaction = async (data: TransactionInputData) => {
  return pb.collection('transactions').create({
    ...data,
    user_id: pb.authStore.record?.id,
  })
}

export const updateTransaction = async (id: string, data: Partial<TransactionInputData>) => {
  return pb.collection('transactions').update(id, data)
}

export const deleteTransaction = async (id: string) => {
  return pb.collection('transactions').delete(id)
}
