import { useEffect, useState } from 'react';
import API from '../services/api';
import '../styles/page-shell.css';

const usd = (v) =>
  `$${Number(v ?? 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const signed = (v) => `${v >= 0 ? '+' : '−'}${usd(Math.abs(v))}`;

function Portfolio() {
  const [portfolio, setPortfolio] = useState(null);
  const [trades, setTrades] = useState([]);
  const [amount, setAmount] = useState('');
  const [action, setAction] = useState('buy');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    let cancelled = false;
    Promise.allSettled([API.get('portfolio/'), API.get('trades/', { params: { page_size: 20 } })])
      .then(([p, t]) => {
        if (cancelled) return;
        if (p.status === 'fulfilled') {
          setPortfolio(p.value.data);
        } else {
          setMessage({
            text: p.reason?.response?.status === 401
              ? 'Please log in to use paper trading.'
              : 'Failed to load your portfolio.',
            type: 'error',
          });
        }
        if (t.status === 'fulfilled') setTrades(t.value.data.results ?? t.value.data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const price = Number(portfolio?.latest_price ?? 0);
  const cash = Number(portfolio?.cash_balance ?? 0);
  const holdingsValue = Number(portfolio?.holdings_value ?? 0);
  const pl = Number(portfolio?.profit_loss ?? 0);
  const amountNum = Number(amount);
  const estimateBtc = price > 0 && amountNum > 0 ? amountNum / price : 0;

  const chips =
    action === 'buy'
      ? [
          { label: '$100', value: 100 },
          { label: '$500', value: 500 },
          { label: '$1,000', value: 1000 },
          { label: 'All cash', value: Math.floor(cash * 100) / 100 },
        ]
      : [
          { label: '25%', value: Math.floor(holdingsValue * 25) / 100 },
          { label: '50%', value: Math.floor(holdingsValue * 50) / 100 },
          { label: 'All', value: Math.floor(holdingsValue * 100) / 100 },
        ];

  const handleTrade = async (e) => {
    e.preventDefault();
    if (!amount || amountNum <= 0) {
      setMessage({ text: 'Enter an amount greater than zero.', type: 'error' });
      return;
    }
    setSubmitting(true);
    setMessage({ text: '', type: '' });
    try {
      const res = await API.post('portfolio/', { action, amount_usd: amountNum });
      setPortfolio(res.data);
      if (res.data.trade) setTrades((prev) => [res.data.trade, ...prev]);
      setAmount('');
      setMessage({ text: `${action === 'buy' ? 'Bought' : 'Sold'} successfully.`, type: 'success' });
    } catch (err) {
      const data = err.response?.data;
      setMessage({
        text: data?.error || (data?.details && Object.values(data.details).join(' ')) || 'Trade failed.',
        type: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const accent = action === 'buy' ? '#16A34A' : '#DC2626';

  return (
    <div className="page-shell" style={{ maxWidth: 980 }}>
      <div className="bv-pagehead">
        <h1>Paper Trading</h1>
        <p>Practise with a virtual $10,000. Orders fill at the latest daily close, and no real money is involved.</p>
      </div>

      {loading && <div className="bv-loading">Loading your portfolio…</div>}
      {!loading && !portfolio && message.text && <div className="bv-note error">{message.text}</div>}

      {!loading && portfolio && (
        <>
          <div className="bv-grid">
            <div className="bv-card">
              <div className="bv-cardtitle">Cash</div>
              <div className="bv-big">{usd(cash)}</div>
              <p className="bv-muted">Available to buy</p>
            </div>
            <div className="bv-card">
              <div className="bv-cardtitle">Bitcoin held</div>
              <div className="bv-big">{Number(portfolio.btc_holdings ?? 0).toFixed(6)}</div>
              <p className="bv-muted">≈ {usd(holdingsValue)} at {usd(price)}</p>
            </div>
            <div className="bv-card">
              <div className="bv-cardtitle">Total value</div>
              <div className="bv-big">{usd(portfolio.total_value)}</div>
              <span className={`bv-badge ${pl >= 0 ? 'good' : 'bad'}`}>
                {signed(pl)} vs. {usd(portfolio.starting_balance)} start
              </span>
            </div>
          </div>

          <div className="bv-split">
            <div className="bv-card">
              <h2 style={{ marginBottom: 14 }}>Place an order</h2>

              {message.text && (
                <div className={`bv-note${message.type === 'error' ? ' error' : ''}`}>{message.text}</div>
              )}

              <form onSubmit={handleTrade}>
                <div className="bv-seg wide" role="group" aria-label="Order type">
                  <button type="button" className={`buy${action === 'buy' ? ' on' : ''}`}
                          onClick={() => setAction('buy')}>Buy</button>
                  <button type="button" className={`sell${action === 'sell' ? ' on' : ''}`}
                          onClick={() => setAction('sell')}>Sell</button>
                </div>

                <label htmlFor="trade-amount" style={{ display: 'block', margin: '18px 0 6px', fontWeight: 600 }}>
                  Amount (USD)
                </label>
                <input id="trade-amount" className="bv-field" type="number" min="0.01" step="0.01"
                       placeholder="e.g. 500" value={amount} onChange={(e) => setAmount(e.target.value)} />

                <div className="bv-chips">
                  {chips.map((c) => (
                    <button type="button" key={c.label} className="bv-chip"
                            onClick={() => setAmount(c.value > 0 ? String(c.value) : '')}>
                      {c.label}
                    </button>
                  ))}
                </div>

                <p className="bv-muted" style={{ marginTop: 14 }}>
                  {estimateBtc > 0
                    ? `About ${estimateBtc.toFixed(6)} BTC at ${usd(price)}`
                    : `Price used: latest daily close, ${usd(price)}`}
                </p>

                <button className="bv-submit" type="submit" disabled={submitting} style={{ background: accent }}>
                  {submitting ? 'Placing order…' : `${action === 'buy' ? 'Buy' : 'Sell'} Bitcoin`}
                </button>
              </form>
            </div>

            <div className="bv-card">
              <h2 style={{ marginBottom: 14 }}>Wallet summary</h2>
              <div className="bv-stat"><span>Starting balance</span><strong>{usd(portfolio.starting_balance)}</strong></div>
              <div className="bv-stat"><span>Holdings value</span><strong>{usd(holdingsValue)}</strong></div>
              <div className="bv-stat"><span>Cash</span><strong>{usd(cash)}</strong></div>
              <div className="bv-stat">
                <span>Profit / loss</span>
                <strong className={pl >= 0 ? 'bv-up' : 'bv-down'}>{signed(pl)}</strong>
              </div>
            </div>
          </div>

          <div className="bv-card" style={{ marginTop: 18 }}>
            <div className="bv-between"><h2>Trade history</h2></div>
            {trades.length === 0 ? (
              <p className="bv-muted">No trades yet. Your orders will appear here.</p>
            ) : (
              <div className="bv-tablewrap">
                <table className="bv-table">
                  <thead>
                    <tr>
                      <th>When</th>
                      <th>Side</th>
                      <th className="bv-num">USD</th>
                      <th className="bv-num">BTC</th>
                      <th className="bv-num">Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trades.map((t) => (
                      <tr key={t.id}>
                        <td>{new Date(t.created_at).toLocaleString()}</td>
                        <td>
                          <span className={`bv-badge ${t.side === 'buy' ? 'good' : 'bad'}`}>
                            {t.side === 'buy' ? 'Buy' : 'Sell'}
                          </span>
                        </td>
                        <td className="bv-num">{usd(t.usd_amount)}</td>
                        <td className="bv-num">{Number(t.btc_amount).toFixed(6)}</td>
                        <td className="bv-num">{usd(t.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default Portfolio;