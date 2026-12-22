import { Router, type Request, type Response } from "express";
import type {
  AuthConfig,
  ProxyErrorResponse,
  ProxyRequest,
  ProxyResponse,
} from "@fetch-data/shared";
import {
  isValidMethod,
  parseTargetUrl,
  sanitizeHeaders,
} from "../utils/validator.js";

const router = Router();

const DEFAULT_TIMEOUT_MS = Number(process.env.DEFAULT_TIMEOUT_MS) || 15_000;
const MAX_TIMEOUT_MS = Number(process.env.MAX_TIMEOUT_MS) || 60_000;

function applyAuth(
  targetUrl: URL,
  headers: Record<string, string>,
  auth?: AuthConfig
): void {
  if (!auth || auth.type === "none") return;

  switch (auth.type) {
    case "bearer": {
      const token = auth.token?.trim();
      if (token) {
        headers["Authorization"] = token.startsWith("Bearer ")
          ? token
          : `Bearer ${token}`;
      }
      break;
    }
    case "apikey": {
      const key = auth.key?.trim();
      const value = auth.value ?? "";
      if (!key) break;
      if (auth.addTo === "query") {
        targetUrl.searchParams.set(key, value);
      } else {
        headers[key] = value;
      }
      break;
    }
    case "basic": {
      const credentials = Buffer.from(
        `${auth.username ?? ""}:${auth.password ?? ""}`
      ).toString("base64");
      headers["Authorization"] = `Basic ${credentials}`;
      break;
    }
  }
}

router.post(
  "/",
  async (
    req: Request<unknown, ProxyResponse | ProxyErrorResponse, ProxyRequest>,
    res: Response<ProxyResponse | ProxyErrorResponse>
  ) => {
    const payload = req.body;

    if (!payload || typeof payload !== "object") {
      res.status(400).json({ error: "Request body must be a JSON object." });
      return;
    }

    let targetUrl: URL;
    try {
      targetUrl = parseTargetUrl(payload.url);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "Invalid URL.",
      });
      return;
    }

    const method = (payload.method || "GET").toUpperCase();
    if (!isValidMethod(method)) {
      res.status(400).json({
        error: `Unsupported HTTP method: ${String(payload.method)}`,
      });
      return;
    }

    const headers = sanitizeHeaders(payload.headers);
    applyAuth(targetUrl, headers, payload.auth);

    const hasBody =
      method !== "GET" &&
      method !== "HEAD" &&
      typeof payload.body === "string" &&
      payload.body.length > 0;

    if (
      hasBody &&
      !Object.keys(headers).some((k) => k.toLowerCase() === "content-type")
    ) {
      headers["Content-Type"] = "application/json";
    }

    const requestedTimeout = Number(payload.timeoutMs);
    const timeoutMs =
      Number.isFinite(requestedTimeout) && requestedTimeout > 0
        ? Math.min(requestedTimeout, MAX_TIMEOUT_MS)
        : DEFAULT_TIMEOUT_MS;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const startedAt = performance.now();

    try {
      const upstreamResponse = await fetch(targetUrl.toString(), {
        method,
        headers,
        body: hasBody ? payload.body : undefined,
        signal: controller.signal,
      });

      const rawBody = method === "HEAD" ? "" : await upstreamResponse.text();
      const durationMs = Math.round(performance.now() - startedAt);
      const sizeBytes = Buffer.byteLength(rawBody, "utf8");

      const responseHeaders: Record<string, string> = {};
      upstreamResponse.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const contentType = upstreamResponse.headers.get("content-type") || "";
      let data: unknown = rawBody;
      let isJson = false;

      if (rawBody.length > 0) {
        const looksLikeJson =
          contentType.toLowerCase().includes("json") ||
          rawBody.trimStart().startsWith("{") ||
          rawBody.trimStart().startsWith("[");

        if (looksLikeJson) {
          try {
            data = JSON.parse(rawBody);
            isJson = true;
          } catch {
            // Leave as raw text if invalid JSON
          }
        }
      }

      res.status(200).json({
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        ok: upstreamResponse.ok,
        durationMs,
        sizeBytes,
        contentType,
        headers: responseHeaders,
        data,
        rawBody,
        isJson,
      });
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        res.status(504).json({
          error: `Upstream request timed out after ${timeoutMs}ms.`,
          code: "TIMEOUT",
        });
        return;
      }

      const cause =
        err instanceof Error && "cause" in err && err.cause instanceof Error
          ? err.cause.message
          : undefined;

      res.status(502).json({
        error: "Failed to reach target server.",
        details: cause || (err instanceof Error ? err.message : String(err)),
        code: "UPSTREAM_ERROR",
      });
    } finally {
      clearTimeout(timer);
    }
  }
);

export { router as proxyRouter };

