// Turns the backend's {"error": "...", "details": {...}} into something a form can show.
export function parseApiError(err, fallback = "Something went wrong. Please try again.") {
  if (!err?.response) {
    return { message: "Cannot reach the server. Is the backend running?", fields: {} };
  }
  const data = err.response.data;
  const fields = {};
  if (data && data.details && typeof data.details === "object" && !Array.isArray(data.details)) {
    for (const [key, value] of Object.entries(data.details)) {
      fields[key] = Array.isArray(value) ? value.join(" ") : String(value);
    }
  }
  return { message: data?.error || fallback, fields };
}