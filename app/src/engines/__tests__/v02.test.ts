import { describe, expect, it } from "vitest";
import { simulateSeaBattle } from "../battleSea";
import { compareLosses, parseBattleReportText } from "../battleReport";

describe("Sea Battle Engine (Experimental)", () => {
  it("conserva unidades navais e resolve vencedor corretamente", () => {
    const res = simulateSeaBattle({
      portLevel: 15,
      maxRounds: 30,
      attacker: {
        label: "Frota Atacante",
        forgePreset: "none",
        units: [
          { unitId: "steam_ram", count: 25, attackUpgrade: 1, armorUpgrade: 1 },
          { unitId: "mortar_ship", count: 12, attackUpgrade: 0, armorUpgrade: 0 },
        ],
      },
      defender: {
        label: "Frota Defensora",
        forgePreset: "none",
        units: [{ unitId: "fire_ship", count: 15, attackUpgrade: 0, armorUpgrade: 0 }],
      },
    });

    expect(res.outcome).toBe("ATTACKER_WIN");
    for (const u of res.attacker.units) {
      expect(u.initial).toBe(u.remaining + u.lost);
    }
    for (const u of res.defender.units) {
      expect(u.initial).toBe(u.remaining + u.lost);
      expect(u.remaining).toBe(0);
    }
  });
});

describe("Diário de Guerra — Comparação e Parser", () => {
  it("calcula exatamente o exemplo DEMO do documento 06 (WAPE 9.7458%)", () => {
    const predicted = {
      hoplite: 120,
      steam_giant: 15,
      swordsman: 80,
      mortar: 8,
    };
    const observed = [
      { unitName: "Hoplita", unitId: "hoplite", lost: 135 },
      { unitName: "Gigante a Vapor", unitId: "steam_giant", lost: 18 },
      { unitName: "Espadachim", unitId: "swordsman", lost: 75 },
      { unitName: "Morteiro", unitId: "mortar", lost: 8 },
    ];

    const cmp = compareLosses(predicted, observed);
    expect(cmp.totalPredicted).toBe(223);
    expect(cmp.totalObserved).toBe(236);
    expect(cmp.totalDelta).toBe(13);
    expect(cmp.wapePct).toBeCloseTo((23 / 236) * 100, 4);
  });

  it("trata previsão 0 e observado 0 sem dividir por zero", () => {
    const cmp = compareLosses(
      { hoplite: 0, swordsman: 0 },
      [
        { unitName: "Hoplita", unitId: "hoplite", lost: 5 },
        { unitName: "Espadachim", unitId: "swordsman", lost: 0 },
      ],
    );
    const hop = cmp.rows.find((r) => r.unitName === "Hoplita")!;
    expect(hop.deltaPct).toBeNull();
    expect(hop.absError).toBe(5);
  });

  it("faz parsing de relatório colado em texto", () => {
    const parsed = parseBattleReportText(
      "Hoplita: (-135)\nEspadachim (-75)\nMorteiro: 8",
    );
    expect(parsed).toHaveLength(3);
    expect(parsed.find((p) => p.unitId === "hoplite")?.lost).toBe(135);
    expect(parsed.find((p) => p.unitId === "swordsman")?.lost).toBe(75);
    expect(parsed.find((p) => p.unitId === "mortar")?.lost).toBe(8);
  });
});
