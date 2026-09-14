import { SmsCatapulteError } from "./error.js";
import type { RequestOptions } from "./types.js";

const DEFAULT_TIMEOUT_MS = 30_000;
// Replaced from package.json by the build; it cannot drift from the release version.
declare const __SDK_VERSION__: string;
const SDK_VERSION = __SDK_VERSION__;

export class HttpClient {
  private baseUrl: string;
  private apiKey: string;
  private timeoutMs: number;

  constructor(baseUrl: string, apiKey: string, timeoutMs?: number) {
    let parsed: URL;
    try {
      parsed = new URL(baseUrl);
    } catch {
      throw new SmsCatapulteError(0, "configuration_error", "baseUrl must be a valid HTTP or HTTPS URL");
    }
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw new SmsCatapulteError(0, "configuration_error", "baseUrl must use HTTP or HTTPS without credentials, query parameters or a fragment");
    }
    this.baseUrl = parsed.toString().replace(/\/+$/, "");
    this.apiKey = apiKey;
    this.timeoutMs = timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (!Number.isInteger(this.timeoutMs) || this.timeoutMs <= 0 || this.timeoutMs > 2_147_483_647) {
      throw new SmsCatapulteError(0, "configuration_error", "timeoutMs must be an integer between 1 and 2147483647");
    }
  }

  async request<T>(options: RequestOptions): Promise<T> {
    const url = new URL(`${this.baseUrl}${options.path}`);

    if (options.query) {
      for (const [key, value] of Object.entries(options.query)) {
        if (value !== undefined) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${this.apiKey}`,
      "User-Agent": `smscatapulte-sdk-ts/${SDK_VERSION}`,
    };

    try {
      const response = await fetch(url.toString(), {
        method: options.method,
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });

      const text = await response.text();

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`;
        try {
          const errorBody: unknown = JSON.parse(text);
          if (errorBody && typeof errorBody === "object") {
            const details = errorBody as { error?: unknown; message?: unknown };
            if (typeof details.message === "string" && details.message) errorMessage = details.message;
            else if (typeof details.error === "string" && details.error) errorMessage = details.error;
          }
        } catch {
          errorMessage = text || errorMessage;
        }
        throw new SmsCatapulteError(
          response.status,
          "api_error",
          errorMessage
        );
      }

      try {
        return JSON.parse(text) as T;
      } catch {
        throw new SmsCatapulteError(response.status, "invalid_response", "The API returned an invalid JSON response");
      }
    } catch (error) {
      if (error instanceof SmsCatapulteError) throw error;
      if (error instanceof Error && error.name === "TimeoutError") {
        throw new SmsCatapulteError(
          0,
          "timeout",
          `Request timed out after ${this.timeoutMs}ms`
        );
      }
      throw new SmsCatapulteError(
        0,
        "network_error",
        error instanceof Error ? error.message : "Unknown error"
      );
    }
  }
}
