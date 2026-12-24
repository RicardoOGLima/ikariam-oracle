/**
 * Modelo leve de Império e importação voluntária por texto colado (Ctrl+C / Ctrl+V).
 * Nunca mistura dados DEMO com cidades reais e preserva proveniência.
 */

import { ResourceKey, ResourceVector, calculateWineCoverage } from "./economy";

export type DataQuality = "OBSERVED" | "ESTIMATED" | "UNKNOWN" | "DEMO";

export interface CityBuilding {
  position: number;
  buildingType: string | null;
  title: string | null;
  level: number;
}

export interface AccountSnapshot {
  gold: number | null;
  goldNet: number | null;
  goldIncome?: number | null;
  goldScientists?: number | null;
  goldUpkeep?: number | null;
  researchPointsPerHour: number | null;
  researches: string[];
  observedAt: string;
}

export interface CityRecord {
  id: string;
  name: string;
  luxury: Exclude<ResourceKey, "wood">;
  quality: DataQuality;
  isDemo: boolean;
  observedAt: string; // ISO UTC
  townHallLevel: number;
  wallLevel: number;
  warehouseCapacity: number;
  palaceLevel: number;         // usado na capital
  governorLevel: number;       // usado nas colônias
  isCapital: boolean;
  citizens?: number | null;
  population?: number | null;
  buildings?: CityBuilding[];
  stock: ResourceVector;
  netPerHour: ResourceVector;
}

export interface EmpireSummary {
  cityCount: number;
  totalStock: ResourceVector;
  totalNetPerHour: ResourceVector;
  corruptionWarnings: Array<{ cityName: string; governorLevel: number; palaceLevel: number }>;
}

export function summarizeEmpire(cities: CityRecord[]): EmpireSummary {
  const totalStock: ResourceVector = { wood: 0, wine: 0, marble: 0, crystal: 0, sulphur: 0 };
  const totalNetPerHour: ResourceVector = { wood: 0, wine: 0, marble: 0, crystal: 0, sulphur: 0 };
  const keys: ResourceKey[] = ["wood", "wine", "marble", "crystal", "sulphur"];

  const capital = cities.find((c) => c.isCapital);
  const palaceLevel = capital?.palaceLevel ?? 0;
  const corruptionWarnings: Array<{ cityName: string; governorLevel: number; palaceLevel: number }> = [];

  for (const c of cities) {
    for (const k of keys) {
      totalStock[k] += Math.max(0, c.stock[k]);
      totalNetPerHour[k] += c.netPerHour[k];
    }
    if (!c.isCapital && palaceLevel > 0 && c.governorLevel < palaceLevel) {
      corruptionWarnings.push({
        cityName: c.name,
        governorLevel: c.governorLevel,
        palaceLevel,
      });
    }
  }

  return {
    cityCount: cities.length,
    totalStock,
    totalNetPerHour,
    corruptionWarnings,
  };
}

export interface EmpireAlert {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
}

const RES_NAMES: Record<ResourceKey, string> = {
  wood: "Madeira",
  wine: "Vinho",
  marble: "Mármore",
  crystal: "Cristal",
  sulphur: "Enxofre",
};

/**
 * Gera alertas acionáveis a partir dos dados observados das cidades e da conta.
 */
export function generateEmpireAlerts(
  cities: CityRecord[],
  account: AccountSnapshot | null,
): EmpireAlert[] {
  const alerts: EmpireAlert[] = [];
  const summary = summarizeEmpire(cities);

  for (const w of summary.corruptionWarnings) {
    alerts.push({
      id: `corr-${w.cityName}`,
      severity: "warning",
      title: `Corrupção em ${w.cityName}`,
      detail: `Residência do Governador Nv.${w.governorLevel} abaixo do Palácio Nv.${w.palaceLevel}.`,
    });
  }

  if (account && account.goldNet !== null && account.goldNet < 0 && account.gold !== null) {
    const hrs = account.gold / Math.abs(account.goldNet);
    alerts.push({
      id: "gold-neg",
      severity: hrs <= 12 ? "critical" : "warning",
      title: `Saldo de ouro negativo (${account.goldNet}/h)`,
      detail: `Reserva atual (${account.gold.toLocaleString("pt-BR")}) zera em ~${hrs.toFixed(1)}h.`,
    });
  }

  const keys: ResourceKey[] = ["wood", "wine", "marble", "crystal", "sulphur"];
  for (const c of cities) {
    // Alerta de falta de vinho
    if (c.netPerHour.wine < 0) {
      const wineCov = calculateWineCoverage({
        stock: c.stock.wine,
        netPerHour: c.netPerHour.wine,
        reserveMin: 0,
      });
      if (wineCov.hoursToReserve !== null && wineCov.hoursToReserve <= 24) {
        alerts.push({
          id: `wine-${c.id}`,
          severity: wineCov.hoursToReserve <= 6 ? "critical" : "warning",
          title: `Vinho baixo em ${c.name}`,
          detail: `Acaba em ~${wineCov.hoursToReserve.toFixed(1)}h (${c.netPerHour.wine}/h).`,
        });
      }
    }

    // Alerta de armazém enchendo
    if (c.warehouseCapacity > 0) {
      for (const k of keys) {
        const rate = c.netPerHour[k];
        if (rate <= 0) continue;
        const space = c.warehouseCapacity - c.stock[k];
        if (space <= 0) {
          alerts.push({
            id: `full-${c.id}-${k}`,
            severity: "critical",
            title: `Armazém lotado: ${RES_NAMES[k]} (${c.name})`,
            detail: `Produção de +${rate}/h está sendo desperdiçada.`,
          });
        } else {
          const hrsToFull = space / rate;
          if (hrsToFull <= 12) {
            alerts.push({
              id: `fill-${c.id}-${k}`,
              severity: hrsToFull <= 4 ? "critical" : "warning",
              title: `${RES_NAMES[k]} enche em ${hrsToFull.toFixed(1)}h (${c.name})`,
              detail: `${c.stock[k].toLocaleString("pt-BR")} / ${c.warehouseCapacity.toLocaleString("pt-BR")}.`,
            });
          }
        }
      }
    }
  }

  const order = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity]);
}

