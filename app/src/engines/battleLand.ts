/**
 * Motor experimental determinístico de combate terrestre do Ikariam Oracle.
 *
 * IMPORTANTE:
 * - Não é o algoritmo oficial do servidor; implementa hipóteses documentadas
 *   em docs/04_BATTLE_ENGINE.md e na wiki do Ika-Sim pós-Infinite Horizons.
 * - Sempre retorna resultado com premissas e limitações explícitas.
 * - Preserva invariante de conservação de unidades: inicial === restante + perdas.
 */

import rulesData from "../rules/unitsLand.v17.json";
import { EMPTY_RESOURCES, ResourceKey, ResourceVector } from "./economy";

export type BattleLine = "front" | "flank" | "ranged" | "artillery" | "air_fighter" | "air_bomber" | "support";

export interface UnitRule {
  id: string;
  namePt: string;
  line: BattleLine;
  hp: number;
  damage: number;
  armor: number;
  accuracy: number;
  ammo: number | null;
  size: number;
  secondaryDamage: number | null;
  secondaryAccuracy: number | null;
  wallDamage?: number;
  healPerRound?: number;
  moralePerRound?: number;
  cost: ResourceVector;
  upkeep: number;
  population: number;
}

export interface FieldTier {
  minTownHall: number;
  maxTownHall: number;
  frontSlots: number;
  frontCap: number;
  flankSlots: number;
  flankCap: number;
  rangedSlots: number;
  rangedCap: number;
  artillerySlots: number;
  artilleryCap: number;
  airSlots: number;
  airCap: number;
}

export type ForgePresetId = keyof typeof rulesData.forgePresets;

export interface ArmyUnitEntry {
  unitId: string;
  count: number;
  attackUpgrade: number; // nível de oficina ataque (0..3)
  armorUpgrade: number;  // nível de oficina defesa (0..3)
}

export interface SideConfig {
  label: string;
  units: ArmyUnitEntry[];
  forgePreset: ForgePresetId;
  initialMorale?: number;
}

export interface LandBattleInput {
  townHallLevel: number;
  wallLevel: number;
  maxRounds?: number;
  attacker: SideConfig;
  defender: SideConfig;
}

export interface UnitLossSummary {
  unitId: string;
  namePt: string;
  initial: number;
  lost: number;
  remaining: number;
}

export interface RoundSnapshot {
  round: number;
  attackerRemainingTotal: number;
  defenderRemainingTotal: number;
  attackerLostThisRound: number;
  defenderLostThisRound: number;
  attackerMorale: number;
  defenderMorale: number;
  wallHpRemaining: number;
  notes: string[];
}

export interface SideResult {
  label: string;
  initialTotal: number;
  remainingTotal: number;
  lostTotal: number;
  finalMorale: number;
  units: UnitLossSummary[];
  replacementCost: ResourceVector;
  upkeepSavedPerHour: number;
}

export type BattleOutcome = "ATTACKER_WIN" | "DEFENDER_WIN" | "INDETERMINATE_ROUND_LIMIT" | "DRAW_EMPTY";

export interface LandBattleResult {
  rulesetId: string;
  gameVersionObserved: string;
  outcome: BattleOutcome;
  roundsPlayed: number;
  wallInitialHp: number;
  wallRemainingHp: number;
  attacker: SideResult;
  defender: SideResult;
  rounds: RoundSnapshot[];
  assumptions: string[];
}

export const LAND_UNITS: UnitRule[] = rulesData.units as UnitRule[];
export const FIELD_TIERS: FieldTier[] = rulesData.fieldTiers as FieldTier[];
export const FORGE_PRESETS = rulesData.forgePresets;

const UNIT_MAP = new Map<string, UnitRule>(LAND_UNITS.map((u) => [u.id, u]));

export function getFieldTier(townHallLevel: number): FieldTier {
  const lvl = Math.max(1, Math.floor(townHallLevel));
  return (
    FIELD_TIERS.find((t) => lvl >= t.minTownHall && lvl <= t.maxTownHall) ??
    FIELD_TIERS[FIELD_TIERS.length - 1]
  );
}

