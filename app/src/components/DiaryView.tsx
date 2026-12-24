import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { ScrollText, ClipboardPaste, CheckCircle2, Trash2, Sparkles } from "lucide-react";
import {
  SavedPrediction,
  compareLosses,
  parseBattleReportText,
} from "../engines/battleReport";

const PREDICTIONS_KEY = "oracle_predictions_v1";

function loadPredictions(): SavedPrediction[] {
  try {
    const raw = localStorage.getItem(PREDICTIONS_KEY);
    return raw ? (JSON.parse(raw) as SavedPrediction[]) : [];
  } catch {
    return [];
  }
}

export function DiaryView() {
  const [predictions, setPredictions] = useState<SavedPrediction[]>(loadPredictions);
  const [selectedId, setSelectedId] = useState<string | null>(
    () => loadPredictions()[0]?.id ?? null,
  );
  const [reportText, setReportText] = useState("");
  const [sideToCompare, setSideToCompare] = useState<"attacker" | "defender">("attacker");

  useEffect(() => {
    try {
      localStorage.setItem(PREDICTIONS_KEY, JSON.stringify(predictions));
    } catch {
      // ignora
    }
  }, [predictions]);

  const selected = useMemo(
    () => predictions.find((p) => p.id === selectedId) ?? null,
    [predictions, selectedId],
  );

  const parsedObserved = useMemo(
    () => (reportText.trim() ? parseBattleReportText(reportText) : []),
    [reportText],
  );

  const comparison = useMemo(() => {
    if (!selected || parsedObserved.length === 0) return null;
    const predictedMap =
      sideToCompare === "attacker"
        ? selected.attackerPredictedLosses
        : selected.defenderPredictedLosses;
    return compareLosses(predictedMap, parsedObserved);
  }, [selected, parsedObserved, sideToCompare]);

  function loadDemoExample() {
    const demo: SavedPrediction = {
      id: `demo-pred-${Date.now()}`,
      createdAt: new Date().toISOString(),
      mode: "LAND",
      title: "Exemplo DEMO (Doc 06)",
      rulesetId: "ikariam-land-v17-experimental",
      predictedWinner: "Atacante",
      attackerPredictedLosses: {
        hoplite: 120,
        steam_giant: 15,
        swordsman: 80,
        mortar: 8,
      },
      defenderPredictedLosses: {},
    };
    setPredictions((prev) => [demo, ...prev]);
    setSelectedId(demo.id);
    setSideToCompare("attacker");
    setReportText("Hoplita: (-135)\nGigante a Vapor: (-18)\nEspadachim: (-75)\nMorteiro: (-8)");
  }

  function deletePrediction(id: string) {
    setPredictions((prev) => prev.filter((p) => p.id !== id));
    if (selectedId === id) setSelectedId(null);
  }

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
            <ScrollText className="w-5 h-5 text-amber-400" />
            <h1 className="font-[var(--font-display)] text-xl font-bold text-amber-100 tracking-wide">
              Diário de Guerra
            </h1>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
              PREVISTO × REAL
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Salve uma previsão no Simulador, cole o relatório do combate real e veja onde o modelo acertou ou errou.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDemoExample}
          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-purple-200 flex items-center gap-1.5 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-300" />
          Carregar exemplo DEMO
        </button>
      </div>

      <div className="grid lg:grid-cols-[300px_1fr] gap-4">
        {/* Lista de previsões salvas */}
        <div className="rounded-xl bg-[#0C1427] border border-white/8 p-3.5 space-y-2.5">
          <div className="text-xs font-semibold text-slate-200">
            Previsões salvas ({predictions.length})
          </div>
          {predictions.length === 0 ? (
            <p className="text-xs text-slate-400 py-4 text-center">
              Nenhuma previsão salva ainda. Rode uma simulação na aba Simulador e clique em "Salvar no Diário".
            </p>
          ) : (
            <div className="space-y-1.5 max-h-96 overflow-y-auto">
              {predictions.map((p) => (
                <div
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`p-2.5 rounded-lg border cursor-pointer flex items-start justify-between gap-2 ${
                    selectedId === p.id
                      ? "bg-amber-500/12 border-amber-400/35"
                      : "bg-[#070B16]/70 border-white/5 hover:border-white/15"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-100 truncate">{p.title}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {p.mode === "LAND" ? "Terrestre" : "Marítimo"} · {p.predictedWinner}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePrediction(p.id);
                    }}
                    className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Remover"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Colar relatório e comparar */}
        <div className="space-y-4">
          <div className="rounded-xl bg-[#0C1427] border border-white/8 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
                <ClipboardPaste className="w-4 h-4" />
                Colar perdas reais do relatório (Ctrl+V)
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-400">Comparar lado:</span>
                <select
                  value={sideToCompare}
                  onChange={(e) => setSideToCompare(e.target.value as "attacker" | "defender")}
                  className="rounded bg-[#070B16] border border-white/10 px-2 py-1 text-xs text-slate-100"
                >
                  <option value="attacker">Atacante</option>
                  <option value="defender">Defensor</option>
                </select>
              </div>
            </div>

            <textarea
              rows={4}
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              placeholder="Cole aqui as linhas com as perdas do relatório, ex.:&#10;Hoplita: (-135)&#10;Espadachim: (-75)"
              className="w-full rounded-lg bg-[#070B16] border border-white/10 px-3 py-2 text-xs text-slate-200 placeholder:text-slate-500 resize-none font-mono"
            />

            {parsedObserved.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Lido: {parsedObserved.map((o) => `${o.unitName}: ${o.lost}`).join(" · ")}
                </span>
              </div>
            )}
          </div>

          {comparison && (
            <div className="rounded-xl bg-[#0C1427] border border-amber-500/20 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-slate-100">
                  Comparação: {selected?.title}
                </span>
                <span className="font-mono text-amber-300">
                  WAPE:{" "}
                  {comparison.wapePct === null
                    ? "N/A"
                    : `${comparison.wapePct.toFixed(2)}%`}
                </span>
              </div>

              <table className="w-full text-xs text-left">
                <thead className="text-[11px] text-slate-400 border-b border-white/5">
                  <tr>
                    <th className="py-1.5">Unidade</th>
                    <th className="py-1.5 text-right">Previsto (P)</th>
                    <th className="py-1.5 text-right">Real (O)</th>
                    <th className="py-1.5 text-right">Delta (O-P)</th>
                    <th className="py-1.5 text-right">Variação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-200">
                  {comparison.rows.map((r) => (
                    <tr key={r.unitName}>
                      <td className="py-1.5 font-medium">{r.unitName}</td>
                      <td className="py-1.5 text-right tabular-nums">{r.predicted}</td>
                      <td className="py-1.5 text-right tabular-nums">{r.observed}</td>
                      <td
                        className={`py-1.5 text-right tabular-nums ${
                          r.delta > 0
                            ? "text-rose-300"
                            : r.delta < 0
                            ? "text-emerald-300"
                            : "text-slate-400"
                        }`}
                      >
                        {r.delta > 0 ? `+${r.delta}` : r.delta}
                      </td>
                      <td className="py-1.5 text-right tabular-nums text-slate-300">
                        {r.deltaPct === null
                          ? "N/A"
                          : `${r.deltaPct > 0 ? "+" : ""}${r.deltaPct.toFixed(1)}%`}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-[#070B16]/80 font-semibold">
                    <td className="py-2">Total</td>
                    <td className="py-2 text-right tabular-nums">{comparison.totalPredicted}</td>
                    <td className="py-2 text-right tabular-nums">{comparison.totalObserved}</td>
                    <td className="py-2 text-right tabular-nums">
                      {comparison.totalDelta > 0
                        ? `+${comparison.totalDelta}`
                        : comparison.totalDelta}
                    </td>
                    <td className="py-2 text-right tabular-nums text-amber-300">
                      {comparison.wapePct === null
                        ? "N/A"
                        : `WAPE ${comparison.wapePct.toFixed(2)}%`}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
