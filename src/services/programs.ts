import pb from '@/lib/pocketbase/client'

export interface Program {
  id: string
  name: string
  slug: string
  balance: number
  avg_cost: number
  total_inventory_value: number
  alert_message: string
  login_url?: string
  loyalty_number?: string
  sort_order?: number
  encrypted_password?: string
  holder_name?: string
  user_id: string
  created: string
  updated: string
}

export const getPrograms = () =>
  pb.collection('programs').getFullList<Program>({ sort: 'sort_order,-balance' })
