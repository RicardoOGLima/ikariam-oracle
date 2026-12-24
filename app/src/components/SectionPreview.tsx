import { motion } from "motion/react";
import {
  Landmark,
  Coins,
  Swords,
  ScrollText,
  Settings,
  Lock,
  ShieldCheck,
  Database,
} from "lucide-react";

export type NavTab = "jogar" | "imperio" | "economia" | "simulador" | "diario" | "config";

interface SectionInfo {
  title: string;
  subtitle: string;
  milestone: string;
  icon: typeof Landmark;
  bullets: string[];
}

const SECTIONS: Record<Exclude<NavTab, "jogar">, SectionInfo> = {
  imperio: {
    title: "Visão do Império",
    subtitle: "Suas cidades, estoques, edifícios, guarnição e corrupção em um só lugar.",
    milestone: "Previsto na v0.2 · Império",
    icon: Landmark,
    bullets: [
      "Substitui a planilha do Excel com histórico salvo localmente.",
      "Diferencia sempre dados OBSERVADOS, ESTIMADOS e DESCONHECIDOS.",
      "Alerta de corrupção (Residência do Governador abaixo do Palácio).",
    ],
  },
  economia: {
    title: "Inteligência Econômica",
    subtitle: "Projeção de 24h/7d, cobertura de vinho, cientistas × ouro e planejamento de objetivos.",
    milestone: "Previsto na v0.1 / v0.2",
    icon: Coins,
    bullets: [
      "Calculadoras rápidas de vinho, custo até nível N e navios mercantes.",
      "Planejador de meta: soma recursos faltantes e aponta o recurso gargalo.",
      "Orçamento de manutenção militar: quanto tempo seu ouro aguenta a tropa.",
    ],
  },
  simulador: {
    title: "Simulador de Batalhas",
    subtitle: "Previsão terrestre rodada a rodada com perdas, munição, moral e custo de reposição.",
    milestone: "Previsto na v0.1 · Presente",
    icon: Swords,
    bullets: [
      "Baseado nas tabelas pós-Infinite Horizons (V13/V14+), com premissas visíveis.",
      "Mostra sempre como estimativa experimental — sem falsas promessas.",
      "Calcula quantos recursos e tempo custa repor as perdas previstas.",
    ],
  },
  diario: {
    title: "Diário de Guerra",
    subtitle: "Cole o relatório de combate do jogo e compare o previsto com o que realmente aconteceu.",
    milestone: "Previsto na v0.3 · Diário",
    icon: ScrollText,
    bullets: [
      "Leitura de relatório colado (Ctrl+C / Ctrl+V) com prévia antes de salvar.",
      "Comparativo por unidade e rodada (previsto × real).",
      "Ajuste de hipóteses sem apagar a previsão original.",
    ],
  },
  config: {
    title: "Configurações e Segurança",
    subtitle: "Transparência sobre dados locais, navegador isolado e futuras integrações.",
    milestone: "Ativo desde v0.0",
    icon: Settings,
    bullets: [
      "Perfil do navegador do jogo isolado em AppData\\Local (separado do painel).",
      "Sem coleta automática de tela/DOM até autorização expressa da Gameforge.",
      "Zero envio de dados para nuvem ou IA externa; tudo roda no seu PC.",
    ],
  },
};

export function SectionPreview({
  tab,
  passiveReader,
  onTogglePassiveReader,
}: {
  tab: Exclude<NavTab, "jogar">;
  passiveReader?: boolean;
  onTogglePassiveReader?: (enabled: boolean) => void;
}) {
  const info = SECTIONS[tab];
  const Icon = info.icon;

  return (
    <motion.div
      key={tab}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2 }}
      className="flex-1 h-full overflow-y-auto px-8 py-10 flex items-center justify-center"
    >
      <div className="max-w-2xl w-full rounded-2xl border border-amber-500/20 bg-gradient-to-b from-[#0E162B] to-[#090F1E] p-8 shadow-2xl shadow-black/50 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/12 border border-amber-400/30 flex items-center justify-center text-amber-300">
              <Icon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-[var(--font-display)] text-2xl font-bold text-amber-100 tracking-wide">
                {info.title}
              </h2>
              <p className="text-sm text-slate-400 mt-0.5">{info.subtitle}</p>
            </div>
          </div>

          <span className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/25">
            {info.milestone}
          </span>
        </div>

        <div className="h-px bg-gradient-to-r from-amber-500/30 via-white/10 to-transparent" />

        <ul className="space-y-2.5">
          {info.bullets.map((b) => (
            <li key={b} className="flex items-start gap-2.5 text-sm text-slate-300">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 shrink-0" />
              <span>{b}</span>
            </li>
          ))}
        </ul>

        {tab === "config" && (
          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-xl p-3 bg-[#070B16] border border-white/8 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <ShieldCheck className="w-4 h-4" />
                Navegador isolado
              </div>
              <p className="text-[11px] text-slate-400">
                WebView2 oficial sem scripts nossos injetados.
              </p>
            </div>
            <div className="rounded-xl p-3 bg-[#070B16] border border-white/8 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium text-amber-300">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  Leitor passivo: {passiveReader ? "ON" : "OFF"}
                </span>
                {onTogglePassiveReader && (
                  <button
                    type="button"
                    onClick={() => onTogglePassiveReader(!passiveReader)}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      passiveReader
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {passiveReader ? "Desligar" : "Ligar"}
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Lê apenas recursos e edifícios visíveis no mundo aberto (D-006).
              </p>
            </div>
            <div className="rounded-xl p-3 bg-[#070B16] border border-white/8 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-sky-300">
                <Database className="w-4 h-4" />
                Dados locais
              </div>
              <p className="text-[11px] text-slate-400">
                SQLite local em AppData (a partir da v0.2).
              </p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
