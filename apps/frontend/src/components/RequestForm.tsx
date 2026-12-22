import { useState } from "react";
import {
  HTTP_METHODS,
  type AuthConfig,
  type HttpMethod,
  type KeyValuePair,
  type ProxyRequest,
} from "@fetch-data/shared";
import { Loader2, Plus, Send, Sparkles, Trash2 } from "lucide-react";

interface RequestFormProps {
  loading: boolean;
  onSubmit: (request: ProxyRequest) => void;
}

type RequestTab = "auth" | "headers" | "body";

function createRow(key = "", value = "", enabled = true): KeyValuePair {
  return {
    id: crypto.randomUUID(),
    key,
    value,
    enabled,
  };
}

export function RequestForm({ loading, onSubmit }: RequestFormProps) {
  const [url, setUrl] = useState("https://jsonplaceholder.typicode.com/users");
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [activeTab, setActiveTab] = useState<RequestTab>("auth");

  const [authType, setAuthType] = useState<AuthConfig["type"]>("none");
  const [bearerToken, setBearerToken] = useState("");
  const [apiKeyName, setApiKeyName] = useState("x-api-key");
  const [apiKeyValue, setApiKeyValue] = useState("");
  const [apiKeyAddTo, setApiKeyAddTo] = useState<"header" | "query">("header");
  const [basicUser, setBasicUser] = useState("");
  const [basicPass, setBasicPass] = useState("");

  const [headers, setHeaders] = useState<KeyValuePair[]>([
    createRow("Accept", "application/json", true),
  ]);
  const [body, setBody] = useState("");

  const activeHeaderCount = headers.filter(
    (h) => h.enabled && h.key.trim().length > 0
  ).length;

  const canHaveBody = method !== "GET" && method !== "HEAD";

  function buildAuth(): AuthConfig {
    switch (authType) {
      case "bearer":
        return { type: "bearer", token: bearerToken };
      case "apikey":
        return {
          type: "apikey",
          key: apiKeyName,
          value: apiKeyValue,
          addTo: apiKeyAddTo,
        };
      case "basic":
        return { type: "basic", username: basicUser, password: basicPass };
      default:
        return { type: "none" };
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const headerMap: Record<string, string> = {};
    for (const row of headers) {
      if (row.enabled && row.key.trim()) {
        headerMap[row.key.trim()] = row.value;
      }
    }

    onSubmit({
      url: url.trim(),
      method,
      auth: buildAuth(),
      headers: headerMap,
      body: canHaveBody ? body : undefined,
    });
  }

  function formatJsonBody() {
    if (!body.trim()) return;
    try {
      setBody(JSON.stringify(JSON.parse(body), null, 2));
    } catch {
      // Keep raw content if not valid JSON
    }
  }

  function updateHeader(id: string, patch: Partial<KeyValuePair>) {
    setHeaders((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  }

  function removeHeader(id: string) {
    setHeaders((prev) => prev.filter((row) => row.id !== id));
  }

  function loadSample() {
    setMethod("GET");
    setUrl("https://jsonplaceholder.typicode.com/posts?_limit=5");
    setAuthType("none");
    setActiveTab("auth");
  }

  return (
    <form className="panel" onSubmit={handleSubmit}>
      <div className="request-bar">
        <select
          className="method-select"
          value={method}
          onChange={(e) => setMethod(e.target.value as HttpMethod)}
          aria-label="HTTP Method"
        >
          {HTTP_METHODS.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>

        <input
          className="url-input"
          type="url"
          placeholder="https://api.example.com/v1/resource"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          required
          aria-label="Target API URL"
        />

        <button
          type="button"
          className="btn btn-ghost"
          onClick={loadSample}
          title="Load sample public API"
        >
          <Sparkles size={14} />
          Sample
        </button>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading || !url.trim()}
        >
          {loading ? (
            <>
              <Loader2 size={15} className="spin" />
              Sending...
            </>
          ) : (
            <>
              <Send size={15} />
              Send Request
            </>
          )}
        </button>
      </div>

      <div className="tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "auth"}
          className={`tab ${activeTab === "auth" ? "active" : ""}`}
          onClick={() => setActiveTab("auth")}
        >
          Authorization
          {authType !== "none" && <span className="badge">{authType}</span>}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "headers"}
          className={`tab ${activeTab === "headers" ? "active" : ""}`}
          onClick={() => setActiveTab("headers")}
        >
          Headers
          {activeHeaderCount > 0 && (
            <span className="badge">{activeHeaderCount}</span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "body"}
          className={`tab ${activeTab === "body" ? "active" : ""}`}
          onClick={() => setActiveTab("body")}
        >
          Body
          {canHaveBody && body.trim() && <span className="badge">JSON</span>}
        </button>
      </div>

      <div className="tab-body">
        {activeTab === "auth" && (
          <>
            <div className="field" style={{ maxWidth: 260 }}>
              <label htmlFor="auth-type">Auth Type</label>
              <select
                id="auth-type"
                className="select"
                value={authType}
                onChange={(e) =>
                  setAuthType(e.target.value as AuthConfig["type"])
                }
              >
                <option value="none">No Auth</option>
                <option value="bearer">Bearer Token</option>
                <option value="apikey">API Key</option>
                <option value="basic">Basic Auth</option>
              </select>
            </div>

            {authType === "none" && (
              <p className="muted">
                This request will be forwarded by the Express backend without
                extra authentication headers.
              </p>
            )}

            {authType === "bearer" && (
              <div className="field">
                <label htmlFor="bearer-token">Bearer Token</label>
                <input
                  id="bearer-token"
                  type="password"
                  className="input"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={bearerToken}
                  onChange={(e) => setBearerToken(e.target.value)}
                />
                <span className="muted">
                  Sent by the backend as <code>Authorization: Bearer &lt;token&gt;</code>
                </span>
              </div>
            )}

            {authType === "apikey" && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="apikey-name">Key Name</label>
                  <input
                    id="apikey-name"
                    type="text"
                    className="input"
                    placeholder="x-api-key"
                    value={apiKeyName}
                    onChange={(e) => setApiKeyName(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="apikey-value">Key Value</label>
                  <input
                    id="apikey-value"
                    type="password"
                    className="input"
                    placeholder="secret-api-key"
                    value={apiKeyValue}
                    onChange={(e) => setApiKeyValue(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="apikey-addto">Add To</label>
                  <select
                    id="apikey-addto"
                    className="select"
                    value={apiKeyAddTo}
                    onChange={(e) =>
                      setApiKeyAddTo(e.target.value as "header" | "query")
                    }
                  >
                    <option value="header">Header</option>
                    <option value="query">Query Param</option>
                  </select>
                </div>
              </div>
            )}

            {authType === "basic" && (
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="basic-user">Username</label>
                  <input
                    id="basic-user"
                    type="text"
                    className="input"
                    value={basicUser}
                    onChange={(e) => setBasicUser(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="basic-pass">Password</label>
                  <input
                    id="basic-pass"
                    type="password"
                    className="input"
                    value={basicPass}
                    onChange={(e) => setBasicPass(e.target.value)}
                  />
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "headers" && (
          <>
            {headers.map((row) => (
              <div key={row.id} className="kv-row">
                <input
                  type="checkbox"
                  className="kv-checkbox"
                  checked={row.enabled}
                  onChange={(e) =>
                    updateHeader(row.id, { enabled: e.target.checked })
                  }
                  aria-label="Enable header"
                />
                <input
                  type="text"
                  className="input"
                  placeholder="Header name"
                  value={row.key}
                  onChange={(e) =>
                    updateHeader(row.id, { key: e.target.value })
                  }
                />
                <input
                  type="text"
                  className="input"
                  placeholder="Header value"
                  value={row.value}
                  onChange={(e) =>
                    updateHeader(row.id, { value: e.target.value })
                  }
                />
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => removeHeader(row.id)}
                  aria-label="Remove header"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            <div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setHeaders((prev) => [...prev, createRow()])}
              >
                <Plus size={14} />
                Add Header
              </button>
            </div>
          </>
        )}

        {activeTab === "body" && (
          <>
            <div className="helper-row">
              <span className="muted">
                {canHaveBody
                  ? "Raw request payload (JSON by default)."
                  : `${method} requests do not send a request body.`}
              </span>
              {canHaveBody && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={formatJsonBody}
                >
                  Format JSON
                </button>
              )}
            </div>
            <textarea
              className="textarea"
              disabled={!canHaveBody}
              placeholder='{\n  "title": "Hello",\n  "body": "World"\n}'
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
          </>
        )}
      </div>
    </form>
  );
}

