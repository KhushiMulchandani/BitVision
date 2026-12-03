import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import API from "../../services/api";
import "../../styles/page-shell.css";

const usd = (v, d = 2) =>
  `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const compact = (v) =>
  Number(v).toLocaleString(undefined, { notation: "compact", maximumFractionDigits: 2 });

const sentimentColor = (c) => {
  const l = (c || "").toLowerCase();
  if (l.includes("extreme fear")) return "#DC2626";
  if (l.includes("fear")) return "#EA580C";
  if (l.includes("neutral")) return "#CA8A04";
  return "#16A34A";
};

function MarketOverview() {
  const [rows, setRows] = useState([]);
  const [sentiment, setSentiment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([API.get("price/", { params: { days: 30 } }), API.get("sentiment/")])
      .then(([priceRes, sentRes]) => {
        if (cancelled) return;
        if (priceRes.status === "fulfilled") {
          const data = priceRes.value.data.results ?? priceRes.value.data;
          setRows([...data].sort((a, b) => a.date.localeCompare(b.date)));
        } else {
          setError("Could not load price history.");
        }
        if (sentRes.status === "fulfilled") setSentiment(sentRes.value.data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(() => {
    if (rows.length < 2) return null;
    const closes = rows.map((r) => Number(r.close));
    const first = closes[0];
    const last = closes[closes.length - 1];
    const returns = closes.slice(1).map((c, i) => (c - closes[i]) / closes[i]);
    const mean = returns.reduce((s, v) => s + v, 0) / returns.length;
    const vol = Math.sqrt(returns.reduce((s, v) => s + (v - mean) ** 2, 0) / returns.length) * 100;
    return {
      last,
      change: ((last - first) / first) * 100,
      high: Math.max(...rows.map((r) => Number(r.high))),
      low: Math.min(...rows.map((r) => Number(r.low))),
      volume: rows.reduce((s, r) => s + Number(r.volume), 0) / rows.length,
      vol,
      series: rows.map((r) => ({ date: r.date, close: Number(r.close) })),
    };
  }, [rows]);

  return (
    <section className="page-shell tight">
      <div className="bv-pagehead">
        <h2>Market overview</h2>
        <p>The last 30 days of daily Bitcoin prices. All values are in USD.</p>
      </div>

      {error && <div className="bv-note error">{error}</div>}
      {loading && <div className="bv-loading">Loading market data…</div>}

      {!loading && stats && (
        <div className="bv-split">
          <div className="bv-card">
            <div className="bv-between">
              <div>
                <div className="bv-cardtitle">Bitcoin (BTC)</div>
                <div className="bv-big">{usd(stats.last)}</div>
              </div>
              <span className={`bv-badge ${stats.change >= 0 ? "good" : "bad"}`}>
                {stats.change >= 0 ? "▲" : "▼"} {Math.abs(stats.change).toFixed(2)}% over 30 days
              </span>
            </div>
            <div style={{ width: "100%", height: 260 }}>
              <ResponsiveContainer>
                <AreaChart data={stats.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="moFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5FA777" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#5FA777" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#EEF2F7" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={28}
                         tick={{ fontSize: 12, fill: "#64748B" }} />
                  <YAxis domain={["auto", "auto"]} width={56}
                         tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                         tick={{ fontSize: 12, fill: "#64748B" }} />
                  <Tooltip formatter={(v) => [usd(v), "Close"]} />
                  <Area type="monotone" dataKey="close" stroke="#5FA777" strokeWidth={2.5} fill="url(#moFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div style={{ marginTop: 8 }}>
              <div className="bv-stat"><span>30-day high</span><strong>{usd(stats.high, 0)}</strong></div>
              <div className="bv-stat"><span>30-day low</span><strong>{usd(stats.low, 0)}</strong></div>
              <div className="bv-stat"><span>Average daily volume</span><strong>${compact(stats.volume)}</strong></div>
            </div>
          </div>

          <div className="bv-stack">
            <div className="bv-card">
              <div className="bv-cardtitle">Fear &amp; Greed</div>
              {sentiment ? (
                <>
                  <div className="bv-big" style={{ color: sentimentColor(sentiment.value_classification) }}>
                    {sentiment.value}<span className="bv-muted"> / 100</span>
                  </div>
                  <strong style={{ color: sentimentColor(sentiment.value_classification) }}>
                    {sentiment.value_classification}
                  </strong>
                  <div className="bv-bar">
                    <span style={{ width: `${Number(sentiment.value)}%`, background: sentimentColor(sentiment.value_classification) }} />
                  </div>
                </>
              ) : (
                <p className="bv-muted">Sentiment is temporarily unavailable.</p>
              )}
            </div>
            <div className="bv-card">
              <div className="bv-cardtitle">30-day change</div>
              <div className={`bv-big ${stats.change >= 0 ? "bv-up" : "bv-down"}`}>
                {stats.change >= 0 ? "+" : "−"}{Math.abs(stats.change).toFixed(2)}%
              </div>
              <p className="bv-muted">First close to latest close in the window.</p>
            </div>
            <div className="bv-card">
              <div className="bv-cardtitle">Daily volatility</div>
              <div className="bv-big">{stats.vol.toFixed(2)}%</div>
              <p className="bv-muted">Standard deviation of daily returns over 30 days.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default MarketOverview;