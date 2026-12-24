import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Landmark,
  Plus,
  Trash2,
  AlertTriangle,
  ClipboardPaste,
  Check,
  Sparkles,
  Coins,
  Users,
  FlaskConical,
  ChevronDown,
  ChevronUp,
  Bell,
  CheckCircle2,
} from "lucide-react";
import {
  AccountSnapshot,
  CityRecord,
  DEMO_CITIES,
  generateEmpireAlerts,
  parseResourcePaste,
  summarizeEmpire,
} from "../engines/empire";
import { EMPTY_RESOURCES, ResourceKey } from "../engines/economy";

const STORAGE_KEY = "oracle_real_cities_v1";

function loadRealCities(): CityRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CityRecord[];
    return Array.isArray(parsed) ? parsed.filter((c) => !c.isDemo) : [];
  } catch {
    return [];
  }
}

function loadAccount(): AccountSnapshot | null {
  try {
    const raw = localStorage.getItem("oracle_account_v1");
    return raw ? (JSON.parse(raw) as AccountSnapshot) : null;
  } catch {
    return null;
  }
}

export function EmpireView() {
  const [realCities, setRealCities] = useState<CityRecord[]>(loadRealCities);
  const [account] = useState<AccountSnapshot | null>(loadAccount);
  const [expandedCityId, setExpandedCityId] = useState<string | null>(null);
  const [showDemo, setShowDemo] = useState<boolean>(() => loadRealCities().length === 0);

  // Formulário de nova cidade / colar texto
  const [newName, setNewName] = useState("");
  const [newLuxury, setNewLuxury] = useState<Exclude<ResourceKey, "wood">>("wine");
  const [newTh, setNewTh] = useState(10);
  const [isCapital, setIsCapital] = useState(false);
  const [palaceOrGov, setPalaceOrGov] = useState(1);
  const [pasteText, setPasteText] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(realCities));
    } catch {
      // ignora erro de storage
    }
  }, [realCities]);

  const activeCities = showDemo && realCities.length === 0 ? DEMO_CITIES : realCities;
  const summary = useMemo(() => summarizeEmpire(activeCities), [activeCities]);
  const alerts = useMemo(
    () => generateEmpireAlerts(activeCities, account),
    [activeCities, account],
  );
  const pastePreview = useMemo(
    () => (pasteText.trim() ? parseResourcePaste(pasteText) : null),
    [pasteText],
  );

  function handleAddCity() {
    const name = newName.trim() || `Cidade ${realCities.length + 1}`;
    const s = pastePreview?.suggestedStock ?? {};
    const city: CityRecord = {
      id: `city-${Date.now()}`,
      name,
      luxury: newLuxury,
      quality: "OBSERVED",
      isDemo: false,
      observedAt: new Date().toISOString(),
      townHallLevel: Math.max(1, newTh),
      wallLevel: 0,
      warehouseCapacity: 50000,
      palaceLevel: isCapital ? palaceOrGov : 0,
      governorLevel: isCapital ? 0 : palaceOrGov,
      isCapital,
      stock: {
        ...EMPTY_RESOURCES,
        wood: s.wood ?? 0,
        wine: s.wine ?? 0,
        marble: s.marble ?? 0,
        crystal: s.crystal ?? 0,
        sulphur: s.sulphur ?? 0,
      },
      netPerHour: { ...EMPTY_RESOURCES },
    };

    setRealCities((prev) => [...prev, city]);
    setShowDemo(false);
    setNewName("");
    setPasteText("");
  }

  function handleDeleteCity(id: string) {
    setRealCities((prev) => prev.filter((c) => c.id !== id));
  }

  const isViewingDemo = showDemo && realCities.length === 0;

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
            <Landmark className="w-5 h-5 text-amber-400" />
            <h1 className="font-[var(--font-display)] text-xl font-bold text-amber-100 tracking-wide">
              Visão do Império
            </h1>
            {isViewingDemo ? (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                DADOS DEMO
              </span>
            ) : (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                OBSERVADO
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Substitui a planilha do Excel com dados informados ou colados por você — nunca misturando DEMO com cidades reais.
          </p>
        </div>

        {realCities.length === 0 && (
          <button
            type="button"
            onClick={() => setShowDemo((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-300" />
            {showDemo ? "Ocultar exemplo DEMO" : "Mostrar exemplo DEMO"}
          </button>
        )}
      </div>

      {/* Indicadores globais da conta (Ouro, Receita/h, Pesquisa/h) */}
      {account && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0C1427] border border-amber-500/20 p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400">Ouro Global</div>
              <div className="text-base font-bold text-amber-200 tabular-nums">
                {account.gold !== null ? account.gold.toLocaleString("pt-BR") : "—"}
              </div>
            </div>
            <Coins className="w-5 h-5 text-amber-400/80" />
          </div>
          <div className="rounded-xl bg-[#0C1427] border border-white/8 p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400">Receita / Despesa</div>
              <div
                className={`text-base font-bold tabular-nums ${
                  (account.goldNet ?? 0) >= 0 ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {account.goldNet !== null
                  ? `${account.goldNet >= 0 ? "+" : ""}${account.goldNet.toLocaleString("pt-BR")}/h`
                  : "—"}
              </div>
              {(account.goldIncome != null || account.goldScientists != null) && (
                <div className="text-[10px] text-slate-400 tabular-nums mt-0.5">
                  Rend: +{account.goldIncome ?? 0} · Cient: -{Math.abs(account.goldScientists ?? 0)} · Manut: -{Math.abs(account.goldUpkeep ?? 0)}
                </div>
              )}
            </div>
            <Users className="w-5 h-5 text-emerald-400/70" />
          </div>
          <div className="rounded-xl bg-[#0C1427] border border-white/8 p-3 flex items-center justify-between">
            <div>
              <div className="text-[10px] text-slate-400">Pesquisa / h</div>
              <div className="text-base font-bold text-sky-300 tabular-nums">
                {account.researchPointsPerHour !== null
                  ? `${account.researchPointsPerHour.toLocaleString("pt-BR")}/h`
                  : `${account.researches.length} obs.`}
              </div>
            </div>
            <FlaskConical className="w-5 h-5 text-sky-400/80" />
          </div>
        </div>
      )}

      {/* Totais consolidados */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-3">
          <div className="text-[10px] text-slate-400">Cidades</div>
          <div className="text-lg font-bold text-amber-200 tabular-nums">{summary.cityCount}</div>
        </div>
        {(
          [
            ["wood", "Madeira"],
            ["wine", "Vinho"],
            ["marble", "Mármore"],
            ["crystal", "Cristal"],
            ["sulphur", "Enxofre"],
          ] as Array<[ResourceKey, string]>
        ).map(([k, label]) => (
          <div key={k} className="rounded-xl bg-[#0C1427] border border-white/8 p-3">
            <div className="text-[10px] text-slate-400">{label}</div>
            <div className="text-base font-semibold text-slate-100 tabular-nums">
              {summary.totalStock[k].toLocaleString("pt-BR")}
            </div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              {summary.totalNetPerHour[k] >= 0 ? "+" : ""}
              {summary.totalNetPerHour[k]}/h
            </div>
          </div>
        ))}
      </div>

      {/* Central de Alertas do Oráculo */}
      <div className="rounded-xl bg-[#0C1427] border border-white/8 p-3.5 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-amber-200">
          <span className="flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-amber-400" />
            Alertas do Oráculo ({alerts.length})
          </span>
        </div>
        {alerts.length === 0 ? (
          <div className="flex items-center gap-2 text-xs text-emerald-300/90 py-1">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Tudo sob controle — nenhum gargalo crítico ou risco imediato detectado.</span>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 gap-2">
            {alerts.map((al) => (
              <div
                key={al.id}
                className={`rounded-lg p-2.5 border text-xs flex items-start gap-2 ${
                  al.severity === "critical"
                    ? "bg-rose-500/10 border-rose-500/30 text-rose-200"
                    : "bg-amber-500/10 border-amber-500/25 text-amber-100"
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">{al.title}</div>
                  <div className="text-[11px] opacity-85">{al.detail}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Alertas de corrupção */}
      {summary.corruptionWarnings.length > 0 && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2.5 text-xs text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Alerta de corrupção:</span>{" "}
            {summary.corruptionWarnings
              .map(
                (w) =>
                  `${w.cityName} (Governador ${w.governorLevel} < Palácio ${w.palaceLevel})`,
              )
              .join(", ")}
            .
          </div>
        </div>
      )}

      {/* Tabela de cidades */}
      <div className="rounded-xl bg-[#0C1427] border border-white/8 overflow-hidden">
        <table className="w-full text-xs text-left">
          <thead className="bg-[#080D1B] text-[11px] text-slate-400 border-b border-white/5">
            <tr>
              <th className="px-4 py-2.5">Cidade</th>
              <th className="px-3 py-2.5">Câmara</th>
              <th className="px-3 py-2.5">Pop. (livres/tot)</th>
              <th className="px-3 py-2.5">Armazém</th>
              <th className="px-3 py-2.5 text-right">Madeira</th>
              <th className="px-3 py-2.5 text-right">Vinho</th>
              <th className="px-3 py-2.5 text-right">Mármore</th>
              <th className="px-3 py-2.5 text-right">Cristal</th>
              <th className="px-3 py-2.5 text-right">Enxofre</th>
              <th className="px-3 py-2.5 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {activeCities.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-8 text-center text-slate-400">
                  Nenhuma cidade cadastrada ainda. Adicione abaixo ou cole os recursos do jogo.
                </td>
              </tr>
            ) : (
              activeCities.map((c) => {
                const expanded = expandedCityId === c.id;
                const maxStock = Math.max(
                  c.stock.wood,
                  c.stock.wine,
                  c.stock.marble,
                  c.stock.crystal,
                  c.stock.sulphur,
                );
                const capPct =
                  c.warehouseCapacity > 0
                    ? Math.min(100, Math.round((maxStock / c.warehouseCapacity) * 100))
                    : 0;
                return (
                  <>
                    <tr key={c.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-2.5 font-medium text-slate-100">
                        {c.name}
                        {c.isCapital && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300">
                            Capital
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-300">Nv. {c.townHallLevel}</td>
                      <td className="px-3 py-2.5 text-slate-300 tabular-nums">
                        {c.citizens != null || c.population != null
                          ? `${c.citizens ?? "?"} / ${c.population ?? "?"}`
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5 w-24">
                        <div className="flex items-center gap-1.5">
                          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                capPct >= 90
                                  ? "bg-rose-400"
                                  : capPct >= 70
                                  ? "bg-amber-400"
                                  : "bg-emerald-400"
                              }`}
                              style={{ width: `${capPct}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-slate-400 tabular-nums">{capPct}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.stock.wood.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.stock.wine.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.stock.marble.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.stock.crystal.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">{c.stock.sulphur.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2.5 text-right space-x-1">
                        {c.buildings && c.buildings.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setExpandedCityId(expanded ? null : c.id)}
                            className="p-1 text-amber-300 hover:text-amber-200 cursor-pointer"
                            title="Ver edifícios observados"
                          >
                            {expanded ? <ChevronUp className="w-3.5 h-3.5 inline" /> : <ChevronDown className="w-3.5 h-3.5 inline" />}
                          </button>
                        )}
                        {!c.isDemo && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCity(c.id)}
                            className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="Remover cidade"
                          >
                            <Trash2 className="w-3.5 h-3.5 inline" />
                          </button>
                        )}
                      </td>
                    </tr>
                    {expanded && c.buildings && (
                      <tr key={`${c.id}-bld`} className="bg-[#070B16]/70">
                        <td colSpan={9} className="px-4 py-2.5">
                          <div className="text-[10px] text-slate-400 mb-1.5">
                            Edifícios observados (Cap. armazém: {c.warehouseCapacity.toLocaleString("pt-BR")})
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {c.buildings.map((b, i) => (
                              <span
                                key={`${c.id}-${b.position}-${i}`}
                                className="text-[11px] px-2 py-0.5 rounded bg-[#0E162B] border border-white/8 text-slate-200"
                              >
                                {b.title || b.buildingType || "Edifício"} <strong>Nv.{b.level}</strong>
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pesquisas observadas */}
      {account && account.researches.length > 0 && (
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-300">
            <FlaskConical className="w-4 h-4" />
            Pesquisas observadas na tela ({account.researches.length})
          </div>
          <div className="flex flex-wrap gap-1.5">
            {account.researches.map((r) => (
              <span
                key={r}
                className="text-[11px] px-2 py-0.5 rounded bg-[#070B16] border border-white/8 text-slate-300"
              >
                {r}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Cadastro rápido + Importação por colar texto */}
      <div className="rounded-xl bg-[#0C1427] border border-amber-500/20 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-amber-200">
          <ClipboardPaste className="w-4 h-4" />
          Adicionar cidade (manual ou colando Ctrl+V)
        </div>

        <div className="grid sm:grid-cols-5 gap-2.5">
          <input
            type="text"
            placeholder="Nome da cidade"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="sm:col-span-2 rounded-lg bg-[#070B16] border border-white/10 px-3 py-1.5 text-xs text-slate-100"
          />
          <select
            value={newLuxury}
            onChange={(e) => setNewLuxury(e.target.value as Exclude<ResourceKey, "wood">)}
            className="rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
          >
            <option value="wine">Ilha de Vinho</option>
            <option value="marble">Ilha de Mármore</option>
            <option value="crystal">Ilha de Cristal</option>
            <option value="sulphur">Ilha de Enxofre</option>
          </select>
          <input
            type="number"
            min={1}
            value={newTh}
            onChange={(e) => setNewTh(Number(e.target.value) || 1)}
            placeholder="Câmara"
            className="rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-100"
          />
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={isCapital}
                onChange={(e) => setIsCapital(e.target.checked)}
              />
              Capital
            </label>
            <input
              type="number"
              min={0}
              value={palaceOrGov}
              onChange={(e) => setPalaceOrGov(Number(e.target.value) || 0)}
              title={isCapital ? "Nível do Palácio" : "Nível da Residência do Governador"}
              className="w-16 rounded-lg bg-[#070B16] border border-white/10 px-2 py-1.5 text-xs text-slate-100"
            />
          </div>
        </div>

        <textarea
          rows={2}
          value={pasteText}
          onChange={(e) => setPasteText(e.target.value)}
          placeholder="Opcional: cole aqui os recursos (ex.: Madeira: 12.450 Vinho: 8.200 Mármore: 4.100 Cristal: 500 Enxofre: 1.200)"
          className="w-full rounded-lg bg-[#070B16] border border-white/10 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 resize-none"
        />

        {pastePreview && (
          <div className="rounded-lg bg-[#070B16] border border-white/8 px-3 py-2 text-[11px] space-y-1">
            {pastePreview.suggestedStock && Object.keys(pastePreview.suggestedStock).length > 0 && (
              <div className="flex items-center gap-2 text-emerald-300">
                <Check className="w-3.5 h-3.5" />
                <span>
                  Prévia: Madeira {pastePreview.suggestedStock.wood ?? 0} · Vinho{" "}
                  {pastePreview.suggestedStock.wine ?? 0} · Mármore{" "}
                  {pastePreview.suggestedStock.marble ?? 0} · Cristal{" "}
                  {pastePreview.suggestedStock.crystal ?? 0} · Enxofre{" "}
                  {pastePreview.suggestedStock.sulphur ?? 0}
                </span>
              </div>
            )}
            {pastePreview.warnings.map((w) => (
              <div key={w} className="text-amber-300">
                {w}
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleAddCity}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#070B16] font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Salvar cidade localmente
          </button>
        </div>
      </div>
    </motion.div>
  );
}
