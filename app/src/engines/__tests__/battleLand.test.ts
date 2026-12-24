import { describe, expect, it } from "vitest";
import { getFieldTier, simulateLandBattle, slotUnitCapacity } from "../battleLand";

describe("Battle Land Engine (Experimental)", () => {
  it("calcula capacidade por slot corretamente", () => {
    expect(slotUnitCapacity(30, 1)).toBe(30); // hoplita
    expect(slotUnitCapacity(30, 3)).toBe(10); // gigante a vapor
    expect(slotUnitCapacity(30, 5)).toBe(6);  // morteiro
    expect(getFieldTier(15).frontSlots).toBe(7);
  });

  it("conserva unidades (inicial === restante + perdas) e vence o lado mais forte", () => {
    const res = simulateLandBattle({
      townHallLevel: 12,
      wallLevel: 0,
      maxRounds: 30,
      attacker: {
        label: "Atacante",
        forgePreset: "none",
        units: [
          { unitId: "hoplite", count: 150, attackUpgrade: 1, armorUpgrade: 1 },
          { unitId: "swordsman", count: 60, attackUpgrade: 0, armorUpgrade: 0 },
        ],
      },
      defender: {
        label: "Defensor",
        forgePreset: "none",
        units: [{ unitId: "hoplite", count: 40, attackUpgrade: 0, armorUpgrade: 0 }],
      },
    });

    expect(res.outcome).toBe("ATTACKER_WIN");
    expect(res.roundsPlayed).toBeGreaterThan(0);

    for (const u of res.attacker.units) {
      expect(u.initial).toBe(u.remaining + u.lost);
      expect(u.lost).toBeGreaterThanOrEqual(0);
      expect(u.remaining).toBeGreaterThanOrEqual(0);
    }
    for (const u of res.defender.units) {
      expect(u.initial).toBe(u.remaining + u.lost);
      expect(u.remaining).toBe(0);
    }
  });

  it("retorna INDETERMINATE_ROUND_LIMIT quando atinge o teto de rodadas", () => {
    const res = simulateLandBattle({
      townHallLevel: 10,
      wallLevel: 25,
      maxRounds: 2,
      attacker: {
        label: "Atacante",
        forgePreset: "none",
        units: [{ unitId: "hoplite", count: 300, attackUpgrade: 0, armorUpgrade: 0 }],
      },
      defender: {
        label: "Defensor",
        forgePreset: "none",
        units: [{ unitId: "hoplite", count: 300, attackUpgrade: 0, armorUpgrade: 0 }],
      },
    });

    expect(res.roundsPlayed).toBe(2);
    expect(res.outcome).toBe("INDETERMINATE_ROUND_LIMIT");
    expect(res.wallRemainingHp).toBeGreaterThan(0);
  });

  it("lida com exércitos vazios sem travar", () => {
    const res = simulateLandBattle({
      townHallLevel: 5,
      wallLevel: 0,
      attacker: { label: "A", forgePreset: "none", units: [] },
      defender: { label: "B", forgePreset: "none", units: [] },
    });
    expect(res.outcome).toBe("DRAW_EMPTY");
    expect(res.roundsPlayed).toBe(0);
  });
});