/**
 * Capacidade de um slot homogêneo = floor(capacidade_espacial / tamanho_da_unidade).
 */
export function slotUnitCapacity(spaceCapacity: number, unitSize: number): number {
  if (spaceCapacity <= 0 || unitSize <= 0) return 0;
  return Math.floor(spaceCapacity / unitSize);
}

interface ActiveStack {
  rule: UnitRule;
  initial: number;
  alive: number;
  poolHp: number; // HP total restante do grupo
  ammoLeft: number | null;
  attackUpgrade: number;
  armorUpgrade: number;
}

function buildStacks(entries: ArmyUnitEntry[]): ActiveStack[] {
  const map = new Map<string, ActiveStack>();
  for (const entry of entries) {
    const count = Math.max(0, Math.floor(entry.count));
    if (count === 0) continue;
    const rule = UNIT_MAP.get(entry.unitId);
    if (!rule) continue;
    const existing = map.get(rule.id);
    if (existing) {
      existing.initial += count;
      existing.alive += count;
      existing.poolHp += count * rule.hp;
    } else {
      map.set(rule.id, {
        rule,
        initial: count,
        alive: count,
        poolHp: count * rule.hp,
        ammoLeft: rule.ammo,
        attackUpgrade: Math.max(0, Math.floor(entry.attackUpgrade)),
        armorUpgrade: Math.max(0, Math.floor(entry.armorUpgrade)),
      });
    }
  }
  return Array.from(map.values());
}

function combatAlive(stacks: ActiveStack[]): number {
  return stacks.reduce((sum, s) => (s.rule.line === "support" ? sum : sum + s.alive), 0);
}

function totalAlive(stacks: ActiveStack[]): number {
  return stacks.reduce((sum, s) => sum + s.alive, 0);
}

/**
 * Calcula quantas unidades de cada tipo cabem na linha ativa nesta rodada.
 * Reservas ficam protegidas atrás até haver vaga na linha.
 */
function deployedCountForLine(stacks: ActiveStack[], line: BattleLine, tier: FieldTier): Map<string, number> {
  let slots = 0;
  let cap = 0;
  if (line === "front") {
    slots = tier.frontSlots;
    cap = tier.frontCap;
  } else if (line === "flank") {
    slots = tier.flankSlots;
    cap = tier.flankCap;
  } else if (line === "ranged") {
    slots = tier.rangedSlots;
    cap = tier.rangedCap;
  } else if (line === "artillery") {
    slots = tier.artillerySlots;
    cap = tier.artilleryCap;
  } else if (line === "air_fighter" || line === "air_bomber") {
    slots = tier.airSlots;
    cap = tier.airCap;
  } else {
    // support não ocupa slot de combate
    const res = new Map<string, number>();
    for (const s of stacks) {
      if (s.rule.line === line && s.alive > 0) res.set(s.rule.id, s.alive);
    }
    return res;
  }

  let freeSlots = slots;
  const deployed = new Map<string, number>();
  for (const s of stacks) {
    if (s.rule.line !== line || s.alive <= 0 || freeSlots <= 0) continue;
    const perSlot = slotUnitCapacity(cap, s.rule.size);
    if (perSlot <= 0) continue;
    const neededSlots = Math.ceil(s.alive / perSlot);
    const usedSlots = Math.min(freeSlots, neededSlots);
    const count = Math.min(s.alive, usedSlots * perSlot);
    deployed.set(s.rule.id, count);
    freeSlots -= usedSlots;
  }
  return deployed;
}

function getDeployedCounts(stacks: ActiveStack[], tier: FieldTier): Map<string, number> {
  const merged = new Map<string, number>();
  const lines: BattleLine[] = ["front", "flank", "ranged", "artillery", "air_fighter", "air_bomber", "support"];
  for (const line of lines) {
    const part = deployedCountForLine(stacks, line, tier);
    for (const [id, n] of part) merged.set(id, n);
  }
  return merged;
}

