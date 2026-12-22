export type HttpMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "PATCH"
  | "DELETE"
  | "HEAD"
  | "OPTIONS";

export const HTTP_METHODS: HttpMethod[] = [
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
  "HEAD",
  "OPTIONS",
];

export type AuthConfig =
  | { type: "none" }
  | { type: "bearer"; token: string }
  | { type: "apikey"; key: string; value: string; addTo: "header" | "query" }
  | { type: "basic"; username: string; password: string };

export interface KeyValuePair {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface ProxyRequest {
  url: string;
  method: HttpMethod;
  auth?: AuthConfig;
  headers?: Record<string, string>;
  body?: string;
  timeoutMs?: number;
}

export interface ProxyResponse {
  status: number;
  statusText: string;
  ok: boolean;
  durationMs: number;
  sizeBytes: number;
  contentType: string;
  headers: Record<string, string>;
  data: unknown;
  rawBody: string;
  isJson: boolean;
}

export interface ProxyErrorResponse {
  error: string;
  details?: string;
  code?: string;
}

