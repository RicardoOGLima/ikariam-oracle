/**
 * Motor experimental determinístico de combate marítimo do Ikariam Oracle.
 * Tabelas baseadas na wiki Ika-Sim pós-Infinite Horizons (V13/V14+).
 */

import seaRules from "../rules/unitsSea.v17.json";
import { EMPTY_RESOURCES, ResourceKey, ResourceVector } from "./economy";
import { BattleOutcome, RoundSnapshot, SideResult, UnitLossSummary, slotUnitCapacity } from "./battleLand";

export type SeaLine = "front" | "flank" | "ranged" | "first_strike" | "carrier" | "evasion" | "support";

export interface SeaUnitRule {
  id: string;
  namePt: string;
  line: SeaLine;
  hp: number;
  damage: number;
  armor: number;
  accuracy: number;
  ammo: number | null;
  size: number;
  secondaryDamage: number | null;
  secondaryAccuracy: number | null;
  healPerRound?: number;
  moralePerRound?: number;
  cost: ResourceVector;
  upkeep: number;
}

export interface SeaFieldTier {
  minPort: number;
  maxPort: number;
  frontSlots: number;
  frontCap: number;
  flankSlots: number;
  flankCap: number;
  rangedSlots: number;
  rangedCap: number;
  firstStrikeSlots: number;
  firstStrikeCap: number;
  airSlots: number;
  airCap: number;
}

export type SeaForgePresetId = keyof typeof seaRules.forgePresets;

export interface SeaUnitEntry {
  unitId: string;
  count: number;
  attackUpgrade: number;
  armorUpgrade: number;
}

export interface SeaSideConfig {
  label: string;
  units: SeaUnitEntry[];
  forgePreset: SeaForgePresetId;
  initialMorale?: number;
}

export interface SeaBattleInput {
  portLevel: number;
  maxRounds?: number;
  attacker: SeaSideConfig;
  defender: SeaSideConfig;
}

export interface SeaBattleResult {
  rulesetId: string;
  gameVersionObserved: string;
  outcome: BattleOutcome;
  roundsPlayed: number;
  attacker: SideResult;
  defender: SideResult;
  rounds: RoundSnapshot[];
  assumptions: string[];
}

export const SEA_UNITS: SeaUnitRule[] = seaRules.units as SeaUnitRule[];
export const SEA_FIELD_TIERS: SeaFieldTier[] = seaRules.fieldTiers as SeaFieldTier[];
export const SEA_FORGE_PRESETS = seaRules.forgePresets;

const SEA_UNIT_MAP = new Map<string, SeaUnitRule>(SEA_UNITS.map((u) => [u.id, u]));

export function getSeaFieldTier(portLevel: number): SeaFieldTier {
  const lvl = Math.max(0, Math.floor(portLevel));
  return (
    SEA_FIELD_TIERS.find((t) => lvl >= t.minPort && lvl <= t.maxPort) ??
    SEA_FIELD_TIERS[SEA_FIELD_TIERS.length - 1]
  );
}

interface ActiveSeaStack {
  rule: SeaUnitRule;
  initial: number;
  alive: number;
  poolHp: number;
  ammoLeft: number | null;
  attackUpgrade: number;
  armorUpgrade: number;
}

function buildStacks(entries: SeaUnitEntry[]): ActiveSeaStack[] {
  const map = new Map<string, ActiveSeaStack>();
  for (const e of entries) {
    const count = Math.max(0, Math.floor(e.count));
    if (count === 0) continue;
    const rule = SEA_UNIT_MAP.get(e.unitId);
    if (!rule) continue;
    const cur = map.get(rule.id);
    if (cur) {
      cur.initial += count;
      cur.alive += count;
      cur.poolHp += count * rule.hp;
    } else {
      map.set(rule.id, {
        rule,
        initial: count,
        alive: count,
        poolHp: count * rule.hp,
        ammoLeft: rule.ammo,
        attackUpgrade: Math.max(0, Math.floor(e.attackUpgrade)),
        armorUpgrade: Math.max(0, Math.floor(e.armorUpgrade)),
      });
    }
  }
  return Array.from(map.values());
}

