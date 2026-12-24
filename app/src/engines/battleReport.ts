/**
 * Diário de Guerra: previsões salvas, parser de relatório colado e comparação Previsto × Real.
 * Implementa as métricas explícitas de docs/06_VALIDACAO_E_APRENDIZADO.md (delta, delta%, WAPE).
 */

import { LAND_UNITS } from "./battleLand";
import { SEA_UNITS } from "./battleSea";

export interface SavedPrediction {
  id: string;
  createdAt: string;
  mode: "LAND" | "SEA";
  title: string;
  rulesetId: string;
  predictedWinner: string;
  attackerPredictedLosses: Record<string, number>;
  defenderPredictedLosses: Record<string, number>;
}

export interface ObservedBattleReport {
  id: string;
  importedAt: string;
  title: string;
  rawText: string;
  observedLosses: Array<{ unitName: string; unitId: string | null; lost: number }>;
}

export interface UnitComparisonRow {
  unitName: string;
  predicted: number;
  observed: number;
  delta: number;         // O - P
  deltaPct: number | null; // null quando P === 0
  absError: number;      // |O - P|
}

export interface BattleComparisonResult {
  rows: UnitComparisonRow[];
  totalPredicted: number;
  totalObserved: number;
  totalDelta: number;
  wapePct: number | null; // 100 * sum(|O - P|) / sum(O), null se sum(O) === 0
}

const ALL_UNITS = [
  ...LAND_UNITS.map((u) => ({ id: u.id, namePt: u.namePt })),
  ...SEA_UNITS.map((u) => ({ id: u.id, namePt: u.namePt })),
];

export function matchUnitId(name: string): string | null {
  const norm = name.trim().toLowerCase();
  const found = ALL_UNITS.find(
    (u) =>
      u.namePt.toLowerCase() === norm ||
      u.id.toLowerCase() === norm ||
      norm.includes(u.namePt.toLowerCase()),
  );
  return found ? found.id : null;
}

/**
 * Parser tolerante de relatório de combate colado pelo jogador (Ctrl+C / Ctrl+V).
 * Procura linhas contendo nome de unidade conhecida e número de perdas (ex: "Hoplita: 135" ou "Hoplita ... (-135)").
 */
export function parseBattleReportText(rawText: string): Array<{ unitName: string; unitId: string | null; lost: number }> {
  const lines = rawText.split(/\r?\n/);
  const map = new Map<string, { unitName: string; unitId: string | null; lost: number }>();

  for (const line of lines) {
    const clean = line.trim();
    if (!clean) continue;

    for (const u of ALL_UNITS) {
      if (clean.toLowerCase().includes(u.namePt.toLowerCase())) {
        // Procura padrão (-135) ou número após o nome da unidade
        const negMatch = clean.match(/\(-\s*(\d[\d.,]*)\s*\)/);
        const numMatch = negMatch ?? clean.match(/(\d[\d.,]*)\s*$/);
        if (numMatch && numMatch[1]) {
          const val = Number.parseInt(numMatch[1].replace(/[.,]/g, ""), 10);
          if (Number.isFinite(val) && val >= 0) {
            const cur = map.get(u.id);
            if (cur) {
              cur.lost += val;
            } else {
              map.set(u.id, { unitName: u.namePt, unitId: u.id, lost: val });
            }
          }
        }
        break;
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Compara perdas previstas (P) com observadas (O).
 * Trata P=0 e O=0 sem dividir por zero (conforme doc 06).
 */
export function compareLosses(
  predicted: Record<string, number>,
  observed: Array<{ unitName: string; unitId: string | null; lost: number }>,
): BattleComparisonResult {
  const obsById = new Map<string, number>();
  for (const o of observed) {
    const key = o.unitId ?? o.unitName;
    obsById.set(key, (obsById.get(key) ?? 0) + Math.max(0, o.lost));
  }

  const allKeys = new Set<string>([...Object.keys(predicted), ...obsById.keys()]);
  const rows: UnitComparisonRow[] = [];

  let totalPredicted = 0;
  let totalObserved = 0;
  let sumAbsError = 0;

  for (const key of allKeys) {
    const p = Math.max(0, predicted[key] ?? 0);
    const o = Math.max(0, obsById.get(key) ?? 0);
    const delta = o - p;
    const absError = Math.abs(delta);
    const deltaPct = p > 0 ? (100 * delta) / p : null;

    const unitMeta = ALL_UNITS.find((u) => u.id === key);
    rows.push({
      unitName: unitMeta?.namePt ?? key,
      predicted: p,
      observed: o,
      delta,
      deltaPct,
      absError,
    });

    totalPredicted += p;
    totalObserved += o;
    sumAbsError += absError;
  }

  return {
    rows,
    totalPredicted,
    totalObserved,
    totalDelta: totalObserved - totalPredicted,
    wapePct: totalObserved > 0 ? (100 * sumAbsError) / totalObserved : null,
  };
}
