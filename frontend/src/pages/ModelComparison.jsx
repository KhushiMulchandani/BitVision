import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { getModelComparison } from '../services/api';
import '../styles/page-shell.css';

const fmt = (v, d = 2) => (v != null ? Number(v).toFixed(d) : 'N/A');

function ModelComparison() {
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getModelComparison()
      .then((res) => {
        if (cancelled) return;
        setMetrics(res.data.results ? res.data.results : res.data);
      })
      .catch((err) => {
        console.error('Failed to fetch model metrics:', err);
        if (!cancelled) setError('Failed to load comparison metrics. Please try again.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const baseline = metrics.find((m) => m.is_baseline);
  const models = metrics.filter((m) => !m.is_baseline);
  const best = models.length ? models.reduce((a, b) => (a.rmse <= b.rmse ? a : b)) : null;
  const beating = baseline ? models.filter((m) => m.rmse < baseline.rmse) : [];
  const chartData = baseline
    ? models.map((m) => ({ name: m.label, diff: ((m.rmse - baseline.rmse) / baseline.rmse) * 100 }))
    : [];
  const dirs = models.map((m) => Number(m.directional_accuracy));
  const evaluated = metrics[0]?.evaluated_at;

  return (
    <div className="page-shell">
      <div className="bv-pagehead">
        <h1>Model Comparison</h1>
        <p>
          Every model is scored on the same held-out test period and compared with a naive baseline that
          simply predicts tomorrow's price equals today's.
          {evaluated ? ` Last evaluated ${new Date(evaluated).toLocaleDateString()}.` : ''}
        </p>
      </div>

      {error && <div className="bv-note error">{error}</div>}
      {loading && <div className="bv-loading">Loading model metrics…</div>}
      {!loading && !error && metrics.length === 0 && (
        <div className="bv-note warn">No metrics yet. Run <code>python manage.py retrain</code>.</div>
      )}

      {!loading && !error && metrics.length > 0 && (
        <>
          {baseline && best && (
            <div className={`bv-note${beating.length ? '' : ' warn'}`}>
              {beating.length === 0 ? (
                <>
                  <strong>No model beat the baseline.</strong> The best model, {best.label}, has an RMSE{' '}
                  {(((best.rmse - baseline.rmse) / baseline.rmse) * 100).toFixed(2)}% higher than "tomorrow =
                  today". Directional accuracy ranges from {Math.min(...dirs).toFixed(1)}% to{' '}
                  {Math.max(...dirs).toFixed(1)}%, close to a coin flip (50%). Daily Bitcoin moves are very hard
                  to predict, and this result is reported as it is.
                </>
              ) : (
                <>
                  <strong>{beating.length} of {models.length} models beat the baseline on RMSE.</strong>{' '}
                  Best: {best.label}.
                </>
              )}
            </div>
          )}

          <div className="bv-card">
            <div className="bv-between">
              <h2>Error vs. baseline</h2>
              <span className="bv-muted">RMSE difference, % (below 0 is better than the baseline)</span>
            </div>
            <div style={{ width: '100%', height: 260 }}>
              <ResponsiveContainer>
                <BarChart data={chartData} margin={{ top: 16, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#EEF2F7" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis width={52} tickFormatter={(v) => `${v.toFixed(1)}%`} tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip formatter={(v) => [`${Number(v).toFixed(2)}%`, 'vs. baseline']} />
                  <ReferenceLine y={0} stroke="#0F172A" label={{ value: 'Baseline', position: 'insideTopRight', fontSize: 12 }} />
                  <Bar dataKey="diff" radius={[6, 6, 0, 0]}>
                    {chartData.map((d) => (
                      <Cell key={d.name} fill={d.diff < 0 ? '#16A34A' : '#F59E0B'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bv-card">
            <div className="bv-between"><h2>All metrics</h2></div>
            <div className="bv-tablewrap">
              <table className="bv-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th className="bv-num">RMSE ($)</th>
                    <th className="bv-num">MAE ($)</th>
                    <th className="bv-num">MAPE (%)</th>
                    <th className="bv-num">Direction (%)</th>
                  </tr>
                </thead>
                <tbody>
                  {metrics.map((m) => (
                    <tr key={m.id ?? m.model_name} className={m.is_baseline ? 'base' : ''}>
                      <td>
                        <strong>{m.label || m.model_name}</strong>{' '}
                        {m.is_baseline && <span className="bv-badge">Baseline</span>}
                        {best && m.model_name === best.model_name && <span className="bv-badge good">Best model</span>}
                      </td>
                      <td className="bv-num">{fmt(m.rmse)}</td>
                      <td className="bv-num">{fmt(m.mae)}</td>
                      <td className="bv-num">{fmt(m.mape)}</td>
                      <td className="bv-num">{fmt(m.directional_accuracy)}{m.is_baseline ? ' *' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="bv-muted" style={{ marginTop: 12 }}>
              * For the baseline this is the share of up-days, not a model's call.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

export default ModelComparison;