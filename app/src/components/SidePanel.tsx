import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CheckCircle2,
  Circle,
  Wine,
  Shield,
  ShieldCheck,
  Info,
  Sparkles,
  Eye,
  AlertTriangle,
  Coins,
  Users,
  Bell,
} from "lucide-react";
import {
  AccountSnapshot,
  CityRecord,
  GameScreenSnapshot,
  generateEmpireAlerts,
  summarizeEmpire,
} from "../engines/empire";
import { ResourceKey } from "../engines/economy";

interface SidePanelProps {
  gameOpened: boolean;
  currentHost: string;
  lastSnapshot: GameScreenSnapshot | null;
  cities: CityRecord[];
  account: AccountSnapshot | null;
  onSyncNow: () => void;
}

interface CheckState {
  lobbyLoaded: boolean;
  loginWorked: boolean;
  worldOpened: boolean;
  playedFiveMin: boolean;
  note: string;
}

const STORAGE_KEY = "oracle_v0_spike_checks";

const DEFAULT_CHECKS: CheckState = {
  lobbyLoaded: false,
  loginWorked: false,
  worldOpened: false,
  playedFiveMin: false,
  note: "",
};

const RESOURCE_META: Array<{ key: ResourceKey; label: string; color: string }> = [
  { key: "wood", label: "Madeira", color: "bg-amber-400" },
  { key: "wine", label: "Vinho", color: "bg-rose-400" },
  { key: "marble", label: "Mármore", color: "bg-slate-300" },
  { key: "crystal", label: "Cristal", color: "bg-sky-400" },
  { key: "sulphur", label: "Enxofre", color: "bg-yellow-400" },
];

function loadChecks(): CheckState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CHECKS;
    return { ...DEFAULT_CHECKS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CHECKS;
  }
}