/**
 * Hipótese H-DMG-01 + H-FORGE-01:
 * ataque_modificado = (ataque_base + bonus_melhoria) * multiplicador_forja
 * dano_por_unidade = max(0, ataque_modificado * precisao - armadura_alvo_efetiva)
 */
function computeLineDamageAgainst(
  attackers: ActiveStack[],
  attackerDeployed: Map<string, number>,
  attackerForge: ForgePresetId,
  targetArmorEffective: number,
): number {
  const forgeMult = FORGE_PRESETS[attackerForge].damageMultiplier;
  const workshopBonus = rulesData.workshopBonusPerLevel;
  let total = 0;

  for (const s of attackers) {
    if (s.rule.line === "support") continue;
    const count = attackerDeployed.get(s.rule.id) ?? 0;
    if (count <= 0) continue;

    let baseDmg = s.rule.damage;
    let acc = s.rule.accuracy;
    if (s.ammoLeft !== null && s.ammoLeft <= 0) {
      if (s.rule.secondaryDamage !== null && s.rule.secondaryAccuracy !== null) {
        baseDmg = s.rule.secondaryDamage;
        acc = s.rule.secondaryAccuracy;
      } else {
        continue;
      }
    }

    const atkMod = (baseDmg + s.attackUpgrade * workshopBonus) * forgeMult;
    const perUnit = Math.max(0, atkMod * acc - targetArmorEffective);
    total += count * perUnit;
  }
  return total;
}

function targetPriorityOrder(stacks: ActiveStack[]): ActiveStack[] {
  const order: BattleLine[] = ["front", "flank", "ranged", "artillery", "air_fighter", "air_bomber"];
  return [...stacks]
    .filter((s) => s.alive > 0 && s.rule.line !== "support")
    .sort((a, b) => order.indexOf(a.rule.line) - order.indexOf(b.rule.line));
}

function applyDamageToSide(
  attackers: ActiveStack[],
  attackerDeployed: Map<string, number>,
  attackerForge: ForgePresetId,
  defenders: ActiveStack[],
  defenderForge: ForgePresetId,
): number {
  const forgeArmor = FORGE_PRESETS[defenderForge].armorBonus;
  const workshopBonus = rulesData.workshopBonusPerLevel;
  const targets = targetPriorityOrder(defenders);
  if (targets.length === 0) return 0;

  // Armadura efetiva do alvo prioritário
  const primary = targets[0];
  const primaryArmor = primary.rule.armor + primary.armorUpgrade * workshopBonus + forgeArmor;
  let remainingDamage = computeLineDamageAgainst(attackers, attackerDeployed, attackerForge, primaryArmor);

  let totalKilled = 0;
  for (const target of targets) {
    if (remainingDamage <= 0) break;
    const before = target.alive;
    const dealt = Math.min(target.poolHp, remainingDamage);
    target.poolHp -= dealt;
    remainingDamage -= dealt;
    target.alive = target.poolHp <= 0 ? 0 : Math.ceil(target.poolHp / target.rule.hp);
    totalKilled += Math.max(0, before - target.alive);
  }
  return totalKilled;
}

function consumeAmmo(stacks: ActiveStack[], deployed: Map<string, number>) {
  for (const s of stacks) {
    if ((deployed.get(s.rule.id) ?? 0) > 0 && s.ammoLeft !== null && s.ammoLeft > 0) {
      s.ammoLeft -= 1;
    }
  }
}

function applyHealing(stacks: ActiveStack[]) {
  const doctors = stacks
    .filter((s) => s.rule.id === "doctor" && s.alive > 0)
    .reduce((sum, s) => sum + s.alive * (s.rule.healPerRound ?? 0), 0);
  if (doctors <= 0) return;

  for (const s of stacks) {
    if (s.alive <= 0 || s.rule.line === "support") continue;
    const maxHp = s.alive * s.rule.hp;
    if (s.poolHp < maxHp) {
      const heal = Math.min(doctors, maxHp - s.poolHp);
      s.poolHp += heal;
      break;
    }
  }
}

