import pb from '@/lib/pocketbase/client'

export interface Program {
  id: string
  name: string
  slug: string
  balance: number
  avg_cost: number
  total_inventory_value: number
  alert_message: string
  updated: string
}

export interface Transaction {
  id: string
  program_id: string
  expand?: {
    program_id?: Program
  }
  date: string
  type: string
  quantity: number
  is_credit: boolean
  balance_after: number
  unit_cost: number
}

export const getPrograms = async (): Promise<Program[]> => {
  return pb.collection('programs').getFullList({ sort: '-balance' })
}

export const getTransactions = async (): Promise<Transaction[]> => {
  return pb.collection('transactions').getFullList({
    sort: '-date',
    expand: 'program_id',
    limit: 15,
  })
}
