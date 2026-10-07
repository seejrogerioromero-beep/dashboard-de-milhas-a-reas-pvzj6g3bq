import React, { createContext, useContext, useState, useEffect, useMemo } from 'react'
import { Program } from '@/services/api'

export type CostScenario = 'official' | 'alternative'

/**
 * Tabela de custos do Cenário Alternativo (R$ por 1.000 milhas):
 * - Azul (Tudo Azul): R$ 15,75
 * - Smiles: R$ 16,00
 * - Latam Pass: R$ 25,00
 * - Ibéria (Iberia Plus), British e Qatar: R$ 55,00
 * - American Airlines (AAdvantage): R$ 85,00
 * - Livelo e Esfera: R$ 30,50
 *
 * Programas não citados (TAP Miles&Go, Interloop, ALL Accor) continuam com o custo oficial.
 */
export const ALTERNATIVE_COST_MAP: Record<string, number> = {
  // Slugs e variações normalizadas
  'tudo-azul': 15.75,
  azul: 15.75,
  smiles: 16.0,
  'latam-pass': 25.0,
  latampass: 25.0,
  latam: 25.0,
  'iberia-plus': 55.0,
  iberia: 55.0,
  british: 55.0,
  'british-airways': 55.0,
  qatar: 55.0,
  'qatar-airways': 55.0,
  aadvantage: 85.0,
  'american-airlines': 85.0,
  livelo: 30.5,
  esfera: 30.5,
}

/**
 * Retorna o custo médio por milheiro efetivo considerando o cenário ativo.
 * Se o cenário for 'alternative' e houver sobreposição definida para o programa,
 * retorna o valor alternativo. Caso contrário, retorna o custo oficial do programa (`program.avg_cost`).
 */
export function getEffectiveAvgCost(program: Program, scenario: CostScenario): number {
  if (scenario === 'official') {
    return program.avg_cost || 0
  }

  // Tentar casamento por slug
  const slugKey = (program.slug || '').toLowerCase().trim()
  if (slugKey && ALTERNATIVE_COST_MAP[slugKey] !== undefined) {
    return ALTERNATIVE_COST_MAP[slugKey]
  }

  // Tentar casamento por nome normalizado
  const name = (program.name || '').toLowerCase()
  if (name.includes('tudo azul') || name.includes('azul')) return 15.75
  if (name.includes('smiles')) return 16.0
  if (name.includes('latam')) return 25.0
  if (name.includes('iberia')) return 55.0
  if (name.includes('british')) return 55.0
  if (name.includes('qatar')) return 55.0
  if (name.includes('aadvantage') || name.includes('american airlines')) return 85.0
  if (name.includes('livelo')) return 30.5
  if (name.includes('esfera')) return 30.5

  // Programas não citados mantêm o custo oficial
  return program.avg_cost || 0
}

/**
 * Retorna o custo total do estoque do programa com base no cenário ativo:
 * (saldo / 1000) * custo efetivo
 */
export function getEffectiveInventoryValue(program: Program, scenario: CostScenario): number {
  const cost = getEffectiveAvgCost(program, scenario)
  const balance = program.balance || 0
  return (balance / 1000) * cost
}

/**
 * Retorna o custo do milheiro para uma movimentação sob o cenário ativo.
 * Para saldo inicial (ou movimentações sem unit_cost próprio), sobrepõe o custo alternativo
 * se o programa tiver correspondência.
 */
export function getEffectiveTransactionUnitCost(
  unitCost: number,
  txType: string,
  program: Program | undefined,
  scenario: CostScenario,
): number {
  if (scenario === 'official') {
    return unitCost > 0 ? unitCost : program?.avg_cost || 0
  }

  if (!program) {
    return unitCost || 0
  }

  // No cenário alternativo, se for saldo_inicial ou se a movimentação utilizou o custo do programa:
  if (txType === 'saldo_inicial' || unitCost <= 0) {
    return getEffectiveAvgCost(program, 'alternative')
  }

  // Se tiver um unit_cost customizado diferente mas o usuário quiser aplicar o custo alternativo do programa:
  return getEffectiveAvgCost(program, 'alternative')
}

interface CostScenarioContextValue {
  scenario: CostScenario
  setScenario: (sc: CostScenario) => void
  toggleScenario: () => void
  isAlternative: boolean
  getProgramAvgCost: (program: Program) => number
  getProgramInventoryValue: (program: Program) => number
  applyScenarioToProgram: (program: Program) => Program
  applyScenarioToPrograms: (programs: Program[]) => Program[]
}

const CostScenarioContext = createContext<CostScenarioContextValue | null>(null)

const STORAGE_KEY = 'milhas_cost_scenario'

export function CostScenarioProvider({ children }: { children: React.ReactNode }) {
  const [scenario, setScenarioState] = useState<CostScenario>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved === 'alternative' || saved === 'official') {
        return saved
      }
    } catch {
      // ignore
    }
    return 'official'
  })

  const setScenario = (newScenario: CostScenario) => {
    setScenarioState(newScenario)
    try {
      localStorage.setItem(STORAGE_KEY, newScenario)
    } catch {
      // ignore
    }
  }

  const toggleScenario = () => {
    setScenario(scenario === 'official' ? 'alternative' : 'official')
  }

  const getProgramAvgCost = useMemo(
    () => (p: Program) => getEffectiveAvgCost(p, scenario),
    [scenario],
  )

  const getProgramInventoryValue = useMemo(
    () => (p: Program) => getEffectiveInventoryValue(p, scenario),
    [scenario],
  )

  const applyScenarioToProgram = useMemo(
    () =>
      (p: Program): Program => {
        if (scenario === 'official') return p
        const effCost = getEffectiveAvgCost(p, 'alternative')
        const effInv = (p.balance / 1000) * effCost
        return {
          ...p,
          avg_cost: effCost,
          total_inventory_value: effInv,
        }
      },
    [scenario],
  )

  const applyScenarioToPrograms = useMemo(
    () =>
      (progs: Program[]): Program[] => {
        if (scenario === 'official') return progs
        return progs.map((p) => {
          const effCost = getEffectiveAvgCost(p, 'alternative')
          const effInv = (p.balance / 1000) * effCost
          return {
            ...p,
            avg_cost: effCost,
            total_inventory_value: effInv,
          }
        })
      },
    [scenario],
  )

  const value = useMemo<CostScenarioContextValue>(
    () => ({
      scenario,
      setScenario,
      toggleScenario,
      isAlternative: scenario === 'alternative',
      getProgramAvgCost,
      getProgramInventoryValue,
      applyScenarioToProgram,
      applyScenarioToPrograms,
    }),
    [
      scenario,
      getProgramAvgCost,
      getProgramInventoryValue,
      applyScenarioToProgram,
      applyScenarioToPrograms,
    ],
  )

  return <CostScenarioContext.Provider value={value}>{children}</CostScenarioContext.Provider>
}

export function useCostScenario() {
  const ctx = useContext(CostScenarioContext)
  if (!ctx) {
    throw new Error('useCostScenario deve ser usado dentro de um CostScenarioProvider')
  }
  return ctx
}
