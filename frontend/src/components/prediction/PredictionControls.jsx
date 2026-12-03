import "./PredictionControls.css";

const MODEL_OPTIONS = [
  { value: "stacked", label: "Stacked Ensemble (Ridge)" },
  { value: "xgb", label: "XGBoost" },
  { value: "lstm", label: "LSTM" },
  { value: "rf", label: "Random Forest" },
];

function PredictionControls({ model, onModelChange, onGenerate, loading }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onGenerate();
  };

  return (
    <div className="prediction-controls">
      <div className="controls-header">
        <span className="controls-badge">AI Configuration</span>
        <h2>Prediction Setup</h2>
        <p>Choose which model's next-day forecast to show. Forecasts are for tomorrow's daily close.</p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="control-group">
          <label htmlFor="model-select">AI Model</label>
          <select id="model-select" value={model} onChange={(e) => onModelChange(e.target.value)}>
            {MODEL_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        <button type="submit" className="generate-btn" disabled={loading}>
          {loading ? "Loading..." : "Generate Prediction"}
        </button>
      </form>
    </div>
  );
}

export default PredictionControls;