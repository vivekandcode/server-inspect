import { HTTP_METHODS, type HttpMethod } from "@fetch-data/shared";

const HOP_BY_HOP_HEADERS = new Set([
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
  "host",
  "content-length",
]);

export function parseTargetUrl(rawUrl: string): URL {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new Error("URL is required.");
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error("Invalid URL format. Include http:// or https://");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// URLs are supported.");
  }

  return parsed;
}

export function isValidMethod(method: unknown): method is HttpMethod {
  return (
    typeof method === "string" &&
    HTTP_METHODS.includes(method.toUpperCase() as HttpMethod)
  );
}

export function sanitizeHeaders(
  input: Record<string, string> | undefined
): Record<string, string> {
  const result: Record<string, string> = {};
  if (!input || typeof input !== "object") {
    return result;
  }

  for (const [rawKey, rawValue] of Object.entries(input)) {
    const key = rawKey.trim();
    if (!key) continue;
    if (HOP_BY_HOP_HEADERS.has(key.toLowerCase())) continue;
    if (typeof rawValue === "string") {
      result[key] = rawValue;
    }
  }

  return result;
}

