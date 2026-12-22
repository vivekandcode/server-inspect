import { useMemo, useState } from "react";
import type { ProxyErrorResponse, ProxyResponse } from "@fetch-data/shared";
import { Check, Copy, Globe } from "lucide-react";

interface ResponseViewerProps {
  response: ProxyResponse | null;
  error: ProxyErrorResponse | null;
  loading: boolean;
}

type ViewTab = "pretty" | "table" | "raw" | "headers";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getStatusClass(status: number): string {
  if (status >= 200 && status < 300) return "ok";
  if (status >= 300 && status < 400) return "redirect";
  return "error";
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function ResponseViewer({
  response,
  error,
  loading,
}: ResponseViewerProps) {
  const [activeTab, setActiveTab] = useState<ViewTab>("pretty");
  const [copied, setCopied] = useState(false);

  const tableRows = useMemo(() => {
    if (!response?.isJson) return null;
    if (
      Array.isArray(response.data) &&
      response.data.length > 0 &&
      response.data.every(
        (item) => item !== null && typeof item === "object" && !Array.isArray(item)
      )
    ) {
      return response.data as Record<string, unknown>[];
    }
    return null;
  }, [response]);

  const tableColumns = useMemo(() => {
    if (!tableRows) return [];
    const cols = new Set<string>();
    for (const row of tableRows.slice(0, 50)) {
      Object.keys(row).forEach((k) => cols.add(k));
    }
    return Array.from(cols);
  }, [tableRows]);

  const formattedPretty = useMemo(() => {
    if (!response) return "";
    if (response.isJson) {
      return JSON.stringify(response.data, null, 2);
    }
    return response.rawBody || "(empty response body)";
  }, [response]);

  async function handleCopy() {
    if (!response) return;
    const text = activeTab === "raw" ? response.rawBody : formattedPretty;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (loading) {
    return (
      <section className="panel">
        <div className="empty-state">
          <p>Forwarding request through backend proxy...</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="panel">
        <div className="error-banner" role="alert">
          <strong>{error.error}</strong>
          {error.details && <span className="muted">{error.details}</span>}
        </div>
      </section>
    );
  }

  if (!response) {
    return (
      <section className="panel">
        <div className="empty-state">
          <Globe size={28} />
          <p>Enter an API endpoint above and click Send Request.</p>
          <span className="muted">
            Your Express backend executes the request and returns the response here.
          </span>
        </div>
      </section>
    );
  }

  const headerEntries = Object.entries(response.headers);

  return (
    <section className="panel">
      <div className="response-header">
        <div className="meta-group">
          <span className={`status-badge ${getStatusClass(response.status)}`}>
            {response.status} {response.statusText}
          </span>
          <span className="meta-pill">{response.durationMs} ms</span>
          <span className="meta-pill">{formatBytes(response.sizeBytes)}</span>
        </div>

        <button type="button" className="btn btn-ghost" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "pretty"}
          className={`tab ${activeTab === "pretty" ? "active" : ""}`}
          onClick={() => setActiveTab("pretty")}
        >
          {response.isJson ? "Pretty JSON" : "Body"}
        </button>

        {tableRows && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "table"}
            className={`tab ${activeTab === "table" ? "active" : ""}`}
            onClick={() => setActiveTab("table")}
          >
            Table
            <span className="badge">{tableRows.length}</span>
          </button>
        )}

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "raw"}
          className={`tab ${activeTab === "raw" ? "active" : ""}`}
          onClick={() => setActiveTab("raw")}
        >
          Raw
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "headers"}
          className={`tab ${activeTab === "headers" ? "active" : ""}`}
          onClick={() => setActiveTab("headers")}
        >
          Headers
          <span className="badge">{headerEntries.length}</span>
        </button>
      </div>

      {activeTab === "pretty" && (
        <pre className="code-block">{formattedPretty}</pre>
      )}

      {activeTab === "raw" && (
        <pre className="code-block">
          {response.rawBody || "(empty response body)"}
        </pre>
      )}

      {activeTab === "table" && tableRows && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {tableColumns.map((col) => (
                  <th key={col}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, idx) => (
                <tr key={idx}>
                  {tableColumns.map((col) => (
                    <td key={col}>{formatCellValue(row[col])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "headers" && (
        <div className="table-wrap">
          <table className="headers-table">
            <tbody>
              {headerEntries.map(([key, value]) => (
                <tr key={key}>
                  <td>{key}</td>
                  <td>{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

