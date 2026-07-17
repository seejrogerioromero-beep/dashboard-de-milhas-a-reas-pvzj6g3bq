import pb from '@/lib/pocketbase/client'

export interface Program {
  id: string
  name: string
  slug: string
  type: string
  balance: number
  avg_cost: number
  total_inventory_value: number
  alert_message: string
  user_id: string
  created: string
  updated: string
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
  'nomad',
  'outro',
] as const

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export const getPrograms = async (): Promise<Program[]> => {
  return pb.collection('programs').getFullList({ sort: '-balance' })
}

export const getTransactions = async (): Promise<Transaction[]> => {
  return pb.collection('transactions').getFullList({
    sort: '-date',
    expand: 'program_id',
    limit: 10,
  })
}

export const createProgram = async (data: {
  name: string
  type: string
  balance?: number
  avg_cost?: number
}) => {
  const balance = data.balance || 0
  const avgCost = data.avg_cost || 0
  return pb.collection('programs').create({
    name: data.name,
    slug: slugify(data.name),
    type: data.type,
    balance,
    avg_cost: avgCost,
    total_inventory_value: (balance / 1000) * avgCost,
    alert_message: '',
    user_id: pb.authStore.record?.id,
  })
}

export const updateProgram = async (
  id: string,
  data: Partial<{ name: string; type: string; alert_message: string }>,
) => {
  const updateData: Record<string, unknown> = { ...data }
  if (data.name) updateData.slug = slugify(data.name)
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

export const createTransaction = async (data: {
  program_id: string
  date: string
  type: string
  quantity: number
  is_credit: boolean
  unit_cost: number
  notes?: string
  balance_after: number
}) => {
  return pb.collection('transactions').create({
    ...data,
    user_id: pb.authStore.record?.id,
  })
}

export const updateTransaction = async (
  id: string,
  data: Partial<{
    program_id: string
    date: string
    type: string
    quantity: number
    is_credit: boolean
    unit_cost: number
    notes: string
    balance_after: number
  }>,
) => {
  return pb.collection('transactions').update(id, data)
}

export const deleteTransaction = async (id: string) => {
  return pb.collection('transactions').delete(id)
}
