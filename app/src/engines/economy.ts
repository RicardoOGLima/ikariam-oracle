/**
 * Motor econômico puro do Ikariam Oracle.
 * Sem dependências de DOM, navegador, rede ou banco.
 * Todas as projeções são marcadas com premissas explícitas.
 */

export type ResourceKey = "wood" | "wine" | "marble" | "crystal" | "sulphur";

export interface ResourceVector {
  wood: number;
  wine: number;
  marble: number;
  crystal: number;
  sulphur: number;
}

export const EMPTY_RESOURCES: ResourceVector = {
  wood: 0,
  wine: 0,
  marble: 0,
  crystal: 0,
  sulphur: 0,
};

export interface WineCoverageInput {
  stock: number;
  netPerHour: number;
  reserveMin: number;
}

export interface WineCoverageResult {
  usableStock: number;
  status: "STABLE_OR_GROWING" | "DEPLETING" | "BELOW_RESERVE";
  hoursToReserve: number | null;
  daysToReserve: number | null;
  projected24h: number;
  projected7d: number;
}

export function calculateWineCoverage(input: WineCoverageInput): WineCoverageResult {
  const stock = Math.max(0, input.stock);
  const reserve = Math.max(0, input.reserveMin);
  const net = input.netPerHour;

  const usableStock = Math.max(0, stock - reserve);
  const projected24h = Math.max(0, stock + net * 24);
  const projected7d = Math.max(0, stock + net * 24 * 7);

  if (net >= 0) {
    return {
      usableStock,
      status: "STABLE_OR_GROWING",
      hoursToReserve: null,
      daysToReserve: null,
      projected24h,
      projected7d,
    };
  }

  if (stock <= reserve) {
    return {
      usableStock: 0,
      status: "BELOW_RESERVE",
      hoursToReserve: 0,
      daysToReserve: 0,
      projected24h,
      projected7d,
    };
  }

  const hours = usableStock / Math.abs(net);
  return {
    usableStock,
    status: "DEPLETING",
    hoursToReserve: hours,
    daysToReserve: hours / 24,
    projected24h,
    projected7d,
  };
}

export interface GoldBalanceInput {
  goldBalance: number;
  freeCitizens: number;
  goldPerFreeCitizen: number;
  scientists: number;
  goldCostPerScientist: number;
  militaryUpkeepPerHour: number;
  otherNetPerHour: number;
}

export interface GoldBalanceResult {
  citizenIncomePerHour: number;
  scientistCostPerHour: number;
  netGoldPerHour: number;
  hoursUntilZero: number | null;
  projected24h: number;
  projected7d: number;
}

/**
 * Balanço de ouro/h da conta (não somar saldo por cidade).
 * Valores padrão de cidadão livre (+3/h) e cientista (-6/h) são editáveis pelo jogador.
 */
export function calculateGoldBalance(input: GoldBalanceInput): GoldBalanceResult {
  const citizenIncomePerHour = Math.max(0, input.freeCitizens) * Math.max(0, input.goldPerFreeCitizen);
  const scientistCostPerHour = Math.max(0, input.scientists) * Math.max(0, input.goldCostPerScientist);
  const upkeep = Math.max(0, input.militaryUpkeepPerHour);

  const netGoldPerHour =
    citizenIncomePerHour - scientistCostPerHour - upkeep + input.otherNetPerHour;

  const balance = Math.max(0, input.goldBalance);
  const hoursUntilZero = netGoldPerHour < 0 ? balance / Math.abs(netGoldPerHour) : null;

  return {
    citizenIncomePerHour,
    scientistCostPerHour,
    netGoldPerHour,
    hoursUntilZero,
    projected24h: Math.max(0, balance + netGoldPerHour * 24),
    projected7d: Math.max(0, balance + netGoldPerHour * 24 * 7),
  };
}

export interface CargoLogisticsInput {
  totalUnitsToMove: number;
  shipCapacity: number;
  availableShips: number;
  roundTripMinutes: number;
}

export interface CargoLogisticsResult {
  effectiveCapacityPerShip: number;
  fleetCapacityPerTrip: number;
  tripsNeeded: number | null;
  totalMinutesEstimate: number | null;
}

