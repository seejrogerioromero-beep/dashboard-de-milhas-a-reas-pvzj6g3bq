import pb from '@/lib/pocketbase/client'
import { Program } from './programs'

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
  rules?: string
  payment_method?: string
  created: string
  updated: string
  expand?: {
    program_id: Program
  }
}

export const getTransactions = () =>
  pb.collection('transactions').getFullList<Transaction>({
    sort: '-date',
    expand: 'program_id',
    limit: 10,
  })