function moraleDelta(stacks: ActiveStack[], lostThisRound: number): number {
  const cookBonus = stacks
    .filter((s) => s.rule.id === "cook" && s.alive > 0)
    .reduce((sum, s) => sum + s.alive * (s.rule.moralePerRound ?? 0), 0);
  const lossPenalty = lostThisRound > 0 ? Math.min(12, Math.ceil(lostThisRound / 10) + 2) : 1;
  return cookBonus - lossPenalty;
}

function summarizeSide(label: string, stacks: ActiveStack[], finalMorale: number): SideResult {
  const replacementCost: ResourceVector = { ...EMPTY_RESOURCES };
  let initialTotal = 0;
  let remainingTotal = 0;
  let lostTotal = 0;
  let upkeepSaved = 0;

  const units: UnitLossSummary[] = stacks.map((s) => {
    const lost = s.initial - s.alive;
    initialTotal += s.initial;
    remainingTotal += s.alive;
    lostTotal += lost;
    upkeepSaved += lost * s.rule.upkeep;

    const keys: ResourceKey[] = ["wood", "wine", "marble", "crystal", "sulphur"];
    for (const k of keys) {
      replacementCost[k] += lost * s.rule.cost[k];
    }

    return {
      unitId: s.rule.id,
      namePt: s.rule.namePt,
      initial: s.initial,
      lost,
      remaining: s.alive,
    };
  });

  return {
    label,
    initialTotal,
    remainingTotal,
    lostTotal,
    finalMorale,
    units,
    replacementCost,
    upkeepSavedPerHour: upkeepSaved,
  };
}

