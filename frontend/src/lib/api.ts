import type { ApiErrorPayload } from "@/lib/types";

export class ApiClientError extends Error {
  status: number;
  code: string;
  details?: ApiErrorPayload["error"]["details"];

  constructor(
    message: string,
    status: number,
    code: string,
    details?: ApiErrorPayload["error"]["details"]
  ) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null) {
  inMemoryCsrfToken = token;
}

export function getCsrfToken(): string | null {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (typeof document !== "undefined") {
    const match = document.cookie.match(/(?:^|;\s*)megaleio_csrf=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return null;
}

export function getApiBase(): string {
  // Server-side RSC calls reach Flask directly; browser calls use relative `/api`
  // proxied by Next.js rewrites (or explicit reverse proxy) so cookies stay first-party.
  if (typeof window === "undefined") {
    return (
      process.env.BACKEND_INTERNAL_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "http://127.0.0.1:5000"
    ).replace(/\/$/, "");
  }
  return "";
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  timeoutMs?: number;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, timeoutMs = 15000, method = "GET", ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const reqHeaders = new Headers(headers);
  const upperMethod = method.toUpperCase();

  let serializedBody: BodyInit | undefined;
  if (body instanceof FormData) {
    serializedBody = body;
  } else if (body !== undefined) {
    reqHeaders.set("Content-Type", "application/json");
    serializedBody = JSON.stringify(body);
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(upperMethod)) {
    const csrf = getCsrfToken();
    if (csrf && !reqHeaders.has("X-CSRF-Token")) {
      reqHeaders.set("X-CSRF-Token", csrf);
    }
  }

  try {
    const res = await fetch(`${getApiBase()}${path}`, {
      ...rest,
      method: upperMethod,
      headers: reqHeaders,
      body: serializedBody,
      credentials: "include",
      signal: controller.signal,
    });

    if (!res.ok) {
      let errPayload: ApiErrorPayload | null = null;
      try {
        errPayload = (await res.json()) as ApiErrorPayload;
      } catch {
        // non-JSON response
      }
      const message =
        errPayload?.error?.message ||
        (res.status === 401
          ? "Your session has expired or you are not signed in."
          : res.status >= 500
            ? "The server could not complete your request right now. Please try again."
            : "Request could not be completed.");
      throw new ApiClientError(
        message,
        res.status,
        errPayload?.error?.code || "request_failed",
        errPayload?.error?.details
      );
    }

    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return (await res.json()) as T;
    }
    return (await res.text()) as unknown as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if ((err as Error)?.name === "AbortError") {
      throw new ApiClientError(
        "The request timed out. Please check your connection and try again.",
        408,
        "timeout"
      );
    }
    throw new ApiClientError(
      "Unable to reach the MEGALEIO 2027 server. Please ensure the backend service is running.",
      0,
      "network_error"
    );
  } finally {
    clearTimeout(timer);
  }
}
