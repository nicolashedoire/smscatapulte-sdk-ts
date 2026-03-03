export interface SmsCatapulteConfig {
  apiKey: string;
  baseUrl: string;
  timeoutMs?: number;
}

export interface SendSmsParams {
  to: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export interface SendSmsResponse {
  id: string;
  to: string;
  status: string;
  created_at: string;
}

export interface SmsDetail {
  id: string;
  to: string;
  message: string;
  status: "pending" | "dispatched" | "sent" | "failed";
  device_id: string | null;
  error: string | null;
  created_at: string;
  dispatched_at: string | null;
  sent_at: string | null;
  metadata: Record<string, unknown> | null;
}

export interface SmsListResponse {
  data: SmsDetail[];
  count: number;
  limit: number;
  offset: number;
}

export interface SmsListParams {
  status?: "pending" | "dispatched" | "sent" | "failed";
  limit?: number;
  offset?: number;
}

export interface RequestOptions {
  method: "GET" | "POST";
  path: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
}
