import { useEffect, useState } from "react";
import API from "../../services/api";
import "../../styles/page-shell.css";

const CODES = ["stacked", "xgb", "lstm", "rf"];

function PredictionInsights() {
  const [pred, setPred] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [sentiment, setSentiment] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([API.get("predict/"), API.get("compare/"), API.get("sentiment/")])
      .then(([p, c, s]) => {
        if (cancelled) return;
        if (p.status === "fulfilled") setPred(p.value.data);
        if (c.status === "fulfilled") setMetrics(c.value.data.results ?? c.value.data);
        if (s.status === "fulfilled") setSentiment(s.value.data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const cards = [];

  if (pred?.models) {
    const close = Number(pred.current_close);
    const present = CODES.filter((c) => pred.models[c]);
    const up = present.filter((c) => pred.models[c].predicted_price > close).length;
    cards.push({
      title: "Model agreement",
      tone: up === 0 || up === present.length ? "good" : "warn",
      text:
        up === present.length || up === 0
          ? `All ${present.length} models point ${up === 0 ? "down" : "up"} for ${pred.date}.`
          : `${up} of ${present.length} models expect a rise for ${pred.date}, so the models disagree.`,
    });

    const move = Math.abs(((pred.predicted_price - close) / close) * 100);
    const half = ((pred.upper_price - pred.lower_price) / 2 / close) * 100;
    cards.push({
      title: "Size of the expected move",
      tone: move < half * 0.25 ? "warn" : "good",
      text: `The stacked model expects a ${move.toFixed(2)}% move, while the 80% range spans about ±${half.toFixed(1)}%. ${
        move < half * 0.25 ? "The move is small next to the uncertainty." : "The move is noticeable next to the uncertainty."
      }`,
    });
  }

  const base = metrics.find((m) => m.is_baseline);
  const stacked = metrics.find((m) => m.model_name === "stacked");
  if (base && stacked) {
    const diff = ((stacked.rmse - base.rmse) / base.rmse) * 100;
    cards.push({
      title: "Versus the baseline",
      tone: diff < 0 ? "good" : "warn",
      text:
        diff < 0
          ? `On the test period the stacked model's RMSE is ${Math.abs(diff).toFixed(2)}% lower than "tomorrow = today".`
          : `On the test period the stacked model's RMSE is ${diff.toFixed(2)}% higher than "tomorrow = today", so it does not beat the simple baseline.`,
    });
  }

  if (sentiment) {
    cards.push({
      title: "Market sentiment",
      tone: "",
      text: `The Fear & Greed Index reads ${sentiment.value} (${sentiment.value_classification}). It is shown for context and is not a prediction.`,
    });
  }

  return (
    <section className="page-shell tight">
      <div className="bv-pagehead">
        <h2>What the numbers say</h2>
        <p>Plain-language readings generated from the live prediction and the latest evaluation.</p>
      </div>

      {loading && <div className="bv-loading">Loading insights…</div>}
      {!loading && cards.length === 0 && <div className="bv-note warn">No insights available yet.</div>}

      {!loading && cards.length > 0 && (
        <div className="bv-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
          {cards.map((c) => (
            <div className="bv-card" key={c.title}>
              <span className={`bv-badge ${c.tone}`}>{c.title}</span>
              <p style={{ marginTop: 12, lineHeight: 1.55 }}>{c.text}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default PredictionInsights;