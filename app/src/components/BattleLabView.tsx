import { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Swords,
  Shield,
  Flame,
  AlertTriangle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Coins,
  Anchor,
  BookmarkPlus,
  Check,
  Sparkles,
} from "lucide-react";
import {
  ArmyUnitEntry,
  FORGE_PRESETS,
  ForgePresetId,
  LAND_UNITS,
  LandBattleResult,
  getFieldTier,
  runLandSensitivity,
  simulateLandBattle,
} from "../engines/battleLand";
import {
  SEA_FORGE_PRESETS,
  SEA_UNITS,
  SeaForgePresetId,
  getSeaFieldTier,
  simulateSeaBattle,
} from "../engines/battleSea";
import { SavedPrediction } from "../engines/battleReport";

type UnitDraftMap = Record<string, { count: number; atk: number; def: number }>;

const DEFAULT_ATK: UnitDraftMap = {
  hoplite: { count: 180, atk: 1, def: 1 },
  swordsman: { count: 80, atk: 1, def: 0 },
  sulphur_carabineer: { count: 40, atk: 1, def: 0 },
  mortar: { count: 12, atk: 0, def: 0 },
  doctor: { count: 5, atk: 0, def: 0 },
  cook: { count: 5, atk: 0, def: 0 },
};

const DEFAULT_DEF: UnitDraftMap = {
  hoplite: { count: 150, atk: 1, def: 1 },
  swordsman: { count: 60, atk: 0, def: 0 },
  archer: { count: 50, atk: 0, def: 0 },
  catapult: { count: 10, atk: 0, def: 0 },
  cook: { count: 4, atk: 0, def: 0 },
};

const DEFAULT_SEA_ATK: UnitDraftMap = {
  steam_ram: { count: 25, atk: 1, def: 1 },
  mortar_ship: { count: 12, atk: 0, def: 0 },
  diving_boat: { count: 10, atk: 0, def: 0 },
  tender: { count: 3, atk: 0, def: 0 },
};

const DEFAULT_SEA_DEF: UnitDraftMap = {
  fire_ship: { count: 20, atk: 0, def: 0 },
  ram_ship: { count: 15, atk: 0, def: 0 },
  catapult_ship: { count: 8, atk: 0, def: 0 },
};

function toEntries(map: UnitDraftMap): ArmyUnitEntry[] {
  return Object.entries(map)
    .filter(([, v]) => v.count > 0)
    .map(([unitId, v]) => ({
      unitId,
      count: v.count,
      attackUpgrade: v.atk,
      armorUpgrade: v.def,
    }));
}

