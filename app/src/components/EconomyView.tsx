import { useState } from "react";
import { motion } from "motion/react";
import { Coins, Wine, Target, Ship, Shield, Download } from "lucide-react";
import { AccountSnapshot, CityRecord } from "../engines/empire";
import {
  EMPTY_RESOURCES,
  ResourceKey,
  ResourceVector,
  calculateCargoLogistics,
  calculateGoalBottleneck,
  calculateGoldBalance,
  calculateWineCoverage,
  estimateLandGarrisonLimit,
  estimateSeaGarrisonLimit,
} from "../engines/economy";

const RESOURCE_LABELS: Record<ResourceKey, string> = {
  wood: "Madeira",
  wine: "Vinho",
  marble: "Mármore",
  crystal: "Cristal",
  sulphur: "Enxofre",
};

export function EconomyView() {
  // 1. Vinho
  const [wineStock, setWineStock] = useState(12000);
  const [wineNet, setWineNet] = useState(-150);
  const [wineReserve, setWineReserve] = useState(3000);
  const wine = calculateWineCoverage({
    stock: wineStock,
    netPerHour: wineNet,
    reserveMin: wineReserve,
  });

  // 2. Ouro x Cientistas
  const [goldBal, setGoldBal] = useState(50000);
  const [freeCit, setFreeCit] = useState(600);
  const [scientists, setScientists] = useState(150);
  const [upkeep, setUpkeep] = useState(350);
  const gold = calculateGoldBalance({
    goldBalance: goldBal,
    freeCitizens: freeCit,
    goldPerFreeCitizen: 3,
    scientists,
    goldCostPerScientist: 6,
    militaryUpkeepPerHour: upkeep,
    otherNetPerHour: 0,
  });

  // 3. Planejador de objetivo / gargalo
  const [goalCost, setGoalCost] = useState<ResourceVector>({
    wood: 18000,
    wine: 0,
    marble: 12000,
    crystal: 4000,
    sulphur: 0,
  });
  const [goalStock, setGoalStock] = useState<ResourceVector>({
    wood: 9000,
    wine: 0,
    marble: 3000,
    crystal: 4000,
    sulphur: 0,
  });
  const [goalNet, setGoalNet] = useState<ResourceVector>({
    wood: 450,
    wine: 0,
    marble: 220,
    crystal: 120,
    sulphur: 0,
  });
  const [woodDiscount, setWoodDiscount] = useState(14);
  const goal = calculateGoalBottleneck({
    cost: goalCost,
    stock: goalStock,
    netPerHour: goalNet,
    discountPct: { wood: woodDiscount },
  });

  // 4. Logística + Guarnição
  const [cargoVol, setCargoVol] = useState(15000);
  const [shipCap, setShipCap] = useState(500);
  const [ships, setShips] = useState(12);
  const [roundTripMin, setRoundTripMin] = useState(40);
  const cargo = calculateCargoLogistics({
    totalUnitsToMove: cargoVol,
    shipCapacity: shipCap,
    availableShips: ships,
    roundTripMinutes: roundTripMin,
  });

  const [th, setTh] = useState(14);
  const [wall, setWall] = useState(8);
  const [port, setPort] = useState(12);
  const [shipyard, setShipyard] = useState(10);
  const [pulledMsg, setPulledMsg] = useState<string | null>(null);

  function pullFromEmpire() {
    try {
      const citiesRaw = localStorage.getItem("oracle_real_cities_v1");
      const accRaw = localStorage.getItem("oracle_account_v1");
      const cities: CityRecord[] = citiesRaw ? JSON.parse(citiesRaw) : [];
      const acc: AccountSnapshot | null = accRaw ? JSON.parse(accRaw) : null;

      if (acc) {
        if (acc.gold !== null) setGoldBal(acc.gold);
        if (acc.goldScientists != null) setScientists(Math.round(Math.abs(acc.goldScientists) / 6));
        if (acc.goldUpkeep != null) setUpkeep(Math.abs(acc.goldUpkeep));
      }
      if (cities.length > 0) {
        const totalFree = cities.reduce((s, c) => s + (c.citizens ?? 0), 0);
        if (totalFree > 0) setFreeCit(totalFree);
        const first = cities[0];
        setWineStock(first.stock.wine);
        setWineNet(first.netPerHour.wine);
        setGoalStock(first.stock);
        setGoalNet(first.netPerHour);
        setTh(first.townHallLevel);
        setWall(first.wallLevel);
        setPulledMsg(`Dados carregados de ${cities.length} cidade(s)!`);
        setTimeout(() => setPulledMsg(null), 3000);
      }
    } catch {
      // ignora
    }
  }

  const updateVec = (
    setter: React.Dispatch<React.SetStateAction<ResourceVector>>,
    key: ResourceKey,
    val: number,
  ) => {
    setter((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex-1 h-full overflow-y-auto px-6 py-5 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <Coins className="w-5 h-5 text-amber-400" />
            <h1 className="font-[var(--font-display)] text-xl font-bold text-amber-100 tracking-wide">
              Inteligência Econômica
            </h1>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/25">
              ESTIMADO
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Calculadoras e projeções com premissas explícitas — puxe os números reais do Império em 1 clique para simular cenários.
          </p>
        </div>

        <button
          type="button"
          onClick={pullFromEmpire}
          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs text-amber-200 flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          {pulledMsg || "Puxar dados do Império"}
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Card 1: Cobertura de Vinho */}
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Wine className="w-4 h-4 text-rose-400" />
              Cobertura de Vinho (Taverna)
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-300">
              24h / 7d
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Estoque</span>
              <input
                type="number"
                min={0}
                value={wineStock}
                onChange={(e) => setWineStock(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Saldo / h</span>
              <input
                type="number"
                value={wineNet}
                onChange={(e) => setWineNet(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Reserva mín.</span>
              <input
                type="number"
                min={0}
                value={wineReserve}
                onChange={(e) => setWineReserve(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#070B16] border border-white/5 p-3 text-xs">
            <div>
              <div className="text-[10px] text-slate-400">Até a reserva</div>
              <div className="font-semibold text-amber-300 tabular-nums mt-0.5">
                {wine.hoursToReserve === null
                  ? "Estável"
                  : `${wine.hoursToReserve.toFixed(1)}h (${wine.daysToReserve!.toFixed(1)}d)`}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Em 24h</div>
              <div className="font-semibold text-slate-200 tabular-nums mt-0.5">
                {Math.round(wine.projected24h).toLocaleString("pt-BR")}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Em 7 dias</div>
              <div className="font-semibold text-slate-200 tabular-nums mt-0.5">
                {Math.round(wine.projected7d).toLocaleString("pt-BR")}
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Ouro x Cientistas */}
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Coins className="w-4 h-4 text-amber-400" />
              Ouro × Cientistas × Manutenção
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
              CONTA GLOBAL
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Ouro atual</span>
              <input
                type="number"
                min={0}
                value={goldBal}
                onChange={(e) => setGoldBal(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Cidadãos livres</span>
              <input
                type="number"
                min={0}
                value={freeCit}
                onChange={(e) => setFreeCit(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Cientistas</span>
              <input
                type="number"
                min={0}
                value={scientists}
                onChange={(e) => setScientists(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Tropa/h</span>
              <input
                type="number"
                min={0}
                value={upkeep}
                onChange={(e) => setUpkeep(Number(e.target.value) || 0)}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-lg bg-[#070B16] border border-white/5 p-3 text-xs">
            <div>
              <div className="text-[10px] text-slate-400">Saldo líquido / h</div>
              <div
                className={`font-semibold tabular-nums mt-0.5 ${gold.netGoldPerHour >= 0 ? "text-emerald-300" : "text-rose-300"
                  }`}
              >
                {gold.netGoldPerHour >= 0 ? "+" : ""}
                {gold.netGoldPerHour.toLocaleString("pt-BR")}/h
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Horizonte</div>
              <div className="font-semibold text-amber-300 tabular-nums mt-0.5">
                {gold.hoursUntilZero === null
                  ? "Positivo"
                  : `${gold.hoursUntilZero.toFixed(1)}h`}
              </div>
            </div>
            <div>
              <div className="text-[10px] text-slate-400">Em 24h</div>
              <div className="font-semibold text-slate-200 tabular-nums mt-0.5">
                {Math.round(gold.projected24h).toLocaleString("pt-BR")}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 3: Planejador de objetivo / gargalo */}
      <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Target className="w-4 h-4 text-amber-400" />
            Planejador de Objetivo (Qual recurso é o gargalo?)
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span>Desconto Carpintaria (%):</span>
            <input
              type="number"
              min={0}
              max={50}
              value={woodDiscount}
              onChange={(e) => setWoodDiscount(Number(e.target.value) || 0)}
              className="w-16 rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-center"
            />
          </label>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="text-[11px] text-slate-400 border-b border-white/5">
              <tr>
                <th className="py-1.5 pr-3">Recurso</th>
                <th className="py-1.5 px-2">Custo base</th>
                <th className="py-1.5 px-2">Estoque</th>
                <th className="py-1.5 px-2">Prod./h</th>
                <th className="py-1.5 px-2 text-right">Falta</th>
                <th className="py-1.5 pl-2 text-right">Tempo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {(Object.keys(EMPTY_RESOURCES) as ResourceKey[]).map((key) => {
                const st = goal.perResource.find((r) => r.resource === key)!;
                const isBottleneck = goal.bottleneckResource === key;
                return (
                  <tr key={key} className={isBottleneck ? "bg-amber-500/8" : ""}>
                    <td className="py-1.5 pr-3 font-medium text-slate-200">
                      {RESOURCE_LABELS[key]}
                      {isBottleneck && (
                        <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          Gargalo
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        value={goalCost[key]}
                        onChange={(e) => updateVec(setGoalCost, key, Number(e.target.value) || 0)}
                        className="w-24 rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        min={0}
                        value={goalStock[key]}
                        onChange={(e) => updateVec(setGoalStock, key, Number(e.target.value) || 0)}
                        className="w-24 rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-2">
                      <input
                        type="number"
                        value={goalNet[key]}
                        onChange={(e) => updateVec(setGoalNet, key, Number(e.target.value) || 0)}
                        className="w-20 rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
                      />
                    </td>
                    <td className="py-1.5 px-2 text-right font-mono text-slate-200">
                      {st.missing.toLocaleString("pt-BR")}
                    </td>
                    <td className="py-1.5 pl-2 text-right font-mono text-amber-300">
                      {st.missing === 0
                        ? "Pronto"
                        : st.hoursToReady === null
                          ? "Sem renda"
                          : `${st.hoursToReady.toFixed(1)}h`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg bg-[#070B16] border border-white/5 px-3.5 py-2.5 flex items-center justify-between text-xs">
          <span className="text-slate-400">Tempo estimado até ter todos os recursos:</span>
          <span className="font-semibold text-amber-300">
            {goal.status === "READY_NOW"
              ? "Pronto para iniciar agora!"
              : goal.status === "BLOCKED_NO_INCOME"
                ? `Bloqueado (${RESOURCE_LABELS[goal.bottleneckResource!]} sem produção positiva)`
                : `${goal.estimatedWaitHours!.toFixed(1)} h (${(goal.estimatedWaitHours! / 24).toFixed(1)} dias)`}
          </span>
        </div>
      </div>

      {/* Card 4: Logística e Guarnições */}
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Ship className="w-4 h-4 text-sky-400" />
            Logística de Navios Mercantes
          </div>
          <div className="grid grid-cols-4 gap-2">
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Volume</span>
              <input
                type="number"
                min={0}
                value={cargoVol}
                onChange={(e) => setCargoVol(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Cap./navio</span>
              <input
                type="number"
                min={1}
                value={shipCap}
                onChange={(e) => setShipCap(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Navios</span>
              <input
                type="number"
                min={0}
                value={ships}
                onChange={(e) => setShips(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Ida+volta (m)</span>
              <input
                type="number"
                min={0}
                value={roundTripMin}
                onChange={(e) => setRoundTripMin(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
          </div>
          <div className="rounded-lg bg-[#070B16] border border-white/5 p-2.5 flex justify-between text-xs">
            <span className="text-slate-400">
              Capacidade/viagem: <strong className="text-slate-200">{cargo.fleetCapacityPerTrip.toLocaleString("pt-BR")}</strong>
            </span>
            <span className="text-amber-300 font-semibold">
              {cargo.tripsNeeded === null
                ? "Sem frota"
                : `${cargo.tripsNeeded} viagem(ns) · ${cargo.totalMinutesEstimate} min`}
            </span>
          </div>
        </div>

        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
              <Shield className="w-4 h-4 text-amber-400" />
              Limites de Guarnição
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
              HIPÓTESE
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Câmara</span>
              <input
                type="number"
                min={1}
                value={th}
                onChange={(e) => setTh(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Muralha</span>
              <input
                type="number"
                min={0}
                value={wall}
                onChange={(e) => setWall(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Porto</span>
              <input
                type="number"
                min={0}
                value={port}
                onChange={(e) => setPort(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
            <label className="block">
              <span className="block text-[10px] text-slate-400 mb-1">Estaleiro</span>
              <input
                type="number"
                min={0}
                value={shipyard}
                onChange={(e) => setShipyard(Number(e.target.value) || 0)}
                className="w-full rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs"
              />
            </label>
          </div>
          <div className="rounded-lg bg-[#070B16] border border-white/5 p-2.5 flex justify-between text-xs">
            <span className="text-slate-300">
              Terrestre: <strong className="text-amber-300">{estimateLandGarrisonLimit(th, wall)}</strong>
            </span>
            <span className="text-slate-300">
              Naval: <strong className="text-sky-300">{estimateSeaGarrisonLimit(port, shipyard)}</strong>
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