export const DEMO_CITIES: CityRecord[] = [
  {
    id: "demo-1",
    name: "Polis (DEMO)",
    luxury: "wine",
    quality: "DEMO",
    isDemo: true,
    observedAt: "2026-12-23T18:00:00Z",
    townHallLevel: 14,
    wallLevel: 10,
    warehouseCapacity: 60000,
    palaceLevel: 3,
    governorLevel: 0,
    isCapital: true,
    stock: { wood: 24500, wine: 12000, marble: 8400, crystal: 2100, sulphur: 4200 },
    netPerHour: { wood: 320, wine: -150, marble: 0, crystal: 0, sulphur: 0 },
  },
  {
    id: "demo-2",
    name: "Mármore Sul (DEMO)",
    luxury: "marble",
    quality: "DEMO",
    isDemo: true,
    observedAt: "2026-12-23T18:00:00Z",
    townHallLevel: 11,
    wallLevel: 6,
    warehouseCapacity: 40000,
    palaceLevel: 0,
    governorLevel: 2, // propositalmente abaixo do Palácio 3 para demonstrar alerta de corrupção
    isCapital: false,
    stock: { wood: 14000, wine: 3800, marble: 19200, crystal: 900, sulphur: 1100 },
    netPerHour: { wood: 240, wine: -90, marble: 210, crystal: 0, sulphur: 0 },
  },
];

export interface GameScreenSnapshot {
  host: string;
  cityId: string | null;
  cityName: string | null;
  gold: number | null;
  goldNet?: number | null;
  goldIncome?: number | null;
  goldScientists?: number | null;
  goldUpkeep?: number | null;
  warehouseCapacity?: number | null;
  resources: {
    wood: number | null;
    wine: number | null;
    marble: number | null;
    crystal: number | null;
    sulphur: number | null;
  };
  netRates?: ResourceVector | null;
  allCities?: Array<{ id: string; name: string; tradegood: string | null; coords: string | null }>;
  citizens: number | null;
  population: number | null;
  buildings: CityBuilding[];
  researches?: string[];
  researchPointsPerHour?: number | null;
}

function mapTradegood(tg: string | null): Exclude<ResourceKey, "wood"> {
  if (tg === "1") return "wine";
  if (tg === "2") return "marble";
  if (tg === "3") return "crystal";
  if (tg === "4") return "sulphur";
  return "wine";
}

/**
 * Atualiza ou adiciona a cidade observada (e registra as demais cidades da conta listadas na tela).
 * Nunca sobrescreve dados conhecidos com null; mantém dados DEMO separados.
 */
