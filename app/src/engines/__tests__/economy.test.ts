import { describe, expect, it } from "vitest";
import {
  calculateCargoLogistics,
  calculateGoalBottleneck,
  calculateGoldBalance,
  calculateWineCoverage,
  estimateLandGarrisonLimit,
  estimateSeaGarrisonLimit,
} from "../economy";
import { DEMO_CITIES, parseResourcePaste, summarizeEmpire } from "../empire";

describe("Economy Engine", () => {
  it("calcula exemplo sintético de 60h e 24h do documento 05 (vinho)", () => {
    const res = calculateWineCoverage({
      stock: 12000,
      netPerHour: -150,
      reserveMin: 3000,
    });
    expect(res.status).toBe("DEPLETING");
    expect(res.usableStock).toBe(9000);
    expect(res.hoursToReserve).toBe(60);
    expect(res.projected24h).toBe(8400);
  });

  it("lida com taxa positiva ou abaixo da reserva sem dividir por zero", () => {
    const stable = calculateWineCoverage({ stock: 500, netPerHour: 0, reserveMin: 200 });
    expect(stable.status).toBe("STABLE_OR_GROWING");
    expect(stable.hoursToReserve).toBeNull();

    const below = calculateWineCoverage({ stock: 200, netPerHour: -50, reserveMin: 500 });
    expect(below.status).toBe("BELOW_RESERVE");
    expect(below.hoursToReserve).toBe(0);
  });

  it("calcula balanço ouro x cientistas x manutenção militar", () => {
    const res = calculateGoldBalance({
      goldBalance: 10000,
      freeCitizens: 200,
      goldPerFreeCitizen: 3,
      scientists: 120,
      goldCostPerScientist: 6,
      militaryUpkeepPerHour: 80,
      otherNetPerHour: 0,
    });
    // 600 - 720 - 80 = -200/h -> zera em 50h
    expect(res.netGoldPerHour).toBe(-200);
    expect(res.hoursUntilZero).toBe(50);
  });

  it("identifica gargalo de objetivo com desconto de redutor", () => {
    const res = calculateGoalBottleneck({
      cost: { wood: 10000, wine: 0, marble: 5000, crystal: 0, sulphur: 0 },
      stock: { wood: 6000, wine: 0, marble: 1000, crystal: 0, sulphur: 0 },
      netPerHour: { wood: 500, wine: 0, marble: 200, crystal: 0, sulphur: 0 },
      discountPct: { wood: 20 }, // 10000 -> 8000 (falta 2000 = 4h) | mármore falta 4000 = 20h
    });
    expect(res.status).toBe("WAITING_RESOURCES");
    expect(res.effectiveCost.wood).toBe(8000);
    expect(res.bottleneckResource).toBe("marble");
    expect(res.estimatedWaitHours).toBe(20);
  });

  it("calcula viagens de navios mercantes", () => {
    const res = calculateCargoLogistics({
      totalUnitsToMove: 12500,
      shipCapacity: 500,
      availableShips: 10,
      roundTripMinutes: 40,
    });
    expect(res.fleetCapacityPerTrip).toBe(5000);
    expect(res.tripsNeeded).toBe(3);
    expect(res.totalMinutesEstimate).toBe(120);
  });

  it("estima limites de guarnição terrestre e naval", () => {
    expect(estimateLandGarrisonLimit(10, 8)).toBe(250 + 50 * 18);
    expect(estimateSeaGarrisonLimit(12, 15)).toBe(125 + 25 * 15);
  });

  it("detecta alerta de corrupção no império DEMO e lê texto colado", () => {
    const summary = summarizeEmpire(DEMO_CITIES);
    expect(summary.cityCount).toBe(2);
    expect(summary.corruptionWarnings).toHaveLength(1);
    expect(summary.corruptionWarnings[0].cityName).toContain("Mármore Sul");

    const parsed = parseResourcePaste("Madeira: 12.450 Vinho: 8.200 Mármore: 4.100 Cristal: 500 Enxofre: 1.200");
    expect(parsed.suggestedStock?.wood).toBe(12450);
    expect(parsed.suggestedStock?.sulphur).toBe(1200);
  });
});
