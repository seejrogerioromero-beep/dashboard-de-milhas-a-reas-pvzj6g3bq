import { useCostScenario } from '@/hooks/use-cost-scenario'
import { Badge } from '@/components/ui/badge'
import { Sparkles, FileSpreadsheet, Info } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

interface CostScenarioSelectorProps {
  className?: string
  showDescription?: boolean
}

export function CostScenarioSelector({
  className = '',
  showDescription = false,
}: CostScenarioSelectorProps) {
  const { scenario, setScenario, isAlternative } = useCostScenario()

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-center gap-2 bg-card border rounded-lg p-1 shadow-sm">
        <span className="text-xs font-medium text-muted-foreground pl-2 whitespace-nowrap flex items-center gap-1.5">
          <span>Custo:</span>
        </span>

        <div className="grid grid-cols-2 gap-1 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setScenario('official')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs rounded-md font-medium transition-all ${
              !isAlternative
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
            title="Custo médio oficial baseado na planilha do usuário salva no banco"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Oficial (planilha)</span>
          </button>

          <button
            type="button"
            onClick={() => setScenario('alternative')}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1 text-xs rounded-md font-medium transition-all ${
              isAlternative
                ? 'bg-amber-600 text-white shadow-sm dark:bg-amber-500'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
            title="Cenário alternativo de custos (Azul R$ 15,75, Smiles R$ 16, Latam R$ 25, Ibéria/British R$ 55, AA R$ 85, Livelo/Esfera R$ 30,50)"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Cenário Alternativo</span>
          </button>
        </div>

        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="text-muted-foreground hover:text-foreground p-1 rounded-md"
              aria-label="Informações sobre os cenários de custo"
            >
              <Info className="w-3.5 h-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs text-xs space-y-1.5 p-3" side="bottom">
            <p className="font-semibold text-foreground">Cenários de Custo do Milheiro</p>
            <p className="text-muted-foreground">
              <strong>Oficial:</strong> Valores exatos da planilha gravados no banco (ex: Livelo R$
              19,69, Latam R$ 22,58, Tudo Azul R$ 8,97, Smiles R$ 14,81).
            </p>
            <p className="text-muted-foreground">
              <strong>Cenário Alternativo:</strong> Sobreposição de cálculo para simulação: Azul (R$
              15,75), Smiles (R$ 16,00), Latam Pass (R$ 25,00), Ibéria/British/Qatar (R$ 55,00), AA
              (R$ 85,00), Livelo/Esfera (R$ 30,50). Demais mantêm o custo oficial.
            </p>
          </TooltipContent>
        </Tooltip>
      </div>

      {showDescription && isAlternative && (
        <div className="flex items-center gap-1.5 text-[11px] text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 rounded-md animate-in fade-in">
          <Sparkles className="w-3 h-3 shrink-0" />
          <span>
            Simulação ativa: todos os custos médios e totais de estoque refletem os valores do
            Cenário Alternativo.
          </span>
        </div>
      )}
    </div>
  )
}
