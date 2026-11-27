const BASE_URL = "https://api.infrai.cc";
const API_KEY = process.env.INFRAI_API_KEY;

if (!API_KEY) throw new Error("INFRAI_API_KEY is required");

type Envelope<T> = {
  ok: boolean;
  data: T;
  error?: { code?: string; message?: string; hint?: string };
  metadata?: Record<string, unknown>;
};

export class InfraiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request<T>(path: string, method: string, body?: unknown, query?: Record<string, string>): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) url.searchParams.set(key, value);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json"
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const envelope = (await response.json()) as Envelope<T>;
    if (!envelope.ok) {
      const detail = envelope.error ?? {};
      if (response.status === 429 && attempt < 3) {
        const retryAfter = Number(response.headers.get("retry-after"));
        const delay = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 250 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      throw new InfraiError(detail.code ?? "REQUEST_REJECTED", detail.message ?? detail.hint ?? "Request rejected", response.status);
    }
    if (response.status >= 500) throw new Error(`Infrai transport response: ${response.status}`);
    return envelope.data;
  }
  throw new Error("Request retry limit reached");
}

export const infrai = {
  dns: {
    domain: {
      add: (domain: string) => request<{ zone_id: string }>("/v1/dns/domain/add", "POST", { domain }),
      verify: (domain: string) => request<{ status: string }>("/v1/dns/domain/verify", "POST", { domain })
    },
    record: {
      upsert: (input: { zone_id: string; record_type: "TXT" | "CNAME" | "MX" | "A"; name: string; content: string; ttl?: number; priority?: number }) =>
        request("/v1/dns/record/upsert", "PUT", input)
    }
  },
  email: {
    domain: {
      verify: (domain: string) => request<{ status: string }>("/v1/email/domain/verify", "POST", { domain })
    },
    send: (input: { to: string; subject: string; body: string }) =>
      request<{ message_id: string }>("/v1/email/send", "POST", input)
  }
};