export function simulateLandBattle(input: LandBattleInput): LandBattleResult {
  const tier = getFieldTier(input.townHallLevel);
  const maxRounds = Math.min(200, Math.max(1, Math.floor(input.maxRounds ?? 50)));

  const atkStacks = buildStacks(input.attacker.units);
  const defStacks = buildStacks(input.defender.units);

  const wallLevel = Math.max(0, Math.floor(input.wallLevel));
  const wallInitialHp = wallLevel > 0 ? 1500 + wallLevel * 930 : 0;
  let wallHp = wallInitialHp;

  let atkMorale = Math.min(100, Math.max(0, input.attacker.initialMorale ?? 100));
  let defMorale = Math.min(100, Math.max(0, input.defender.initialMorale ?? 100));

  const rounds: RoundSnapshot[] = [];
  let outcome: BattleOutcome = "INDETERMINATE_ROUND_LIMIT";

  if (combatAlive(atkStacks) === 0 && combatAlive(defStacks) === 0) {
    outcome = "DRAW_EMPTY";
  }

  for (let r = 1; r <= maxRounds; r++) {
    if (combatAlive(atkStacks) === 0 || combatAlive(defStacks) === 0) break;
    if (atkMorale <= 0 || defMorale <= 0) break;

    const notes: string[] = [];
    const atkDeployed = getDeployedCounts(atkStacks, tier);
    const defDeployed = getDeployedCounts(defStacks, tier);

    let atkLost = 0;
    let defLost = 0;

    if (wallHp > 0) {
      // Atacante foca a muralha antes de atingir tropas defensoras na linha de frente
      const wallDamage = computeLineDamageAgainst(
        atkStacks,
        atkDeployed,
        input.attacker.forgePreset,
        wallLevel * 72,
      );
      const dealt = Math.min(wallHp, wallDamage);
      wallHp -= dealt;
      notes.push(
        wallHp <= 0
          ? "Muralha rompida nesta rodada."
          : `Muralha absorveu ${Math.round(dealt)} de dano.`,
      );
      // Defensor ainda dispara sobre o atacante
      atkLost = applyDamageToSide(
        defStacks,
        defDeployed,
        input.defender.forgePreset,
        atkStacks,
        input.attacker.forgePreset,
      );
    } else {
      // Resolução simultânea (com cópia dos stacks implantados antes das perdas da rodada)
      defLost = applyDamageToSide(
        atkStacks,
        atkDeployed,
        input.attacker.forgePreset,
        defStacks,
        input.defender.forgePreset,
      );
      atkLost = applyDamageToSide(
        defStacks,
        defDeployed,
        input.defender.forgePreset,
        atkStacks,
        input.attacker.forgePreset,
      );
    }

    consumeAmmo(atkStacks, atkDeployed);
    consumeAmmo(defStacks, defDeployed);
    applyHealing(atkStacks);
    applyHealing(defStacks);

    atkMorale = Math.min(100, Math.max(0, atkMorale + moraleDelta(atkStacks, atkLost)));
    defMorale = Math.min(100, Math.max(0, defMorale + moraleDelta(defStacks, defLost)));

    rounds.push({
      round: r,
      attackerRemainingTotal: totalAlive(atkStacks),
      defenderRemainingTotal: totalAlive(defStacks),
      attackerLostThisRound: atkLost,
      defenderLostThisRound: defLost,
      attackerMorale: Math.round(atkMorale),
      defenderMorale: Math.round(defMorale),
      wallHpRemaining: Math.round(wallHp),
      notes,
    });

    if (combatAlive(defStacks) === 0 && combatAlive(atkStacks) > 0) {
      outcome = "ATTACKER_WIN";
      break;
    }
    if (combatAlive(atkStacks) === 0 && combatAlive(defStacks) > 0) {
      outcome = "DEFENDER_WIN";
      break;
    }
    if (atkMorale <= 0 && defMorale > 0) {
      outcome = "DEFENDER_WIN";
      break;
    }
    if (defMorale <= 0 && atkMorale > 0) {
      outcome = "ATTACKER_WIN";
      break;
    }
  }

  return {
    rulesetId: rulesData.rulesetId,
    gameVersionObserved: rulesData.gameVersionObserved,
    outcome,
    roundsPlayed: rounds.length,
    wallInitialHp,
    wallRemainingHp: Math.round(wallHp),
    attacker: summarizeSide(input.attacker.label, atkStacks, Math.round(atkMorale)),
    defender: summarizeSide(input.defender.label, defStacks, Math.round(defMorale)),
    rounds,
    assumptions: [
      "Motor experimental determinístico: usa tabelas pós-V13/V14 da wiki Ika-Sim (não validadas no servidor Athena).",
      "H-DMG-01: precisão aplicada como multiplicador de dano contínuo (a confirmar contra rolagens reais).",
      "Resolução simultânea por rodada com prioridade fixa de linhas (frente -> flanco -> longo alcance -> artilharia -> aéreo).",
      "Muralha e moral usam aproximação linear simplificada; valores reais podem divergir.",
    ],
  };
}

export interface SensitivityBand {
  optimistic: LandBattleResult; // defensor sem oficina (0/0) e sem forja
  central: LandBattleResult;    // configuração exata informada
  pessimistic: LandBattleResult; // defensor com oficina 3/3 e Forja Nv.5
}

/**
 * Roda 3 cenários variando apenas as melhorias desconhecidas do defensor
 * (melhor caso, caso central, pior caso), sem inventar percentuais falsos.
 */
export function runLandSensitivity(input: LandBattleInput): SensitivityBand {
  const withDefUpgrades = (upg: number, forge: ForgePresetId): LandBattleInput => ({
    ...input,
    defender: {
      ...input.defender,
      forgePreset: forge,
      units: input.defender.units.map((u) => ({
        ...u,
        attackUpgrade: upg,
        armorUpgrade: upg,
      })),
    },
  });

  return {
    optimistic: simulateLandBattle(withDefUpgrades(0, "none")),
    central: simulateLandBattle(input),
    pessimistic: simulateLandBattle(withDefUpgrades(3, "lvl5_wiki")),
  };
}
