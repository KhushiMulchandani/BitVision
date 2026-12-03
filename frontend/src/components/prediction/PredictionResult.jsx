import "./PredictionResult.css";
import { FiActivity, FiTrendingUp, FiShield, FiCpu, FiClock } from "react-icons/fi";

const ORDER = ["stacked", "xgb", "lstm", "rf"];
const usd = (v) =>
  `$${Number(v).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function PredictionResult({ data, model, loading, error }) {
  if (loading) {
    return (
      <aside className="prediction-summary">
        <div className="summary-header">
          <h2>Prediction Summary</h2>
          <p>Loading the latest prediction...</p>
        </div>
      </aside>
    );
  }

  const entry = data?.models?.[model];

  if (error || !data || !entry) {
    return (
      <aside className="prediction-summary">
        <div className="summary-header">
          <h2>Prediction Summary</h2>
          <p className="error-text">
            {error || "No prediction available. Run: python manage.py predict_tomorrow"}
          </p>
        </div>
      </aside>
    );
  }

  const close = Number(data.current_close);
  const isUp = entry.predicted_price > close;
  const change = ((entry.predicted_price - close) / close) * 100;
  const halfRange = entry.lower_price != null
  ? ((entry.upper_price - entry.lower_price) / 2 / close) * 100 : null;
  const noisy = halfRange != null && Math.abs(change) < halfRange * 0.25;
  const available = ORDER.filter((c) => data.models[c]);
  const upCount = available.filter((c) => data.models[c].predicted_price > close).length;
  const reliability = entry.confidence != null ? `${Math.round(entry.confidence * 100)}%` : "N/A";

  return (
    <aside className="prediction-summary">
      <div className="summary-header">
        <div>
          <h2>Prediction Summary</h2>
          <p>Forecast for {data.date}, based on the close of {data.based_on_date}</p>
        </div>
        <span className="live-badge">{data.stale ? "Outdated" : "Latest"}</span>
      </div>

      <div className="summary-table">
        <div className="summary-row">
          <div className="summary-label"><FiCpu /><span>AI Model</span></div>
          <strong>{entry.label}</strong>
        </div>

        <div className="summary-row">
          <div className="summary-label"><FiTrendingUp /><span>Direction</span></div>
          <strong className={noisy ? "" : isUp ? "positive" : "negative"}>
            {noisy ? "Flat" : isUp ? "Up" : "Down"} ({change >= 0 ? "+" : ""}{change.toFixed(2)}%)
          </strong>          
          <strong className={noisy ? "" : isUp ? "positive" : "negative"}>
            {noisy ? "Flat" : isUp ? "Up" : "Down"} ({change >= 0 ? "+" : ""}{change.toFixed(2)}%)
          </strong>
        </div>

        <div className="summary-row">
          <div className="summary-label"><FiShield /><span>80% range</span></div>
          <strong>
            {entry.lower_price != null ? `${usd(entry.lower_price)} – ${usd(entry.upper_price)}` : "N/A"}
          </strong>
        </div>

        <div className="summary-row">
          <div className="summary-label"><FiActivity /><span>Range reliability</span></div>
          <strong>{reliability}</strong>
        </div>
      </div>

      <div className="prediction-verdict">
        <div className="verdict-top">
          <span>Predicted close</span>
          <span className="buy-pill">{usd(entry.predicted_price)}</span>
        </div>

        <div className="verdict-bottom">
          <div>
            <small>Latest close</small>
            <strong>{usd(close)}</strong>
          </div>
          <div>
            <small><FiClock /> For</small>
            <strong>{data.date}</strong>
          </div>
        </div>
      </div>

      <div className="summary-table" style={{ marginTop: "16px" }}>
        {ORDER.filter((c) => data.models[c]).map((code) => {
          const m = data.models[code];
          return (
            <div className="summary-row" key={code}>
              <div className="summary-label"><span>{m.label}</span></div>
              <strong>{usd(m.predicted_price)} {m.predicted_price > close ? "▲" : "▼"}</strong>
            </div>
          );
        })}
        {data.baseline && (
          <div className="summary-row">
            <div className="summary-label"><span>{data.baseline.label}</span></div>
            <strong>{usd(data.baseline.predicted_price)}</strong>
          </div>
        )}
      </div>

      <p style={{ fontSize: "0.85rem", color: "#475569", marginTop: "12px", lineHeight: 1.5 }}>
        {upCount} of {available.length} models expect a rise.
        {noisy ? " The expected move is much smaller than the range, so treat this as no clear direction." : ""}
        {" "}Range reliability is the share of past test days that fell inside the range. The baseline is a
        reference only.
        {data.stale ? " This prediction is out of date. Run the daily update." : ""}
      </p>
    </aside>
  );
}

export default PredictionResult;