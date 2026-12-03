import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import API from '../services/api';
import '../styles/page-shell.css';

const unwrap = (res) => (res.data.results ? res.data.results : res.data);
const usd = (v, d = 2) =>
  `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d })}`;
const num = (v, d = 2) => (v != null ? Number(v).toFixed(d) : 'N/A');

const sentimentColor = (c) => {
  const l = (c || '').toLowerCase();
  if (l.includes('extreme fear')) return '#DC2626';
  if (l.includes('fear')) return '#EA580C';
  if (l.includes('neutral')) return '#CA8A04';
  return '#16A34A';
};

const rsiLabel = (v) => {
  if (v == null) return null;
  if (v < 30) return { text: 'Oversold', cls: 'warn' };
  if (v > 70) return { text: 'Overbought', cls: 'warn' };
  return { text: 'Neutral', cls: '' };
};

function Dashboard() {
  const [series, setSeries] = useState([]);
  const [indicators, setIndicators] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [sentiment, setSentiment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([
      API.get('price/', { params: { days: 90 } }),
      API.get('features/', { params: { page_size: 5 } }),
      API.get('predict/'),
      API.get('sentiment/'),
    ])
      .then(([priceRes, featureRes, predictRes, sentimentRes]) => {
        if (cancelled) return;
        if (priceRes.status === 'fulfilled') {
          const rows = [...unwrap(priceRes.value)].sort((a, b) => a.date.localeCompare(b.date));
          setSeries(rows.map((r) => ({ date: r.date, close: Number(r.close) })));
        }
        if (featureRes.status === 'fulfilled') setIndicators(unwrap(featureRes.value));
        if (predictRes.status === 'fulfilled') setPrediction(predictRes.value.data);
        if (sentimentRes.status === 'fulfilled') setSentiment(sentimentRes.value.data);
        if ([priceRes, featureRes, predictRes, sentimentRes].every((r) => r.status === 'rejected')) {
          setError('Cannot reach the server. Is the backend running?');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const latest = series[series.length - 1];
  const prev = series[series.length - 2];
  const change = latest && prev ? ((latest.close - prev.close) / prev.close) * 100 : null;
  const predChange = prediction
    ? ((prediction.predicted_price - prediction.current_close) / prediction.current_close) * 100
    : null;
  const fng = sentiment ? Number(sentiment.value) : null;

  return (
    <div className="page-shell">
      <div className="bv-pagehead">
        <h1>Market Overview</h1>
        <p>Daily Bitcoin data, the latest next-day prediction and market sentiment. All prices are in USD.</p>
      </div>

      {error && <div className="bv-note error">{error}</div>}
      {loading && <div className="bv-loading">Loading market data…</div>}

      {!loading && (
        <>
          {prediction?.stale && (
            <div className="bv-note warn">
              The prediction is out of date. Run <code>python manage.py daily_update</code> to refresh it.
            </div>
          )}

          <div className="bv-grid">
            <div className="bv-card">
              <div className="bv-cardtitle">Latest close</div>
              <div className="bv-big">{latest ? usd(latest.close) : 'N/A'}</div>
              {change != null && (
                <span className={`bv-badge ${change >= 0 ? 'good' : 'bad'}`}>
                  {change >= 0 ? '▲' : '▼'} {Math.abs(change).toFixed(2)}% vs. previous day
                </span>
              )}
              {latest && <p className="bv-muted">As of {latest.date}</p>}
            </div>

            <div className="bv-card">
              <div className="bv-cardtitle">Next-day prediction</div>
              {prediction ? (
                <>
                  <div className="bv-big">{usd(prediction.predicted_price)}</div>
                  <span className="bv-badge">
                    {predChange >= 0 ? '▲' : '▼'} {Math.abs(predChange).toFixed(2)}% expected
                  </span>
                  <p className="bv-muted">
                    80% range {usd(prediction.lower_price, 0)} – {usd(prediction.upper_price, 0)}
                  </p>
                  <p className="bv-muted">
                    {prediction.models?.stacked?.label || 'Stacked Ensemble'} · for {prediction.date}
                  </p>
                  <Link to="/prediction" style={{ color: '#15803D', fontWeight: 600, fontSize: '.88rem' }}>
                    See all models →
                  </Link>
                </>
              ) : (
                <p className="bv-muted">No prediction available yet.</p>
              )}
            </div>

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
                    <span style={{ width: `${fng}%`, background: sentimentColor(sentiment.value_classification) }} />
                  </div>
                </>
              ) : (
                <p className="bv-muted">Sentiment is temporarily unavailable.</p>
              )}
            </div>
          </div>

          <div className="bv-card">
            <div className="bv-between">
              <h2>Price, last 90 days</h2>
              <span className="bv-muted">Daily close (USD)</span>
            </div>
            {series.length > 1 ? (
              <div style={{ width: '100%', height: 280 }}>
                <ResponsiveContainer>
                  <AreaChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="dashFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#5FA777" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#5FA777" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="#EEF2F7" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={(d) => d.slice(5)} minTickGap={32}
                           tick={{ fontSize: 12, fill: '#64748B' }} />
                    <YAxis domain={['auto', 'auto']} width={56}
                           tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
                           tick={{ fontSize: 12, fill: '#64748B' }} />
                    <Tooltip formatter={(v) => [usd(v), 'Close']} />
                    <Area type="monotone" dataKey="close" stroke="#5FA777" strokeWidth={2.5} fill="url(#dashFill)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="bv-muted">No price history available.</p>
            )}
          </div>

          <div className="bv-card">
            <div className="bv-between">
              <h2>Technical indicators</h2>
              <span className="bv-muted">Latest 5 days</span>
            </div>
            {indicators.length > 0 ? (
              <div className="bv-tablewrap">
                <table className="bv-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th className="bv-num">RSI (14)</th>
                      <th>Reading</th>
                      <th className="bv-num">MACD</th>
                      <th className="bv-num">MA 20</th>
                    </tr>
                  </thead>
                  <tbody>
                    {indicators.map((ind) => {
                      const label = rsiLabel(ind.rsi_14);
                      return (
                        <tr key={ind.id ?? ind.date}>
                          <td>{ind.date}</td>
                          <td className="bv-num">{num(ind.rsi_14)}</td>
                          <td>{label && <span className={`bv-badge ${label.cls}`}>{label.text}</span>}</td>
                          <td className="bv-num">{num(ind.macd)}</td>
                          <td className="bv-num">{ind.ma_20 != null ? usd(ind.ma_20, 0) : 'N/A'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="bv-muted">No indicator data returned.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Dashboard;