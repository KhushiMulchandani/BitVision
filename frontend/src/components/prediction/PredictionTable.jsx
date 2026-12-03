import { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "../../styles/page-shell.css";

const usd = (v) =>
  `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const previousDay = (date) => {
  const d = new Date(`${date.slice(0, 10)}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

function PredictionTable() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    API.get("backtest/", { params: { days: 30, model: "stacked", page_size: 1000 } })
      .then((res) => {
        if (!cancelled) setRows(res.data.results ?? res.data);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load past predictions.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

    const { table, hits, counted } = useMemo(() => {
    const asc = [...rows].sort((a, b) => a.date.localeCompare(b.date));
    const actualByDate = new Map(
      asc.map((r) => [r.date.slice(0, 10), Number(r.actual_price)])
    );
    const withDir = asc.map((r) => {
      const prev = actualByDate.get(previousDay(r.date)) ?? null;
      const pred = Number(r.predicted_price);
      const actual = Number(r.actual_price);
      const hit = prev != null ? pred > prev === actual > prev : null;
      return { ...r, pred, actual, err: pred - actual, hit };
    });
    const known = withDir.filter((r) => r.hit !== null);
    return {
      table: [...withDir].reverse().slice(0, 10),
      hits: known.filter((r) => r.hit).length,
      counted: known.length,
    };
  }, [rows]);
  return (
    <section className="page-shell tight">
      <div className="bv-pagehead">
        <h2>Recent forecasts</h2>
        <p>
          The stacked model's latest predictions compared with what Bitcoin actually closed at.
          {counted > 0 && ` It called the direction correctly on ${hits} of ${counted} days (${((hits / counted) * 100).toFixed(0)}%).`}
        </p>
      </div>

      {error && <div className="bv-note error">{error}</div>}
      {loading && <div className="bv-loading">Loading past predictions…</div>}
      {!loading && !error && table.length === 0 && (
        <div className="bv-note warn">No completed predictions yet.</div>
      )}

      {!loading && table.length > 0 && (
        <div className="bv-card">
          <div className="bv-tablewrap">
            <table className="bv-table">
              <thead>
                <tr>
                  <th>For date</th>
                  <th className="bv-num">Predicted</th>
                  <th className="bv-num">Actual</th>
                  <th className="bv-num">Error</th>
                  <th className="bv-num">Error %</th>
                  <th>Direction</th>
                </tr>
              </thead>
              <tbody>
                {table.map((r) => (
                  <tr key={r.id ?? r.date}>
                    <td>{r.date}</td>
                    <td className="bv-num">{usd(r.pred)}</td>
                    <td className="bv-num">{usd(r.actual)}</td>
                    <td className="bv-num">{r.err >= 0 ? "+" : "−"}{usd(Math.abs(r.err))}</td>
                    <td className="bv-num">{((Math.abs(r.err) / r.actual) * 100).toFixed(2)}%</td>
                    <td>
                      {r.hit === null ? (
                        <span className="bv-muted">n/a</span>
                      ) : (
                        <span className={`bv-badge ${r.hit ? "good" : "bad"}`}>{r.hit ? "Correct" : "Missed"}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bv-muted" style={{ marginTop: 12 }}>
            Error = predicted − actual. Direction compares each prediction with the previous day's close.
          </p>
        </div>
      )}
    </section>
  );
}

export default PredictionTable;