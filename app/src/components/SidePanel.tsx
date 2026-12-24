import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { GameScreenSnapshot } from "../engines/empire";
import {
  CheckCircle2,
  Circle,
  Wine,
  Shield,
  ShieldCheck,
  Info,
  Sparkles,
  Eye,
} from "lucide-react";

interface SidePanelProps {
  gameOpened: boolean;
  currentHost: string;
  lastSnapshot: GameScreenSnapshot | null;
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

function loadChecks(): CheckState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_CHECKS;
    return { ...DEFAULT_CHECKS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CHECKS;
  }
}

export function SidePanel({ gameOpened, currentHost, lastSnapshot, onSyncNow }: SidePanelProps) {
  const [subTab, setSubTab] = useState<"spike" | "calc">("spike");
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
      // ignora se storage falhar
    }
  }, [checks]);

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
    {
      key: "lobbyLoaded",
      label: "Lobby oficial carregou",
      hint: "lobby.ikariam.gameforge.com exibido sem erros",
    },
    {
      key: "loginWorked",
      label: "Login funcionou (e-mail ou Google)",
      hint: "Autenticação concluída no site oficial",
    },
    {
      key: "worldOpened",
      label: "Entrou no servidor/mundo",
      hint: "Cidade exibida dentro da própria janela",
    },
    {
      key: "playedFiveMin",
      label: "Jogou ~5 min normalmente",
      hint: "Menus, navegação e redimensionamento estáveis",
    },
  ];

  return (
    <aside className="w-[372px] shrink-0 h-full border-l border-amber-500/15 bg-[#0A1020] flex flex-col select-none">
      {/* Cabeçalho do painel lateral */}
      <div className="px-4 pt-3 pb-2.5 border-b border-white/5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-semibold tracking-wider uppercase text-amber-300/90">
            Painel do Oráculo
          </span>
        </div>
        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
          v0.0 · Spike
        </span>
      </div>

      {/* Sub-abas */}
      <div className="px-3 pt-2.5">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#070B16] border border-white/5">
          <button
            type="button"
            onClick={() => setSubTab("spike")}
            className={`relative py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              subTab === "spike" ? "text-amber-200" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {subTab === "spike" && (
              <motion.span
                layoutId="sidepanel-subtab"
                className="absolute inset-0 rounded-md bg-amber-500/15 border border-amber-400/25"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative z-10">Teste de Login</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab("calc")}
            className={`relative py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              subTab === "calc" ? "text-amber-200" : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {subTab === "calc" && (
              <motion.span
                layoutId="sidepanel-subtab"
                className="absolute inset-0 rounded-md bg-amber-500/15 border border-amber-400/25"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              />
            )}
            <span className="relative z-10">Calc Rápida</span>
          </button>
        </div>
      </div>

      {/* Conteúdo rolável */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        <AnimatePresence mode="wait">
          {subTab === "spike" ? (
            <motion.div
              key="spike"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="space-y-3"
            >
              {/* Status da webview */}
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
                {lastSnapshot ? (
                  <div className="pt-2 mt-1 border-t border-white/5 space-y-1 text-[11px]">
                    <div className="flex items-center justify-between text-emerald-300 font-medium">
                      <span>{lastSnapshot.cityName || "Cidade atual"}</span>
                      <button
                        type="button"
                        onClick={onSyncNow}
                        className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 cursor-pointer flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" /> Ler tela
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1 text-[10px] text-slate-300 font-mono">
                      <span>Mad: {lastSnapshot.resources.wood ?? "-"}</span>
                      <span>Vin: {lastSnapshot.resources.wine ?? "-"}</span>
                      <span>Már: {lastSnapshot.resources.marble ?? "-"}</span>
                      <span>Cris: {lastSnapshot.resources.crystal ?? "-"}</span>
                      <span>Enx: {lastSnapshot.resources.sulphur ?? "-"}</span>
                      <span>Ouro: {lastSnapshot.gold ?? "-"}</span>
                    </div>
                  </div>
                ) : (
                  gameOpened && (
                    <button
                      type="button"
                      onClick={onSyncNow}
                      className="w-full mt-1 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/25 text-[11px] text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Ler cidade da tela agora
                    </button>
                  )
                )}
              </div>

              {/* Checklist do gate v0.0 */}
              <div className="rounded-xl p-3 bg-[#0E162B] border border-white/8 space-y-2.5">
                <div className="text-xs font-semibold text-slate-200">
                  Checklist de validação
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

                <div className="pt-1">
                  <label className="block text-[11px] text-slate-400 mb-1">
                    Observações (não coloque senha)
                  </label>
                  <textarea
                    value={checks.note}
                    onChange={(e) =>
                      setChecks((prev) => ({ ...prev, note: e.target.value }))
                    }
                    rows={2}
                    placeholder="Ex.: Google pediu popup, entrou normal no mundo..."
                    className="w-full rounded-lg bg-[#070B16] border border-white/10 px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/50 resize-none"
                  />
                </div>
              </div>

              {/* Aviso de isolamento */}
              <div className="rounded-xl p-3 bg-amber-500/5 border border-amber-500/20 flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div className="text-[11px] text-slate-300 leading-relaxed">
                  <span className="font-semibold text-amber-200">Perfil isolado:</span>{" "}
                  o navegador do jogo roda separado do painel. O Oracle não lê
                  senhas, cookies ou a tela do jogo.
                </div>
              </div>
            </motion.div>
          ) : (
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
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
}
