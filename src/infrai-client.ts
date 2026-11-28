import { z } from "zod";

const envelopeSchema = z.object({
  ok: z.boolean(),
  data: z.unknown().optional(),
  error: z.record(z.unknown()).optional(),
  metadata: z.record(z.unknown()).optional()
});

export class InfraiError extends Error {
  code: string;
  status: number;

  constructor(code: string, status: number) {
    super(`Infrai request rejected: ${code}`);
    this.code = code;
    this.status = status;
  }
}

export class InfraiClient {
  private readonly key: string;
  private readonly baseUrl = "https://api.infrai.cc";

  constructor(key: string) {
    this.key = key;
  }

  async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const options: RequestInit = {
      method,
      headers: { Authorization: `Bearer ${this.key}`, "Content-Type": "application/json" }
    };
    if (body !== undefined) options.body = JSON.stringify(body);
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const response = await fetch(`${this.baseUrl}${path}`, options);
      const envelope = envelopeSchema.parse(await response.json());
      if (!envelope.ok) {
        const error = envelope.error ?? {};
        const code = typeof error.code === "string" ? error.code : "REQUEST_REJECTED";
        throw new InfraiError(code, response.status);
      }
      if (response.status !== 429) return envelope.data as T;
      const retryAfter = Number(response.headers.get("retry-after") ?? "0");
      const delay = retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
    throw new InfraiError("RATE_LIMITED", 429);
  }
}
