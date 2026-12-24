import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { check, Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  ExternalLink,
  PanelRightClose,
  PanelRightOpen,
  Gamepad2,
  Landmark,
  Coins,
  Swords,
  ScrollText,
  Settings,
  ShieldCheck,
  Globe,
  Eye,
  Download,
} from "lucide-react";
import { OracleEmblem } from "./components/OracleEmblem";
import { SidePanel } from "./components/SidePanel";
import { NavTab, SectionPreview } from "./components/SectionPreview";
import { BattleLabView } from "./components/BattleLabView";
import { EconomyView } from "./components/EconomyView";
import { EmpireView } from "./components/EmpireView";
import { DiaryView } from "./components/DiaryView";
import {
  AccountSnapshot,
  CityRecord,
  GameScreenSnapshot,
  upsertCityFromSnapshot,
} from "./engines/empire";

interface GamePagePayload {
  url: string;
  loading: boolean;
}

interface GameTitlePayload {
  title: string;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Gamepad2 }> = [
  { id: "jogar", label: "Jogar", icon: Gamepad2 },
  { id: "imperio", label: "Império", icon: Landmark },
  { id: "economia", label: "Economia", icon: Coins },
  { id: "simulador", label: "Simulador", icon: Swords },
  { id: "diario", label: "Diário", icon: ScrollText },
  { id: "config", label: "Config", icon: Settings },
];

