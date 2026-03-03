import { SmsCatapulteError } from "./error.js";
import type { RequestOptions } from "./types.js";

const DEFAULT_TIMEOUT_MS = 30_000;
const SDK_VERSION = "0.1.0";

export class HttpClient {
  private baseUrl: string;
  private apiKey: string;
  private timeoutMs: number;

  constructor(baseUrl: string, apiKey: string, timeoutMs?: number) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.apiKey = apiKey;
    this.timeoutMs = timeoutMs ?? DEFAULT_TIMEOUT_MS;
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
          const errorBody = JSON.parse(text) as { error?: string };
          if (errorBody.error) errorMessage = errorBody.error;
        } catch {
          errorMessage = text || errorMessage;
        }
        throw new SmsCatapulteError(
          response.status,
          "api_error",
          errorMessage
        );
      }

      return JSON.parse(text) as T;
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