function combatAlive(stacks: ActiveSeaStack[]): number {
  return stacks.reduce((sum, s) => (s.rule.line === "support" ? sum : sum + s.alive), 0);
}

function totalAlive(stacks: ActiveSeaStack[]): number {
  return stacks.reduce((sum, s) => sum + s.alive, 0);
}

function getDeployed(stacks: ActiveSeaStack[], tier: SeaFieldTier): Map<string, number> {
  const lineCap: Record<SeaLine, { slots: number; cap: number }> = {
    front: { slots: tier.frontSlots, cap: tier.frontCap },
    flank: { slots: tier.flankSlots, cap: tier.flankCap },
    ranged: { slots: tier.rangedSlots, cap: tier.rangedCap },
    first_strike: { slots: tier.firstStrikeSlots, cap: tier.firstStrikeCap },
    carrier: { slots: tier.airSlots, cap: tier.airCap },
    evasion: { slots: tier.airSlots, cap: tier.airCap },
    support: { slots: 99, cap: 999 },
  };

  const freeByLine: Record<SeaLine, number> = {
    front: lineCap.front.slots,
    flank: lineCap.flank.slots,
    ranged: lineCap.ranged.slots,
    first_strike: lineCap.first_strike.slots,
    carrier: lineCap.carrier.slots,
    evasion: lineCap.evasion.slots,
    support: 99,
  };

  const res = new Map<string, number>();
  for (const s of stacks) {
    if (s.alive <= 0) continue;
    if (s.rule.line === "support") {
      res.set(s.rule.id, s.alive);
      continue;
    }
    const free = freeByLine[s.rule.line];
    if (free <= 0) continue;
    const perSlot = slotUnitCapacity(lineCap[s.rule.line].cap, s.rule.size);
    if (perSlot <= 0) continue;
    const used = Math.min(free, Math.ceil(s.alive / perSlot));
    res.set(s.rule.id, Math.min(s.alive, used * perSlot));
    freeByLine[s.rule.line] -= used;
  }
  return res;
}

function computeDamage(
  attackers: ActiveSeaStack[],
  deployed: Map<string, number>,
  forge: SeaForgePresetId,
  targetArmor: number,
): number {
  const mult = SEA_FORGE_PRESETS[forge].damageMultiplier;
  const bonus = seaRules.workshopBonusPerLevel;
  let total = 0;

  for (const s of attackers) {
    if (s.rule.line === "support") continue;
    const count = deployed.get(s.rule.id) ?? 0;
    if (count <= 0) continue;

    let dmg = s.rule.damage;
    let acc = s.rule.accuracy;
    if (s.ammoLeft !== null && s.ammoLeft <= 0) {
      if (s.rule.secondaryDamage !== null && s.rule.secondaryAccuracy !== null) {
        dmg = s.rule.secondaryDamage;
        acc = s.rule.secondaryAccuracy;
      } else {
        continue;
      }
    }
    const mod = (dmg + s.attackUpgrade * bonus) * mult;
    total += count * Math.max(0, mod * acc - targetArmor);
  }
  return total;
}

function applyDamage(
  attackers: ActiveSeaStack[],
  deployed: Map<string, number>,
  atkForge: SeaForgePresetId,
  defenders: ActiveSeaStack[],
  defForge: SeaForgePresetId,
): number {
  const order: SeaLine[] = ["front", "flank", "ranged", "first_strike", "carrier", "evasion"];
  const targets = [...defenders]
    .filter((s) => s.alive > 0 && s.rule.line !== "support")
    .sort((a, b) => order.indexOf(a.rule.line) - order.indexOf(b.rule.line));
  if (targets.length === 0) return 0;

  const defArmor =
    targets[0].rule.armor +
    targets[0].armorUpgrade * seaRules.workshopBonusPerLevel +
    SEA_FORGE_PRESETS[defForge].armorBonus;

  let dmgLeft = computeDamage(attackers, deployed, atkForge, defArmor);
  let killed = 0;
  for (const t of targets) {
    if (dmgLeft <= 0) break;
    const before = t.alive;
    const dealt = Math.min(t.poolHp, dmgLeft);
    t.poolHp -= dealt;
    dmgLeft -= dealt;
    t.alive = t.poolHp <= 0 ? 0 : Math.ceil(t.poolHp / t.rule.hp);
    killed += Math.max(0, before - t.alive);
  }
  return killed;
}

