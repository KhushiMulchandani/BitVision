import { useEffect, useState } from "react";
import "./PredictionWorkspace.css";

import API from "../../services/api";
import { parseApiError } from "../../utils/errors";
import PredictionControls from "./PredictionControls";
import PredictionResult from "./PredictionResult";

function PredictionWorkspace() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [model, setModel] = useState("stacked");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    API.get("predict/")
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(parseApiError(err, "Unable to load the prediction.").message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const handleGenerate = () => {
    setLoading(true);
    setError("");
    setReloadKey((k) => k + 1);
  };

  return (
    <section className="prediction-workspace">
      <div className="workspace-left">
        <PredictionControls
          model={model}
          onModelChange={setModel}
          onGenerate={handleGenerate}
          loading={loading}
        />
      </div>

      <div className="workspace-right">
        <PredictionResult data={data} model={model} loading={loading} error={error} />
      </div>
    </section>
  );
}

export default PredictionWorkspace;