export function calculateCargoLogistics(input: CargoLogisticsInput): CargoLogisticsResult {
  const volume = Math.max(0, input.totalUnitsToMove);
  const cap = Math.max(0, input.shipCapacity);
  const ships = Math.max(0, Math.floor(input.availableShips));
  const roundTrip = Math.max(0, input.roundTripMinutes);

  const fleetCapacity = cap * ships;
  if (volume === 0) {
    return {
      effectiveCapacityPerShip: cap,
      fleetCapacityPerTrip: fleetCapacity,
      tripsNeeded: 0,
      totalMinutesEstimate: 0,
    };
  }
  if (fleetCapacity <= 0) {
    return {
      effectiveCapacityPerShip: cap,
      fleetCapacityPerTrip: 0,
      tripsNeeded: null,
      totalMinutesEstimate: null,
    };
  }

  const tripsNeeded = Math.ceil(volume / fleetCapacity);
  return {
    effectiveCapacityPerShip: cap,
    fleetCapacityPerTrip: fleetCapacity,
    tripsNeeded,
    totalMinutesEstimate: tripsNeeded * roundTrip,
  };
}

export interface GoalBottleneckInput {
  cost: ResourceVector;
  stock: ResourceVector;
  netPerHour: ResourceVector;
  /** Desconto percentual de redutor por recurso (0..50, ex: Carpintaria 32%) */
  discountPct?: Partial<ResourceVector>;
}

export interface GoalResourceStatus {
  resource: ResourceKey;
  effectiveCost: number;
  missing: number;
  netPerHour: number;
  hoursToReady: number | null; // null = impossível com taxa <= 0
}

export interface GoalBottleneckResult {
  effectiveCost: ResourceVector;
  missing: ResourceVector;
  perResource: GoalResourceStatus[];
  bottleneckResource: ResourceKey | null;
  estimatedWaitHours: number | null;
  status: "READY_NOW" | "WAITING_RESOURCES" | "BLOCKED_NO_INCOME";
}

const RESOURCE_KEYS: ResourceKey[] = ["wood", "wine", "marble", "crystal", "sulphur"];

export function calculateGoalBottleneck(input: GoalBottleneckInput): GoalBottleneckResult {
  const effectiveCost: ResourceVector = { ...EMPTY_RESOURCES };
  const missing: ResourceVector = { ...EMPTY_RESOURCES };
  const perResource: GoalResourceStatus[] = [];

  let anyMissing = false;
  let blocked = false;
  let maxWait = 0;
  let bottleneck: ResourceKey | null = null;

  for (const key of RESOURCE_KEYS) {
    const rawCost = Math.max(0, input.cost[key]);
    const disc = Math.min(90, Math.max(0, input.discountPct?.[key] ?? 0));
    const eff = Math.ceil(rawCost * (1 - disc / 100));
    const current = Math.max(0, input.stock[key]);
    const miss = Math.max(0, eff - current);
    const rate = input.netPerHour[key];

    effectiveCost[key] = eff;
    missing[key] = miss;

    let hours: number | null = 0;
    if (miss > 0) {
      anyMissing = true;
      if (rate > 0) {
        hours = miss / rate;
        if (hours > maxWait) {
          maxWait = hours;
          bottleneck = key;
        }
      } else {
        hours = null;
        blocked = true;
        if (bottleneck === null) bottleneck = key;
      }
    }

    perResource.push({
      resource: key,
      effectiveCost: eff,
      missing: miss,
      netPerHour: rate,
      hoursToReady: hours,
    });
  }

  if (!anyMissing) {
    return {
      effectiveCost,
      missing,
      perResource,
      bottleneckResource: null,
      estimatedWaitHours: 0,
      status: "READY_NOW",
    };
  }

  if (blocked) {
    return {
      effectiveCost,
      missing,
      perResource,
      bottleneckResource: bottleneck,
      estimatedWaitHours: null,
      status: "BLOCKED_NO_INCOME",
    };
  }

  return {
    effectiveCost,
    missing,
    perResource,
    bottleneckResource: bottleneck,
    estimatedWaitHours: maxWait,
    status: "WAITING_RESOURCES",
  };
}

/**
 * Hipótese comunitária de guarnição (H-FIELD-01; V17.4 excluiu suporte da contagem).
 */
export function estimateLandGarrisonLimit(townHallLevel: number, wallLevel: number): number {
  return 250 + 50 * (Math.max(0, townHallLevel) + Math.max(0, wallLevel));
}

export function estimateSeaGarrisonLimit(tradingPortLevel: number, shipyardLevel: number): number {
  return 125 + 25 * Math.max(Math.max(0, tradingPortLevel), Math.max(0, shipyardLevel));
}
