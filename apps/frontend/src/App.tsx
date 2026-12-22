import { useEffect, useState } from "react";
import type {
  ProxyErrorResponse,
  ProxyRequest,
  ProxyResponse,
} from "@fetch-data/shared";
import { ArrowLeftRight } from "lucide-react";
import { RequestForm } from "./components/RequestForm";
import { ResponseViewer } from "./components/ResponseViewer";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

export default function App() {
  const [backendStatus, setBackendStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ProxyResponse | null>(null);
  const [error, setError] = useState<ProxyErrorResponse | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/health`)
      .then((res) => {
        if (!active) return;
        setBackendStatus(res.ok ? "online" : "offline");
      })
      .catch(() => {
        if (!active) return;
        setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSendRequest(payload: ProxyRequest) {
    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch(`${API_BASE}/api/proxy`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const body = await res.json();

      if (!res.ok) {
        setError(body as ProxyErrorResponse);
        return;
      }

      setResponse(body as ProxyResponse);
      setBackendStatus("online");
    } catch (err) {
      setError({
        error: "Could not connect to the backend proxy server.",
        details: err instanceof Error ? err.message : String(err),
      });
      setBackendStatus("offline");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <div className="brand-icon">
            <ArrowLeftRight size={20} />
          </div>
          <div>
            <h1>Fetch Data</h1>
            <p>Express API Proxy &amp; React Response Viewer</p>
          </div>
        </div>

        <div className="server-pill">
          <span
            className={`status-dot ${
              backendStatus === "online"
                ? "online"
                : backendStatus === "offline"
                  ? "offline"
                  : ""
            }`}
          />
          {backendStatus === "online" && "Backend connected"}
          {backendStatus === "offline" && "Backend offline"}
          {backendStatus === "checking" && "Checking backend..."}
        </div>
      </header>

      <RequestForm loading={loading} onSubmit={handleSendRequest} />
      <ResponseViewer response={response} error={error} loading={loading} />
    </div>
  );
}