function formatHost(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.host || rawUrl;
  } catch {
    return rawUrl;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>("jogar");
  const [sideOpen, setSideOpen] = useState<boolean>(true);
  const [gameOpened, setGameOpened] = useState<boolean>(false);
  const [gameUrl, setGameUrl] = useState<string>("https://lobby.ikariam.gameforge.com/pt_BR/");
  const [gameTitle, setGameTitle] = useState<string>("Ikariam — Lobby Oficial");
  const [gameLoading, setGameLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passiveReader, setPassiveReader] = useState<boolean>(true);
  const [lastSnapshot, setLastSnapshot] = useState<GameScreenSnapshot | null>(null);
  const [cities, setCities] = useState<CityRecord[]>(() => {
    try {
      const raw = localStorage.getItem("oracle_real_cities_v1");
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((c: CityRecord) => !c.isDemo) : [];
    } catch {
      return [];
    }
  });
  const [account, setAccount] = useState<AccountSnapshot | null>(() => {
    try {
      const raw = localStorage.getItem("oracle_account_v1");
      return raw ? (JSON.parse(raw) as AccountSnapshot) : null;
    } catch {
      return null;
    }
  });
  const [pendingUpdate, setPendingUpdate] = useState<Update | null>(null);
  const [updating, setUpdating] = useState<boolean>(false);

  const gameHostRef = useRef<HTMLDivElement | null>(null);

  const syncBounds = useCallback(async () => {
    const el = gameHostRef.current;
    if (!el || !gameOpened || activeTab !== "jogar") return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    try {
      await invoke("game_set_bounds", {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      });
    } catch {
      // ignora enquanto não há webview ativa
    }
  }, [gameOpened, activeTab]);

  // Eventos vindos da webview do jogo (apenas URL/carregamento/título, zero DOM)
  useEffect(() => {
    const unlistenPage = listen<GamePagePayload>("game://page", (event) => {
      setGameUrl(event.payload.url);
      setGameLoading(event.payload.loading);
    });
    const unlistenTitle = listen<GameTitlePayload>("game://title", (event) => {
      if (event.payload.title) setGameTitle(event.payload.title);
    });
    const unlistenSnap = listen<GameScreenSnapshot>("game://snapshot", (event) => {
      const snap = event.payload;
      setLastSnapshot(snap);
      try {
        const raw = localStorage.getItem("oracle_real_cities_v1");
        const current: CityRecord[] = raw ? JSON.parse(raw) : [];
        const updated = upsertCityFromSnapshot(Array.isArray(current) ? current : [], snap);
        localStorage.setItem("oracle_real_cities_v1", JSON.stringify(updated));
        setCities(updated);

        const prevAccRaw = localStorage.getItem("oracle_account_v1");
        const prevAcc: AccountSnapshot | null = prevAccRaw ? JSON.parse(prevAccRaw) : null;
        const mergedResearches = Array.from(
          new Set([...(prevAcc?.researches ?? []), ...(snap.researches ?? [])]),
        );
        const acc: AccountSnapshot = {
          gold: snap.gold ?? prevAcc?.gold ?? null,
          goldNet: snap.goldNet ?? prevAcc?.goldNet ?? null,
          goldIncome: snap.goldIncome ?? prevAcc?.goldIncome ?? null,
          goldScientists: snap.goldScientists ?? prevAcc?.goldScientists ?? null,
          goldUpkeep: snap.goldUpkeep ?? prevAcc?.goldUpkeep ?? null,
          researchPointsPerHour:
            snap.researchPointsPerHour ?? prevAcc?.researchPointsPerHour ?? null,
          researches: mergedResearches,
          observedAt: new Date().toISOString(),
        };
        localStorage.setItem("oracle_account_v1", JSON.stringify(acc));
        setAccount(acc);
      } catch {
        // ignora erro de storage
      }
    });
    return () => {
      unlistenPage.then((fn) => fn());
      unlistenTitle.then((fn) => fn());
      unlistenSnap.then((fn) => fn());
    };
  }, []);

  // Verifica atualização disponível no GitHub Releases ao abrir (silencioso se offline/sem repo)
  useEffect(() => {
    check()
      .then((u) => {
        if (u) setPendingUpdate(u);
      })
      .catch(() => {
        // repositório ainda não publicado ou usuário offline
      });
  }, []);

  // Controla visibilidade da webview do jogo ao trocar de aba
  useEffect(() => {
    if (!gameOpened) return;
    const visible = activeTab === "jogar";
    invoke("game_set_visible", { visible })
      .then(() => {
        if (visible) {
          requestAnimationFrame(() => {
            void syncBounds();
          });
        }
      })
      .catch(() => {});
  }, [activeTab, gameOpened, syncBounds]);

  // Sincroniza posição/tamanho ao redimensionar ou abrir/fechar o painel lateral
  useEffect(() => {
    if (!gameOpened || activeTab !== "jogar") return;
    const el = gameHostRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => {
      void syncBounds();
    });
    ro.observe(el);

    const onWindowResize = () => {
      void syncBounds();
    };
    window.addEventListener("resize", onWindowResize);
    void syncBounds();

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", onWindowResize);
    };
  }, [gameOpened, activeTab, sideOpen, syncBounds]);

  async function handleOpenGame() {
    setErrorMsg(null);
    const el = gameHostRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    try {
      setGameLoading(true);
      await invoke("game_open", {
        x: rect.left,
        y: rect.top,
        width: rect.width,
        height: rect.height,
      });
      setGameOpened(true);
    } catch (err) {
      setGameLoading(false);
      setErrorMsg(String(err));
    }
  }

  async function handleNav(action: "back" | "forward" | "reload" | "home") {
    try {
      await invoke("game_nav", { action });
    } catch (err) {
      setErrorMsg(String(err));
    }
  }

  async function handleOpenExternal() {
    try {
      await invoke("game_open_external");
    } catch (err) {
      setErrorMsg(String(err));
    }
  }

  async function handleSyncScreen() {
    try {
      await invoke("game_read_screen");
    } catch {
      // ignora se ainda estiver no lobby
    }
  }

  async function handleTogglePassiveReader(enabled: boolean) {
    try {
      const next = await invoke<boolean>("set_passive_reader", { enabled });
      setPassiveReader(next);
    } catch {
      // ignora
    }
  }

  async function handleInstallUpdate() {
    if (!pendingUpdate || updating) return;
    setUpdating(true);
    try {
      await pendingUpdate.downloadAndInstall();
      await relaunch();
    } catch (err) {
      setUpdating(false);
      setErrorMsg(`Falha ao atualizar: ${String(err)}`);
    }
  }

  const hostLabel = formatHost(gameUrl);

  return (
    <div className="h-screen w-screen flex flex-col bg-[#070B16] text-slate-100 overflow-hidden select-none">
      {/* Barra superior */}
      <header className="h-12 shrink-0 px-3.5 border-b border-amber-500/15 bg-[#090F1F] flex items-center justify-between gap-3">
        {/* Marca */}
        <div className="flex items-center gap-2.5 shrink-0">
          <OracleEmblem className="w-7 h-7" />
          <div className="leading-none">
            <div className="font-[var(--font-display)] text-sm font-bold tracking-wider text-amber-200">
              IKARIAM ORACLE
            </div>
            <div className="text-[10px] text-slate-400 tracking-wide">
              v0.5.0 · Ikariam v17.7.0
            </div>
          </div>
        </div>

        {/* Navegação principal com indicador animado */}
        <nav className="flex items-center gap-1 p-1 rounded-xl bg-[#060913] border border-white/5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active ? "text-amber-100" : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="active-nav-pill"
                    className="absolute inset-0 rounded-lg bg-gradient-to-b from-amber-500/20 to-amber-600/10 border border-amber-400/35 shadow-[0_0_16px_rgba(212,168,79,0.12)]"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Controles à direita */}
        <div className="flex items-center gap-1.5 shrink-0">
          {pendingUpdate && (
            <button
              type="button"
              disabled={updating}
              onClick={() => void handleInstallUpdate()}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/40 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{updating ? "Atualizando..." : `Atualizar v${pendingUpdate.version}`}</span>
            </button>
          )}
          {activeTab === "jogar" && gameOpened && (
            <div className="flex items-center gap-0.5 mr-1 px-1 py-0.5 rounded-lg bg-[#060913] border border-white/8">
              <button
                type="button"
                title="Voltar"
                onClick={() => void handleNav("back")}
                className="p-1.5 rounded-md text-slate-300 hover:text-amber-200 hover:bg-white/5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Avançar"
                onClick={() => void handleNav("forward")}
                className="p-1.5 rounded-md text-slate-300 hover:text-amber-200 hover:bg-white/5 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Recarregar"
                onClick={() => void handleNav("reload")}
                className="p-1.5 rounded-md text-slate-300 hover:text-amber-200 hover:bg-white/5 cursor-pointer"
              >
                <RotateCw className={`w-3.5 h-3.5 ${gameLoading ? "animate-spin text-amber-300" : ""}`} />
              </button>
              <button
                type="button"
                title="Ir para o Lobby"
                onClick={() => void handleNav("home")}
                className="p-1.5 rounded-md text-slate-300 hover:text-amber-200 hover:bg-white/5 cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            title="Abrir no navegador padrão do Windows"
            onClick={() => void handleOpenExternal()}
            className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-amber-200 bg-white/5 hover:bg-white/10 border border-white/8 flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Abrir fora</span>
          </button>

          {activeTab === "jogar" && (
            <button
              type="button"
              onClick={() => setSideOpen((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-colors cursor-pointer ${
                sideOpen
                  ? "bg-amber-500/15 text-amber-200 border-amber-400/35"
                  : "bg-white/5 text-slate-300 border-white/10 hover:text-amber-200"
              }`}
            >
              {sideOpen ? (
                <PanelRightClose className="w-3.5 h-3.5" />
              ) : (
                <PanelRightOpen className="w-3.5 h-3.5" />
              )}
              <span>Painel</span>
            </button>
          )}
        </div>
      </header>

      {/* Área principal */}
      <main className="flex-1 min-h-0 flex relative overflow-hidden">
        {activeTab === "jogar" ? (
          <div className="flex-1 min-w-0 h-full flex">
            {/* Coluna do jogo */}
            <div className="flex-1 min-w-0 h-full flex flex-col">
              {/* Faixa discreta com domínio real e status de carregamento */}
              <div className="h-8 shrink-0 px-3 bg-[#080D1B] border-b border-white/5 flex items-center justify-between gap-3 text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="font-mono text-slate-200 truncate">{hostLabel}</span>
                  <span className="text-slate-500 hidden sm:inline">·</span>
                  <span className="text-slate-400 truncate hidden sm:inline">{gameTitle}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0 text-slate-400">
                  {gameLoading && (
                    <span className="text-amber-300 animate-pulse">Carregando...</span>
                  )}
                  {gameOpened && (
                    <button
                      type="button"
                      onClick={() => void handleSyncScreen()}
                      title="Ler recursos e edifícios visíveis na tela atual"
                      className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-[10px] font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <Eye className="w-3 h-3" />
                      Ler tela
                    </button>
                  )}
                  <span className="hidden md:inline text-[10px] text-slate-500">
                    Site oficial · sem automação
                  </span>
                </div>
              </div>

              {/* Retângulo onde a webview `game` é encaixada */}
              <div
                ref={gameHostRef}
                className="flex-1 min-h-0 relative bg-[#070B16] flex items-center justify-center p-6"
              >
                {!gameOpened && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.25 }}
                    className="max-w-lg w-full rounded-2xl border border-amber-500/25 bg-gradient-to-b from-[#0E162B] to-[#080D1B] p-7 shadow-2xl shadow-black/60 text-center space-y-5"
                  >
                    <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-center">
                      <OracleEmblem className="w-9 h-9" />
                    </div>

                    <div className="space-y-1.5">
                      <h1 className="font-[var(--font-display)] text-2xl font-bold text-amber-100 tracking-wide">
                        Entrar no Ikariam
                      </h1>
                      <p className="text-sm text-slate-300 leading-relaxed">
                        Este botão abre o lobby oficial da Gameforge aqui dentro,
                        num perfil isolado do Edge (WebView2). Você faz login
                        normalmente — nenhuma senha passa pelo Oracle.
                      </p>
                    </div>

                    {errorMsg && (
                      <div className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs text-rose-200 text-left">
                        {errorMsg}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleOpenGame()}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-[#070B16] font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
                      >
                        Abrir Lobby Oficial
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleOpenExternal()}
                        className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-sm font-medium transition-colors cursor-pointer"
                      >
                        Abrir no navegador
                      </button>
                    </div>

                    <div className="pt-2 border-t border-white/5 flex items-center justify-center gap-2 text-[11px] text-slate-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        https://lobby.ikariam.gameforge.com/pt_BR/
                      </span>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Painel lateral recolhível */}
            {sideOpen && (
              <SidePanel
                gameOpened={gameOpened}
                currentHost={hostLabel}
                lastSnapshot={lastSnapshot}
                cities={cities}
                account={account}
                onSyncNow={() => void handleSyncScreen()}
              />
            )}
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {activeTab === "imperio" ? (
              <EmpireView key="imperio" />
            ) : activeTab === "economia" ? (
              <EconomyView key="economia" />
            ) : activeTab === "simulador" ? (
              <BattleLabView key="simulador" />
            ) : activeTab === "diario" ? (
              <DiaryView key="diario" />
            ) : (
              <SectionPreview
                key={activeTab}
                tab={activeTab}
                passiveReader={passiveReader}
                onTogglePassiveReader={(v) => void handleTogglePassiveReader(v)}
              />
            )}
          </AnimatePresence>
        )}
      </main>
    </div>
  );
}

export default App;