export function upsertCityFromSnapshot(
  existing: CityRecord[],
  snap: GameScreenSnapshot,
): CityRecord[] {
  let realOnly = existing.filter((c) => !c.isDemo);
  const now = new Date().toISOString();

  // Garante cadastro leve das outras cidades próprias listadas no seletor
  if (snap.allCities && snap.allCities.length > 0) {
    for (const ac of snap.allCities) {
      const acId = `ik-${snap.host}-city_${ac.id}`;
      const altId = `ik-${snap.host}-${ac.id}`;
      const exists = realOnly.some((c) => c.id === acId || c.id === altId);
      if (!exists) {
        realOnly.push({
          id: acId,
          name: ac.name,
          luxury: mapTradegood(ac.tradegood),
          quality: "UNKNOWN",
          isDemo: false,
          observedAt: now,
          townHallLevel: 1,
          wallLevel: 0,
          warehouseCapacity: 50000,
          palaceLevel: 0,
          governorLevel: 0,
          isCapital: false,
          stock: { wood: 0, wine: 0, marble: 0, crystal: 0, sulphur: 0 },
          netPerHour: { wood: 0, wine: 0, marble: 0, crystal: 0, sulphur: 0 },
        });
      }
    }
  }

  const id = snap.cityId ? `ik-${snap.host}-${snap.cityId}` : `ik-${snap.host}-${snap.cityName ?? "cidade"}`;
  const idx = realOnly.findIndex((c) => c.id === id);

  const findBuildingLevel = (typeName: string, pattern: RegExp, fallback: number): number => {
    const byType = snap.buildings.find((b) => b.buildingType === typeName);
    if (byType) return byType.level;
    const match = snap.buildings.find((b) => b.title && pattern.test(b.title));
    return match ? match.level : fallback;
  };

  const prev = idx >= 0 ? realOnly[idx] : null;
  const palaceLvl = findBuildingLevel("palace", /pal[aá]cio|palace/i, prev?.palaceLevel ?? 0);
  const next: CityRecord = {
    id,
    name: snap.cityName?.trim() || prev?.name || "Cidade",
    luxury: prev?.luxury ?? "wine",
    quality: "OBSERVED",
    isDemo: false,
    observedAt: now,
    townHallLevel: findBuildingLevel("townHall", /c[aâ]mara|town hall/i, prev?.townHallLevel ?? 1),
    wallLevel: findBuildingLevel("wall", /muralha|town wall/i, prev?.wallLevel ?? 0),
    warehouseCapacity: snap.warehouseCapacity ?? prev?.warehouseCapacity ?? 50000,
    palaceLevel: palaceLvl,
    governorLevel: findBuildingLevel("governorResidence", /governador|governor/i, prev?.governorLevel ?? 0),
    isCapital: prev?.isCapital ?? palaceLvl > 0,
    citizens: snap.citizens ?? prev?.citizens ?? null,
    population: snap.population ?? prev?.population ?? null,
    buildings: snap.buildings.length > 0 ? snap.buildings : prev?.buildings,
    stock: {
      wood: snap.resources.wood ?? prev?.stock.wood ?? 0,
      wine: snap.resources.wine ?? prev?.stock.wine ?? 0,
      marble: snap.resources.marble ?? prev?.stock.marble ?? 0,
      crystal: snap.resources.crystal ?? prev?.stock.crystal ?? 0,
      sulphur: snap.resources.sulphur ?? prev?.stock.sulphur ?? 0,
    },
    netPerHour: snap.netRates ?? prev?.netPerHour ?? { wood: 0, wine: 0, marble: 0, crystal: 0, sulphur: 0 },
  };

  if (idx >= 0) {
    const copy = [...realOnly];
    copy[idx] = next;
    return copy;
  }
  return [...realOnly, next];
}

export interface ParsedPastePreview {
  detectedNumbers: number[];
  suggestedStock?: Partial<ResourceVector>;
  warnings: string[];
}

/**
 * Parser simples e seguro de texto copiado pelo jogador (nunca lê DOM diretamente).
 * Aceita padrões pt-BR/EN com pontos/vírgulas de milhar, ex.:
 * "Madeira: 12.450  Vinho: 8.200  Mármore: 4.100  Cristal: 500  Enxofre: 1.200"
 */
export function parseResourcePaste(rawText: string): ParsedPastePreview {
  const warnings: string[] = [];
  const suggestedStock: Partial<ResourceVector> = {};

  const patterns: Array<{ key: ResourceKey; regex: RegExp }> = [
    { key: "wood", regex: /(?:madeira|wood|material)\s*[:=]?\s*([\d.,]+)/i },
    { key: "wine", regex: /(?:vinho|wine)\s*[:=]?\s*([\d.,]+)/i },
    { key: "marble", regex: /(?:m[aá]rmore|marble)\s*[:=]?\s*([\d.,]+)/i },
    { key: "crystal", regex: /(?:cristal|crystal)\s*[:=]?\s*([\d.,]+)/i },
    { key: "sulphur", regex: /(?:enxofre|sulphur|sulfur)\s*[:=]?\s*([\d.,]+)/i },
  ];

  const parseIntLoose = (s: string): number => {
    const digits = s.replace(/[.,\s]/g, "");
    const n = Number.parseInt(digits, 10);
    return Number.isFinite(n) ? n : 0;
  };

  for (const p of patterns) {
    const m = rawText.match(p.regex);
    if (m && m[1]) {
      suggestedStock[p.key] = parseIntLoose(m[1]);
    }
  }

  const allNums = (rawText.match(/\b\d[\d.,]*\b/g) ?? []).map(parseIntLoose);
  if (Object.keys(suggestedStock).length === 0) {
    if (allNums.length >= 5) {
      suggestedStock.wood = allNums[0];
      suggestedStock.wine = allNums[1];
      suggestedStock.marble = allNums[2];
      suggestedStock.crystal = allNums[3];
      suggestedStock.sulphur = allNums[4];
      warnings.push("Nomes dos recursos não identificados; mapeado pela ordem padrão (Madeira, Vinho, Mármore, Cristal, Enxofre). Confira antes de salvar.");
    } else {
      warnings.push("Não foi possível identificar os 5 recursos automaticamente. Informe manualmente ou cole no formato 'Madeira: 1200 Vinho: 500...'.");
    }
  }

  return {
    detectedNumbers: allNums,
    suggestedStock,
    warnings,
  };
}
