import { HttpClient } from "./http.js";
import { SmsCatapulteError } from "./error.js";
import type {
  SmsCatapulteConfig,
  SendSmsParams,
  SendSmsResponse,
  SmsDetail,
  SmsListResponse,
  SmsListParams,
} from "./types.js";

export class SmsCatapulte {
  private http: HttpClient;

  constructor(config: SmsCatapulteConfig) {
    if (typeof config?.apiKey !== "string" || !config.apiKey.trim()) {
      throw new SmsCatapulteError(
        0,
        "configuration_error",
        "apiKey is required"
      );
    }
    if (typeof config.baseUrl !== "string" || !config.baseUrl.trim()) {
      throw new SmsCatapulteError(
        0,
        "configuration_error",
        "baseUrl is required"
      );
    }
    this.http = new HttpClient(config.baseUrl, config.apiKey, config.timeoutMs);
  }

  /** Send an SMS via your phone relay */
  async send(params: SendSmsParams): Promise<SendSmsResponse> {
    return this.http.request<SendSmsResponse>({
      method: "POST",
      path: "/v1/sms/send",
      body: params,
    });
  }

  /** List SMS with optional filters */
  async list(params?: SmsListParams): Promise<SmsListResponse> {
    return this.http.request<SmsListResponse>({
      method: "GET",
      path: "/v1/sms",
      query: params as Record<string, string | number | undefined>,
    });
  }

  /** Get a single SMS by ID */
  async get(id: string): Promise<SmsDetail> {
    if (typeof id !== "string" || !id.trim() || id === "." || id === "..") {
      throw new SmsCatapulteError(0, "validation_error", "A non-empty SMS ID is required");
    }
    return this.http.request<SmsDetail>({
      method: "GET",
      path: `/v1/sms/${encodeURIComponent(id)}`,
    });
  }
}

export { SmsCatapulteError } from "./error.js";
export type {
  SmsCatapulteConfig,
  SendSmsParams,
  SendSmsResponse,
  SmsDetail,
  SmsListResponse,
  SmsListParams,
} from "./types.js";
