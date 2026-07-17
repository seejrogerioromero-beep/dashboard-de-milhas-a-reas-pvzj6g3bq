import pb from '@/lib/pocketbase/client'

export interface Program {
  id: string
  name: string
  slug: string
  balance: number
  avg_cost: number
  total_inventory_value: number
  alert_message: string
  user_id: string
  created: string
  updated: string
}

export const getPrograms = () =>
  pb.collection('programs').getFullList<Program>({ sort: '-balance' })