const OUTCOME_LABEL: Record<LandBattleResult["outcome"], { text: string; cls: string }> = {
  ATTACKER_WIN: {
    text: "Vitória prevista: Atacante",
    cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  DEFENDER_WIN: {
    text: "Vitória prevista: Defensor",
    cls: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  INDETERMINATE_ROUND_LIMIT: {
    text: "Indeterminado (limite de rodadas)",
    cls: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  DRAW_EMPTY: {
    text: "Sem tropas de combate",
    cls: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
};

export function BattleLabView() {
  const [mode, setMode] = useState<"LAND" | "SEA">("LAND");
  const [townHall, setTownHall] = useState<number>(14);
  const [portLevel, setPortLevel] = useState<number>(15);
  const [wallLevel, setWallLevel] = useState<number>(8);
  const [maxRounds, setMaxRounds] = useState<number>(50);
  const [atkForge, setAtkForge] = useState<ForgePresetId>("none");
  const [defForge, setDefForge] = useState<ForgePresetId>("none");
  const [atkSeaForge, setAtkSeaForge] = useState<SeaForgePresetId>("none");
  const [defSeaForge, setDefSeaForge] = useState<SeaForgePresetId>("none");
  const [atkMap, setAtkMap] = useState<UnitDraftMap>(DEFAULT_ATK);
  const [defMap, setDefMap] = useState<UnitDraftMap>(DEFAULT_DEF);
  const [seaAtkMap, setSeaAtkMap] = useState<UnitDraftMap>(DEFAULT_SEA_ATK);
  const [seaDefMap, setSeaDefMap] = useState<UnitDraftMap>(DEFAULT_SEA_DEF);
  const [showRounds, setShowRounds] = useState<boolean>(false);
  const [showSensitivity, setShowSensitivity] = useState<boolean>(true);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const tier = useMemo(() => getFieldTier(townHall), [townHall]);
  const seaTier = useMemo(() => getSeaFieldTier(portLevel), [portLevel]);

  const landInput = useMemo(
    () => ({
      townHallLevel: townHall,
      wallLevel,
      maxRounds,
      attacker: {
        label: "Atacante",
        forgePreset: atkForge,
        units: toEntries(atkMap),
      },
      defender: {
        label: "Defensor",
        forgePreset: defForge,
        units: toEntries(defMap),
      },
    }),
    [townHall, wallLevel, maxRounds, atkForge, defForge, atkMap, defMap],
  );

  const landResult = useMemo(() => simulateLandBattle(landInput), [landInput]);
  const sensitivity = useMemo(
    () => (mode === "LAND" && showSensitivity ? runLandSensitivity(landInput) : null),
    [mode, showSensitivity, landInput],
  );

  const seaResult = useMemo(
    () =>
      simulateSeaBattle({
        portLevel,
        maxRounds,
        attacker: {
          label: "Frota Atacante",
          forgePreset: atkSeaForge,
          units: toEntries(seaAtkMap),
        },
        defender: {
          label: "Frota Defensora",
          forgePreset: defSeaForge,
          units: toEntries(seaDefMap),
        },
      }),
    [portLevel, maxRounds, atkSeaForge, defSeaForge, seaAtkMap, seaDefMap],
  );

  const result = mode === "LAND" ? landResult : { ...seaResult, wallInitialHp: 0, wallRemainingHp: 0 };

  function handleSaveToDiary() {
    const atkLosses: Record<string, number> = {};
    const defLosses: Record<string, number> = {};
    for (const u of result.attacker.units) atkLosses[u.unitId] = u.lost;
    for (const u of result.defender.units) defLosses[u.unitId] = u.lost;

    const item: SavedPrediction = {
      id: `pred-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode,
      title: `${mode === "LAND" ? "Terrestre" : "Marítimo"} · ${new Date().toLocaleString("pt-BR")}`,
      rulesetId: result.rulesetId,
      predictedWinner: OUTCOME_LABEL[result.outcome].text,
      attackerPredictedLosses: atkLosses,
      defenderPredictedLosses: defLosses,
    };

    try {
      const raw = localStorage.getItem("oracle_predictions_v1");
      const list: SavedPrediction[] = raw ? JSON.parse(raw) : [];
      localStorage.setItem("oracle_predictions_v1", JSON.stringify([item, ...list]));
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch {
      // ignora
    }
  }

  const updateUnit = (
    setter: React.Dispatch<React.SetStateAction<UnitDraftMap>>,
    unitId: string,
    patch: Partial<{ count: number; atk: number; def: number }>,
  ) => {
    setter((prev) => {
      const cur = prev[unitId] ?? { count: 0, atk: 0, def: 0 };
      return {
        ...prev,
        [unitId]: {
          count: Math.max(0, patch.count ?? cur.count),
          atk: Math.min(3, Math.max(0, patch.atk ?? cur.atk)),
          def: Math.min(3, Math.max(0, patch.def ?? cur.def)),
        },
      };
    });
  };

  const badge = OUTCOME_LABEL[result.outcome];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="flex-1 h-full overflow-y-auto px-6 py-5 space-y-5"
    >
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            {mode === "LAND" ? (
              <Swords className="w-5 h-5 text-amber-400" />
            ) : (
              <Anchor className="w-5 h-5 text-sky-400" />
            )}
            <h1 className="font-[var(--font-display)] text-xl font-bold text-amber-100 tracking-wide">
              Simulador de Batalha {mode === "LAND" ? "Terrestre" : "Marítimo"}
            </h1>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              EXPERIMENTAL · V{result.gameVersionObserved}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            {mode === "LAND"
              ? `Campo terrestre: ${tier.frontSlots}×${tier.frontCap} frente, ${tier.flankSlots}×${tier.flankCap} flancos, ${tier.rangedSlots}×${tier.rangedCap} longo alcance.`
              : `Campo marítimo: ${seaTier.frontSlots}×${seaTier.frontCap} frente, ${seaTier.flankSlots}×${seaTier.flankCap} flancos, ${seaTier.rangedSlots}×${seaTier.rangedCap} longo alcance.`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex p-0.5 rounded-lg bg-[#070B16] border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setMode("LAND")}
              className={`px-3 py-1 rounded-md cursor-pointer ${
                mode === "LAND" ? "bg-amber-500/20 text-amber-200 font-semibold" : "text-slate-400"
              }`}
            >
              Terrestre
            </button>
            <button
              type="button"
              onClick={() => setMode("SEA")}
              className={`px-3 py-1 rounded-md cursor-pointer ${
                mode === "SEA" ? "bg-sky-500/20 text-sky-200 font-semibold" : "text-slate-400"
              }`}
            >
              Marítimo
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveToDiary}
            className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-xs text-amber-200 flex items-center gap-1.5 cursor-pointer"
          >
            {savedNotice ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
            {savedNotice ? "Salvo no Diário!" : "Salvar no Diário"}
          </button>

          <button
            type="button"
            onClick={() => {
              if (mode === "LAND") {
                setAtkMap(DEFAULT_ATK);
                setDefMap(DEFAULT_DEF);
                setTownHall(14);
                setWallLevel(8);
              } else {
                setSeaAtkMap(DEFAULT_SEA_ATK);
                setSeaDefMap(DEFAULT_SEA_DEF);
                setPortLevel(15);
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Exemplo
          </button>
        </div>
      </div>

      {/* Parâmetros do campo e Forja */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 p-3.5 rounded-xl bg-[#0C1427] border border-white/8">
        {mode === "LAND" ? (
          <>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Câmara Defensora</span>
              <input
                type="number"
                min={1}
                max={45}
                value={townHall}
                onChange={(e) => setTownHall(Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-slate-400 mb-1">Muralha</span>
              <input
                type="number"
                min={0}
                max={45}
                value={wallLevel}
                onChange={(e) => setWallLevel(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
              />
            </label>
          </>
        ) : (
          <label className="block md:col-span-2">
            <span className="block text-[11px] text-slate-400 mb-1">Porto / Estaleiro Defensor</span>
            <input
              type="number"
              min={0}
              max={45}
              value={portLevel}
              onChange={(e) => setPortLevel(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
            />
          </label>
        )}
        <label className="block">
          <span className="block text-[11px] text-slate-400 mb-1">Teto de rodadas</span>
          <input
            type="number"
            min={1}
            max={200}
            value={maxRounds}
            onChange={(e) => setMaxRounds(Math.min(200, Math.max(1, Number(e.target.value) || 50)))}
            className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
          />
        </label>
        <label className="block">
          <span className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
            <Flame className="w-3 h-3 text-amber-400" /> Forja Atacante
          </span>
          {mode === "LAND" ? (
            <select
              value={atkForge}
              onChange={(e) => setAtkForge(e.target.value as ForgePresetId)}
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
            >
              {Object.entries(FORGE_PRESETS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={atkSeaForge}
              onChange={(e) => setAtkSeaForge(e.target.value as SeaForgePresetId)}
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
            >
              {Object.entries(SEA_FORGE_PRESETS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          )}
        </label>
        <label className="block">
          <span className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
            <Shield className="w-3 h-3 text-sky-400" /> Forja Defensor
          </span>
          {mode === "LAND" ? (
            <select
              value={defForge}
              onChange={(e) => setDefForge(e.target.value as ForgePresetId)}
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
            >
              {Object.entries(FORGE_PRESETS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          ) : (
            <select
              value={defSeaForge}
              onChange={(e) => setDefSeaForge(e.target.value as SeaForgePresetId)}
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
            >
              {Object.entries(SEA_FORGE_PRESETS).map(([id, p]) => (
                <option key={id} value={id}>
                  {p.label}
                </option>
              ))}
            </select>
          )}
        </label>
      </div>

      {/* Composição dos dois lados */}
      <div className="grid lg:grid-cols-2 gap-4">
        {[
          {
            title: "Atacante",
            map: mode === "LAND" ? atkMap : seaAtkMap,
            setter: mode === "LAND" ? setAtkMap : setSeaAtkMap,
            accent: "border-amber-500/20",
          },
          {
            title: "Defensor",
            map: mode === "LAND" ? defMap : seaDefMap,
            setter: mode === "LAND" ? setDefMap : setSeaDefMap,
            accent: "border-sky-500/20",
          },
        ].map((side) => (
          <div
            key={side.title}
            className={`rounded-xl bg-[#0C1427] border ${side.accent} p-3.5 space-y-2`}
          >
            <div className="flex items-center justify-between pb-1 border-b border-white/5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
                  {side.title}
                </span>
                <button
                  type="button"
                  onClick={() => side.setter({})}
                  className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-white/10 text-slate-400 cursor-pointer"
                >
                  Zerar
                </button>
                {mode === "LAND" && side.title === "Atacante" && (
                  <button
                    type="button"
                    onClick={() =>
                      side.setter({
                        hoplite: { count: 210, atk: 1, def: 1 },
                        swordsman: { count: 120, atk: 1, def: 0 },
                        sulphur_carabineer: { count: 60, atk: 1, def: 0 },
                        mortar: { count: 18, atk: 0, def: 0 },
                        doctor: { count: 10, atk: 0, def: 0 },
                        cook: { count: 8, atk: 0, def: 0 },
                      })
                    }
                    className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 cursor-pointer"
                  >
                    Cerco Padrão
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3 text-[10px] text-slate-400">
                <span>Qtd</span>
                <span>Of. Atq</span>
                <span>Of. Def</span>
              </div>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1 pr-1">
              {(mode === "LAND" ? LAND_UNITS : SEA_UNITS).map((u) => {
                const val = side.map[u.id] ?? { count: 0, atk: 0, def: 0 };
                return (
                  <div
                    key={u.id}
                    className={`grid grid-cols-[1fr_auto_64px_44px_44px] items-center gap-1.5 px-2 py-1 rounded-lg text-xs ${
                      val.count > 0 ? "bg-[#121E3A]" : "bg-[#070B16]/40 opacity-75"
                    }`}
                  >
                    <div className="truncate">
                      <span className="text-slate-200 font-medium">{u.namePt}</span>
                      <span className="ml-1.5 text-[10px] text-slate-500">
                        {u.size}esp
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => updateUnit(side.setter, u.id, { count: val.count + 10 })}
                        className="px-1 py-0.5 rounded bg-white/5 hover:bg-amber-500/20 text-[10px] text-slate-300 cursor-pointer"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        onClick={() => updateUnit(side.setter, u.id, { count: val.count + 50 })}
                        className="px-1 py-0.5 rounded bg-white/5 hover:bg-amber-500/20 text-[10px] text-slate-300 cursor-pointer"
                      >
                        +50
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      value={val.count}
                      onChange={(e) =>
                        updateUnit(side.setter, u.id, { count: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-[#070B16] border border-white/10 px-1.5 py-1 text-xs text-right tabular-nums text-slate-100"
                    />
                    <input
                      type="number"
                      min={0}
                      max={3}
                      value={val.atk}
                      onChange={(e) =>
                        updateUnit(side.setter, u.id, { atk: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-[#070B16] border border-white/10 px-1.5 py-1 text-xs text-center tabular-nums text-amber-200"
                    />
                    <input
                      type="number"
                      min={0}
                      max={3}
                      value={val.def}
                      onChange={(e) =>
                        updateUnit(side.setter, u.id, { def: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded bg-[#070B16] border border-white/10 px-1.5 py-1 text-xs text-center tabular-nums text-sky-200"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Resultado */}
      <div className="rounded-xl bg-[#0C1427] border border-amber-500/20 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`text-xs font-semibold px-3 py-1 rounded-full border ${badge.cls}`}>
              {badge.text}
            </span>
            <span className="text-xs text-slate-300">
              Rodadas: <strong className="text-slate-100">{result.roundsPlayed}</strong>
            </span>
            {result.wallInitialHp > 0 && (
              <span className="text-xs text-slate-400">
                Muralha: {result.wallRemainingHp.toLocaleString("pt-BR")} /{" "}
                {result.wallInitialHp.toLocaleString("pt-BR")} HP
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowRounds((v) => !v)}
            className="text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer"
          >
            {showRounds ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            {showRounds ? "Ocultar rodadas" : "Ver rodada a rodada"}
          </button>
        </div>

        {/* Resumo de perdas e custo de reposição */}
        <div className="grid md:grid-cols-2 gap-4">
          {[result.attacker, result.defender].map((side) => (
            <div key={side.label} className="rounded-lg bg-[#070B16]/75 border border-white/6 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200">{side.label}</span>
                <span className="text-slate-400">
                  Restam <strong className="text-slate-100">{side.remainingTotal}</strong> /{" "}
                  {side.initialTotal} · Perdas:{" "}
                  <strong className="text-rose-300">{side.lostTotal}</strong> · Moral:{" "}
                  {side.finalMorale}%
                </span>
              </div>

              {side.units.length > 0 && (
                <div className="space-y-1 text-[11px]">
                  {side.units.map((u) => (
                    <div key={u.unitId} className="flex justify-between text-slate-300">
                      <span>{u.namePt}</span>
                      <span className="tabular-nums">
                        {u.remaining} rest.{" "}
                        <span className="text-rose-400">(-{u.lost})</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1 text-amber-300/90">
                  <Coins className="w-3.5 h-3.5" /> Reposição:
                </span>
                <span className="font-mono text-slate-200">
                  Mad {side.replacementCost.wood.toLocaleString("pt-BR")} · Enx{" "}
                  {side.replacementCost.sulphur.toLocaleString("pt-BR")} · Cris{" "}
                  {side.replacementCost.crystal.toLocaleString("pt-BR")} · Vin{" "}
                  {side.replacementCost.wine.toLocaleString("pt-BR")}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Tabela rodada a rodada */}
        {showRounds && result.rounds.length > 0 && (
          <div className="max-h-56 overflow-y-auto rounded-lg border border-white/6 bg-[#070B16]">
            <table className="w-full text-[11px] text-left">
              <thead className="bg-[#0E162B] text-slate-400 sticky top-0">
                <tr>
                  <th className="px-3 py-1.5">Rd</th>
                  <th className="px-3 py-1.5">Atacante (perdas)</th>
                  <th className="px-3 py-1.5">Defensor (perdas)</th>
                  <th className="px-3 py-1.5">Moral A / D</th>
                  <th className="px-3 py-1.5">Muralha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {result.rounds.map((r) => (
                  <tr key={r.round}>
                    <td className="px-3 py-1 font-mono">{r.round}</td>
                    <td className="px-3 py-1 tabular-nums">
                      {r.attackerRemainingTotal}{" "}
                      <span className="text-rose-400">(-{r.attackerLostThisRound})</span>
                    </td>
                    <td className="px-3 py-1 tabular-nums">
                      {r.defenderRemainingTotal}{" "}
                      <span className="text-rose-400">(-{r.defenderLostThisRound})</span>
                    </td>
                    <td className="px-3 py-1 tabular-nums">
                      {r.attackerMorale}% / {r.defenderMorale}%
                    </td>
                    <td className="px-3 py-1 tabular-nums">{r.wallHpRemaining}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Análise de sensibilidade em 3 cenários */}
        {sensitivity && (
          <div className="rounded-lg bg-[#070B16]/70 border border-white/8 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-amber-200">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                E se o defensor tiver melhorias desconhecidas?
              </span>
              <button
                type="button"
                onClick={() => setShowSensitivity(false)}
                className="text-[10px] text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Ocultar
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-2 text-xs">
              {[
                { label: "Otimista (Defensor 0/0)", res: sensitivity.optimistic, cls: "border-emerald-500/25" },
                { label: "Central (Configuração atual)", res: sensitivity.central, cls: "border-amber-500/25" },
                { label: "Pessimista (Oficina 3 + Forja 5)", res: sensitivity.pessimistic, cls: "border-rose-500/25" },
              ].map((sc) => (
                <div key={sc.label} className={`rounded-lg bg-[#0C1427] border ${sc.cls} p-2.5 space-y-1`}>
                  <div className="text-[10px] text-slate-400">{sc.label}</div>
                  <div className="font-semibold text-slate-100">
                    {OUTCOME_LABEL[sc.res.outcome].text.replace("Vitória prevista: ", "")}
                  </div>
                  <div className="text-[11px] text-slate-300 tabular-nums">
                    Perdas Atacante: <strong className="text-rose-300">{sc.res.attacker.lostTotal}</strong> · {sc.res.roundsPlayed} rd
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Premissas e limitações */}
        <div className="rounded-lg bg-amber-500/5 border border-amber-500/20 p-3 flex items-start gap-2.5 text-[11px] text-slate-300">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-amber-200">
              Premissas do modelo experimental ({result.rulesetId})
            </div>
            {result.assumptions.map((a) => (
              <div key={a} className="text-slate-400">
                • {a}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
