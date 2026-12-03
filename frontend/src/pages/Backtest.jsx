import { useEffect, useMemo, useState } from 'react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getBacktestData } from '../services/api';
import '../styles/page-shell.css';

const LABELS = { rf: 'Random Forest', xgb: 'XGBoost', lstm: 'LSTM', stacked: 'Stacked Ensemble' };
const COLORS = { rf: '#3B82F6', xgb: '#F59E0B', lstm: '#8B5CF6', stacked: '#5FA777' };
const usd = (v, d = 2) =>
  `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`;

function Backtest() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);
  const [model, setModel] = useState('stacked');

  useEffect(() => {
    let cancelled = false;
    getBacktestData(days, model)
      .then((res) => {
        if (cancelled) return;
        setRows(res.data.results ? res.data.results : res.data);
      })
      .catch((err) => {
        console.error('Failed to fetch backtest data:', err);
        if (!cancelled) setError('Failed to load backtest data. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [days, model]);

  const changeDays = (v) => { setLoading(true); setError(''); setDays(v); };
  const changeModel = (v) => { setLoading(true); setError(''); setModel(v); };

  const present = Object.keys(COLORS).filter((m) => rows.some((r) => r.model_used === m));

  const chartData = useMemo(() => {
    const byDate = {};
    rows.forEach((r) => {
      if (!byDate[r.date]) byDate[r.date] = { date: r.date, actual: Number(r.actual_price) };
      byDate[r.date][r.model_used] = Number(r.predicted_price);
    });
    return Object.values(byDate).sort((a, b) => a.date.localeCompare(b.date));
  }, [rows]);

  const stats = useMemo(
    () =>
      present.map((m) => {
        const mine = rows.filter((r) => r.model_used === m && r.actual_price != null);
        const abs = mine.map((r) => Math.abs(Number(r.predicted_price) - Number(r.actual_price)));
        const pct = mine.map((r) => (Math.abs(Number(r.predicted_price) - Number(r.actual_price)) / Number(r.actual_price)) * 100);
        const avg = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
        return { model: m, n: mine.length, mae: avg(abs), mape: avg(pct) };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rows]
  );

  const tableRows = [...rows]
    .sort((a, b) => b.date.localeCompare(a.date) || a.model_used.localeCompare(b.model_used))
    .slice(0, 200);

  return (
    <div className="page-shell">
      <div className="bv-pagehead">
        <h1>Backtest</h1>
        <p>What each model predicted for a day versus the price that actually closed. Errors are in USD.</p>
      </div>

      <div className="bv-between">
        <div className="bv-seg" role="group" aria-label="Time range">
          {[7, 30, 90].map((d) => (
            <button key={d} className={days === d ? 'on' : ''} onClick={() => changeDays(d)}>
              {d} days
            </button>
          ))}
        </div>
        <div className="bv-controls">
          <label htmlFor="bt-model" className="bv-muted">Model</label>
          <select id="bt-model" className="bv-select" value={model} onChange={(e) => changeModel(e.target.value)}>
            <option value="stacked">Stacked Ensemble</option>
            <option value="rf">Random Forest</option>
            <option value="xgb">XGBoost</option>
            <option value="lstm">LSTM</option>
            <option value="">All models</option>
          </select>
        </div>
      </div>

      {error && <div className="bv-note error">{error}</div>}
      {loading && <div className="bv-loading">Loading backtest data…</div>}

      {!loading && !error && rows.length === 0 && (
        <div className="bv-note warn">No backtest records for the selected period.</div>
      )}

      {!loading && !error && rows.length > 0 && (
        <>
          <div className="bv-grid">
            {stats.map((s) => (
              <div className="bv-card" key={s.model}>
                <div className="bv-cardtitle">{LABELS[s.model]}</div>
                <div className="bv-big">{usd(s.mae, 0)}</div>
                <p className="bv-muted">Average miss · {s.mape.toFixed(2)}% · {s.n} days</p>
              </div>
            ))}
          </div>

          <div className="bv-card">
            <div className="bv-between">
              <h2>Predicted vs. actual</h2>
              <span className="bv-muted">Daily close (USD)</span>
            </div>
            <div style={{ width: '100%', height: 320 }}>
              <ResponsiveContainer>
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#EEF2F7" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={28}
                         tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis domain={['auto', 'auto']} width={56}
                         tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                         tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip formatter={(v, name) => [usd(v), name]} />
                  <Legend />
                  <Line type="monotone" dataKey="actual" name="Actual" stroke="#0F172A" strokeWidth={2.5} dot={false} />
                  {present.map((m) => (
                    <Line key={m} type="monotone" dataKey={m} name={LABELS[m]} stroke={COLORS[m]}
                          strokeWidth={2} strokeDasharray="5 4" dot={false} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bv-card">
            <div className="bv-between">
              <h2>Daily results</h2>
              <span className="bv-muted">Newest first{rows.length > 200 ? ' (latest 200 rows)' : ''}</span>
            </div>
            <div className="bv-tablewrap">
              <table className="bv-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Model</th>
                    <th className="bv-num">Predicted</th>
                    <th className="bv-num">Actual</th>
                    <th className="bv-num">Error</th>
                    <th className="bv-num">Error %</th>
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((r, i) => {
                    const pred = Number(r.predicted_price);
                    const actual = r.actual_price != null ? Number(r.actual_price) : null;
                    const diff = actual != null ? pred - actual : null;
                    return (
                      <tr key={r.id ?? i}>
                        <td>{r.date}</td>
                        <td><span className="bv-badge">{LABELS[r.model_used] || r.model_used}</span></td>
                        <td className="bv-num">{usd(pred)}</td>
                        <td className="bv-num">{actual != null ? usd(actual) : 'N/A'}</td>
                        <td className="bv-num">{diff != null ? `${diff >= 0 ? '+' : '−'}${usd(Math.abs(diff))}` : 'N/A'}</td>
                        <td className="bv-num">{diff != null ? `${((Math.abs(diff) / actual) * 100).toFixed(2)}%` : 'N/A'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="bv-muted" style={{ marginTop: 12 }}>
              Error = predicted − actual. A positive error means the model guessed too high.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export default Backtest;