export function SidePanel({
  gameOpened,
  currentHost,
  lastSnapshot,
  cities,
  account,
  onSyncNow,
}: SidePanelProps) {
  const [subTab, setSubTab] = useState<"hud" | "calc" | "spike">("hud");
  const [selectedScope, setSelectedScope] = useState<string>("all");
  const [checks, setChecks] = useState<CheckState>(loadChecks);

  // Calculadora rápida: cobertura de vinho
  const [wineStock, setWineStock] = useState<number>(12000);
  const [wineNetPerHour, setWineNetPerHour] = useState<number>(-150);
  const [wineReserve, setWineReserve] = useState<number>(3000);

  // Calculadora rápida: guarnição terrestre (hipótese comunitária)
  const [townHall, setTownHall] = useState<number>(10);
  const [wallLevel, setWallLevel] = useState<number>(8);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(checks));
    } catch {
      // ignora
    }
  }, [checks]);

  const summary = useMemo(() => summarizeEmpire(cities), [cities]);
  const alerts = useMemo(() => generateEmpireAlerts(cities, account), [cities, account]);

  const selectedCity = useMemo(
    () => (selectedScope === "all" ? null : cities.find((c) => c.id === selectedScope) ?? null),
    [selectedScope, cities],
  );

  const toggle = (key: keyof Omit<CheckState, "note">) => {
    setChecks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Cálculo cobertura de vinho
  const usableWine = Math.max(0, wineStock - wineReserve);
  const hoursToReserve =
    wineNetPerHour < 0 ? usableWine / Math.abs(wineNetPerHour) : null;
  const daysToReserve = hoursToReserve !== null ? hoursToReserve / 24 : null;

  // Cálculo guarnição terrestre (H-FIELD-01)
  const garrisonEstimate = 250 + 50 * (Math.max(0, townHall) + Math.max(0, wallLevel));

  const checkItems: Array<{
    key: keyof Omit<CheckState, "note">;
    label: string;
    hint: string;
  }> = [
    { key: "lobbyLoaded", label: "Lobby oficial carregou", hint: "lobby.ikariam.gameforge.com" },
    { key: "loginWorked", label: "Login funcionou", hint: "Autenticação no site oficial" },
    { key: "worldOpened", label: "Entrou no servidor/mundo", hint: "Cidade na própria janela" },
    { key: "playedFiveMin", label: "Jogou normalmente", hint: "Navegação e painel estáveis" },
  ];

  const displayedStock = selectedCity ? selectedCity.stock : summary.totalStock;
  const displayedNet = selectedCity ? selectedCity.netPerHour : summary.totalNetPerHour;
  const totalCapacity = selectedCity
    ? selectedCity.warehouseCapacity
    : cities.reduce((acc, c) => acc + c.warehouseCapacity, 0);

  return (
    <aside className="w-[372px] shrink-0 h-full border-l border-amber-500/15 bg-[#0A1020] flex flex-col select-none">
      {/* Cabeçalho */}
      <div className="px-4 pt-3 pb-2.5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-semibold tracking-wider uppercase text-amber-300/90">
            Painel do Oráculo
          </span>
        </div>
        {gameOpened && (
          <button
            type="button"
            onClick={onSyncNow}
            className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" /> Ler tela
          </button>
        )}
      </div>

      {/* Sub-abas */}
      <div className="px-3 pt-2.5">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#070B16] border border-white/5">
          {[
            { id: "hud", label: "Resumo" },
            { id: "calc", label: "Calc Rápida" },
            { id: "spike", label: "Status" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as "hud" | "calc" | "spike")}
              className={`relative py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                subTab === t.id ? "text-amber-200" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {subTab === t.id && (
                <motion.span
                  layoutId="sidepanel-subtab"
                  className="absolute inset-0 rounded-md bg-amber-500/15 border border-amber-400/25"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                />
              )}
              <span className="relative z-10">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Conteúdo rolável */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        <AnimatePresence mode="wait">
          {subTab === "hud" ? (
            <motion.div
              key="hud"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              {/* Seletor de visão: Consolidada vs Cidade */}
              <div className="rounded-xl p-2.5 bg-[#0E162B] border border-white/8 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400">
                    Visão
                  </span>
                  <select
                    value={selectedScope}
                    onChange={(e) => setSelectedScope(e.target.value)}
                    className="flex-1 rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-amber-100 focus:outline-none focus:border-amber-400/40"
                  >
                    <option value="all">Império ({cities.length} cidades)</option>
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (Câmara {c.townHallLevel})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Ouro global + População */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-white/5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400 leading-none">Ouro</div>
                      <div className="font-semibold text-amber-200 tabular-nums truncate">
                        {account?.gold != null ? account.gold.toLocaleString("pt-BR") : "—"}
                        {account?.goldNet != null && (
                          <span className="ml-1 text-[10px] text-emerald-300">
                            ({account.goldNet >= 0 ? "+" : ""}
                            {account.goldNet}/h)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[10px] text-slate-400 leading-none">
                        {selectedCity ? "População" : "Livres (soma)"}
                      </div>
                      <div className="font-semibold text-slate-100 tabular-nums truncate">
                        {selectedCity
                          ? selectedCity.citizens != null || selectedCity.population != null
                            ? `${selectedCity.citizens ?? "?"} / ${selectedCity.population ?? "?"}`
                            : "—"
                          : cities.reduce((s, c) => s + (c.citizens ?? 0), 0).toLocaleString("pt-BR")}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Alertas compactos */}
              <div className="rounded-xl p-2.5 bg-[#0E162B] border border-white/8 space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-amber-400" />
                    Alertas ({alerts.length})
                  </span>
                </div>
                {alerts.length === 0 ? (
                  <div className="text-[11px] text-emerald-300/90">
                    {cities.length === 0
                      ? "Entre em um mundo para ler os dados automaticamente."
                      : "Tudo sob controle — sem gargalos críticos."}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {alerts.slice(0, 4).map((al) => (
                      <div
                        key={al.id}
                        className={`rounded-lg px-2 py-1.5 border text-[11px] flex items-start gap-1.5 ${
                          al.severity === "critical"
                            ? "bg-rose-500/10 border-rose-500/30 text-rose-200"
                            : "bg-amber-500/10 border-amber-500/25 text-amber-100"
                        }`}
                      >
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <div className="leading-tight">
                          <div className="font-semibold">{al.title}</div>
                          <div className="text-[10px] opacity-80">{al.detail}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recursos + Produções/h + Barras de Armazém */}
              <div className="rounded-xl p-3 bg-[#0E162B] border border-white/8 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold text-slate-200">
                  <span>Estoques & Produção</span>
                  {totalCapacity > 0 && (
                    <span className="text-[10px] font-normal text-slate-400">
                      Cap. {totalCapacity.toLocaleString("pt-BR")}
                    </span>
                  )}
                </div>
                <div className="space-y-2">
                  {RESOURCE_META.map((r) => {
                    const val = displayedStock[r.key];
                    const net = displayedNet[r.key];
                    const pct =
                      totalCapacity > 0
                        ? Math.min(100, Math.round((val / totalCapacity) * 100))
                        : 0;
                    return (
                      <div key={r.key} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-300">{r.label}</span>
                          <span className="tabular-nums">
                            <strong className="text-slate-100">
                              {val.toLocaleString("pt-BR")}
                            </strong>
                            <span
                              className={`ml-1.5 text-[10px] ${
                                net > 0
                                  ? "text-emerald-300"
                                  : net < 0
                                  ? "text-rose-300"
                                  : "text-slate-500"
                              }`}
                            >
                              {net >= 0 ? `+${net}` : net}/h
                            </span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-white/8 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              pct >= 90 ? "bg-rose-400" : r.color
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          ) : subTab === "calc" ? (
            <motion.div
              key="calc"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              {/* Cobertura de vinho */}
              <div className="rounded-xl p-3.5 bg-[#0E162B] border border-white/8 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wine className="w-4 h-4 text-rose-400" />
                    <span className="text-xs font-semibold text-slate-100">
                      Cobertura de Vinho
                    </span>
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/25">
                    ESTIMADO
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      Estoque
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={wineStock}
                      onChange={(e) => setWineStock(Number(e.target.value) || 0)}
                      className="w-full rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      Saldo / h
                    </span>
                    <input
                      type="number"
                      value={wineNetPerHour}
                      onChange={(e) => setWineNetPerHour(Number(e.target.value) || 0)}
                      className="w-full rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      Reserva mín.
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={wineReserve}
                      onChange={(e) => setWineReserve(Number(e.target.value) || 0)}
                      className="w-full rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50"
                    />
                  </label>
                </div>

                <div className="rounded-lg bg-[#070B16]/80 border border-white/5 p-2.5 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Tempo até a reserva:
                  </span>
                  <span className="text-sm font-semibold text-amber-300 tabular-nums">
                    {hoursToReserve === null
                      ? "Estável / subindo"
                      : `${hoursToReserve.toFixed(1)} h (${daysToReserve!.toFixed(1)} d)`}
                  </span>
                </div>
              </div>

              {/* Limite de guarnição */}
              <div className="rounded-xl p-3.5 bg-[#0E162B] border border-white/8 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-semibold text-slate-100">
                      Guarnição Terrestre
                    </span>
                  </div>
                  <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/25">
                    HIPÓTESE
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      Câmara Municipal
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={60}
                      value={townHall}
                      onChange={(e) => setTownHall(Number(e.target.value) || 0)}
                      className="w-full rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50"
                    />
                  </label>
                  <label className="block">
                    <span className="block text-[10px] text-slate-400 mb-1">
                      Muralha
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={wallLevel}
                      onChange={(e) => setWallLevel(Number(e.target.value) || 0)}
                      className="w-full rounded-md bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100 focus:outline-none focus:border-amber-400/50"
                    />
                  </label>
                </div>

                <div className="rounded-lg bg-[#070B16]/80 border border-white/5 p-2.5 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    Limite estimado:
                  </span>
                  <span className="text-sm font-semibold text-amber-300 tabular-nums">
                    {garrisonEstimate.toLocaleString("pt-BR")} unid.
                  </span>
                </div>

                <div className="flex items-start gap-1.5 text-[10px] text-slate-400 leading-snug">
                  <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Fórmula comunitária 250 + 50 × (Câmara + Muralha); na V17.4
                    unidades de suporte foram excluídas da contagem.
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="spike"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              <div className="rounded-xl p-3 bg-[#0E162B] border border-white/8 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Navegador do jogo</span>
                  <span
                    className={`inline-flex items-center gap-1.5 font-medium ${
                      gameOpened ? "text-emerald-400" : "text-slate-400"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        gameOpened ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                      }`}
                    />
                    {gameOpened ? "Ativo" : "Aguardando"}
                  </span>
                </div>
                <div className="text-[11px] text-slate-300 font-mono truncate">
                  {currentHost || "lobby.ikariam.gameforge.com"}
                </div>
                {lastSnapshot && (
                  <div className="text-[10px] text-emerald-300">
                    Última leitura: {lastSnapshot.cityName || "Cidade"}
                  </div>
                )}
              </div>

              <div className="rounded-xl p-3 bg-[#0E162B] border border-white/8 space-y-2">
                <div className="text-xs font-semibold text-slate-200">
                  Checklist do navegador
                </div>
                <div className="space-y-1.5">
                  {checkItems.map((item) => {
                    const done = checks[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggle(item.key)}
                        className={`w-full text-left flex items-start gap-2.5 p-2 rounded-lg border transition-colors cursor-pointer ${
                          done
                            ? "bg-emerald-500/8 border-emerald-500/25"
                            : "bg-[#070B16]/60 border-white/5 hover:border-amber-500/25"
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div
                            className={`text-xs font-medium ${
                              done ? "text-emerald-200" : "text-slate-200"
                            }`}
                          >
                            {item.label}
                          </div>
                          <div className="text-[11px] text-slate-400 leading-snug">
                            {item.hint}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl p-3 bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-[11px] text-slate-300 leading-relaxed">
                  <span className="font-semibold text-amber-200">Perfil isolado:</span>{" "}
                  senhas e cookies ficam só no WebView2; o Oracle lê apenas os campos visíveis no mundo.
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