function summarize(label: string, stacks: ActiveSeaStack[], finalMorale: number): SideResult {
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
    for (const k of keys) replacementCost[k] += lost * s.rule.cost[k];
    return { unitId: s.rule.id, namePt: s.rule.namePt, initial: s.initial, lost, remaining: s.alive };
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

export function simulateSeaBattle(input: SeaBattleInput): SeaBattleResult {
  const tier = getSeaFieldTier(input.portLevel);
  const maxRounds = Math.min(200, Math.max(1, Math.floor(input.maxRounds ?? 50)));
  const atk = buildStacks(input.attacker.units);
  const def = buildStacks(input.defender.units);

  let atkMorale = Math.min(100, Math.max(0, input.attacker.initialMorale ?? 100));
  let defMorale = Math.min(100, Math.max(0, input.defender.initialMorale ?? 100));
  const rounds: RoundSnapshot[] = [];
  let outcome: BattleOutcome = "INDETERMINATE_ROUND_LIMIT";

  if (combatAlive(atk) === 0 && combatAlive(def) === 0) outcome = "DRAW_EMPTY";

  for (let r = 1; r <= maxRounds; r++) {
    if (combatAlive(atk) === 0 || combatAlive(def) === 0) break;
    if (atkMorale <= 0 || defMorale <= 0) break;

    const atkDep = getDeployed(atk, tier);
    const defDep = getDeployed(def, tier);

    const defLost = applyDamage(atk, atkDep, input.attacker.forgePreset, def, input.defender.forgePreset);
    const atkLost = applyDamage(def, defDep, input.defender.forgePreset, atk, input.attacker.forgePreset);

    for (const s of [...atk, ...def]) {
      if (s.ammoLeft !== null && s.ammoLeft > 0) s.ammoLeft -= 1;
    }

    const atkTender = atk.filter((s) => s.rule.id === "tender" && s.alive > 0).reduce((sum, s) => sum + s.alive, 0);
    const defTender = def.filter((s) => s.rule.id === "tender" && s.alive > 0).reduce((sum, s) => sum + s.alive, 0);

    atkMorale = Math.min(100, Math.max(0, atkMorale + atkTender - (atkLost > 0 ? 3 : 1)));
    defMorale = Math.min(100, Math.max(0, defMorale + defTender - (defLost > 0 ? 3 : 1)));

    rounds.push({
      round: r,
      attackerRemainingTotal: totalAlive(atk),
      defenderRemainingTotal: totalAlive(def),
      attackerLostThisRound: atkLost,
      defenderLostThisRound: defLost,
      attackerMorale: Math.round(atkMorale),
      defenderMorale: Math.round(defMorale),
      wallHpRemaining: 0,
      notes: [],
    });

    if (combatAlive(def) === 0 && combatAlive(atk) > 0) {
      outcome = "ATTACKER_WIN";
      break;
    }
    if (combatAlive(atk) === 0 && combatAlive(def) > 0) {
      outcome = "DEFENDER_WIN";
      break;
    }
  }

  return {
    rulesetId: seaRules.rulesetId,
    gameVersionObserved: seaRules.gameVersionObserved,
    outcome,
    roundsPlayed: rounds.length,
    attacker: summarize(input.attacker.label, atk, Math.round(atkMorale)),
    defender: summarize(input.defender.label, def, Math.round(defMorale)),
    rounds,
    assumptions: [
      "Simulador marítimo experimental pós-V13/V14 (oficina +10/nível).",
      "Mecânicas específicas navais (D-Kill, IR-Kill e brecha de casco) ainda não implementadas em detalhe.",
    ],
  };
}
