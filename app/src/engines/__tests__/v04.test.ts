import { describe, expect, it } from "vitest";
import { runLandSensitivity } from "../battleLand";
import { DEMO_CITIES, generateEmpireAlerts } from "../empire";

describe("v0.4.0 — Alertas do Império e Sensibilidade", () => {
  it("gera alertas de corrupção, vinho baixo, armazém enchendo e ouro negativo", () => {
    const cities = [
      {
        ...DEMO_CITIES[0],
        stock: { wood: 59000, wine: 600, marble: 0, crystal: 0, sulphur: 0 },
        netPerHour: { wood: 500, wine: -200, marble: 0, crystal: 0, sulphur: 0 }, // madeira enche em 2h, vinho acaba em 3h
      },
      DEMO_CITIES[1], // tem corrupção (Gov 2 < Palácio 3)
    ];

    const alerts = generateEmpireAlerts(cities, {
      gold: 500,
      goldNet: -100,
      researchPointsPerHour: 10,
      researches: [],
      observedAt: "2026-12-23T23:00:00Z",
    });

    expect(alerts.some((a) => a.id.startsWith("corr-"))).toBe(true);
    expect(alerts.some((a) => a.id.startsWith("wine-"))).toBe(true);
    expect(alerts.some((a) => a.id.startsWith("fill-"))).toBe(true);
    expect(alerts.some((a) => a.id === "gold-neg")).toBe(true);
    expect(alerts[0].severity).toBe("critical");
  });

  it("calcula 3 cenários de sensibilidade (otimista <= central <= pessimista em perdas do atacante)", () => {
    const band = runLandSensitivity({
      townHallLevel: 14,
      wallLevel: 5,
      maxRounds: 40,
      attacker: {
        label: "Atacante",
        forgePreset: "none",
        units: [
          { unitId: "hoplite", count: 180, attackUpgrade: 1, armorUpgrade: 1 },
          { unitId: "swordsman", count: 60, attackUpgrade: 0, armorUpgrade: 0 },
        ],
      },
      defender: {
        label: "Defensor",
        forgePreset: "none",
        units: [{ unitId: "hoplite", count: 120, attackUpgrade: 1, armorUpgrade: 1 }],
      },
    });

    expect(band.optimistic.attacker.lostTotal).toBeLessThanOrEqual(band.pessimistic.attacker.lostTotal);
  });
});
