import type {
  AccountResponse,
  FeedSampleResponse,
  ListingKind,
  MonitorsResponse,
  SandboxSampleResponse,
  SearchRequest,
  SearchResponse,
  SourcesResponse,
} from "./types";

export const DEFAULT_BASE_URL = "https://listingrail.com";
export const PRICING_URL = "https://listingrail.com/pricing/";
export const SIGNUP_URL = "https://listingrail.com/signup/";
export const DOCS_URL = "https://listingrail.com/docs/";

export class ListingrailApiError extends Error {
  status: number;
  code?: string;
  upgradeUrl?: string;

  constructor(message: string, status: number, code?: string, upgradeUrl?: string) {
    super(message);
    this.name = "ListingrailApiError";
    this.status = status;
    this.code = code;
    this.upgradeUrl = upgradeUrl;
  }
}

export function parseLimit(raw: string | number | undefined, fallback = 25): number {
  const parsed = typeof raw === "number" ? raw : Number.parseInt(String(raw ?? "").trim(), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return Math.min(500, Math.floor(parsed));
}

export function parseOptionalNumber(raw: string | undefined): number | undefined {
  const cleaned = String(raw ?? "")
    .replaceAll(",", "")
    .trim();
  if (!cleaned) {
    return undefined;
  }
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return undefined;
  }
  return num;
}

export function buildAuthHeaders(apiKey?: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": "listingrail-raycast/1.0.0",
  };
  const trimmed = (apiKey ?? "").trim();
  if (trimmed) {
    headers["X-API-Key"] = trimmed;
  }
  return headers;
}

async function parseErrorResponse(res: Response): Promise<ListingrailApiError> {
  let body: Record<string, unknown> | null = null;
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    body = null;
  }

  const detail = body?.detail;
  const detailObj = typeof detail === "object" && detail !== null ? (detail as Record<string, unknown>) : null;
  const code =
    (typeof body?.error === "string" && body.error) ||
    (typeof detailObj?.error === "string" && detailObj.error) ||
    undefined;
  const upgradeUrl =
    (typeof body?.upgrade_url === "string" && body.upgrade_url) ||
    (typeof detailObj?.upgrade_url === "string" && detailObj.upgrade_url) ||
    (res.status === 402 ? PRICING_URL : undefined);

  if (res.status === 401) {
    return new ListingrailApiError(
      "Invalid or missing Listingrail API key. Get a free key (250 credits/month) at listingrail.com/signup/.",
      401,
      "unauthorized",
      SIGNUP_URL,
    );
  }
  if (res.status === 402) {
    const msg =
      (typeof body?.message === "string" && body.message) ||
      "No Listingrail credits remaining. Top up or upgrade at listingrail.com/pricing/.";
    return new ListingrailApiError(msg, 402, code ?? "credits_exhausted", upgradeUrl ?? PRICING_URL);
  }

  const message =
    (typeof detail === "string" && detail) ||
    (typeof detailObj?.message === "string" && detailObj.message) ||
    (typeof body?.message === "string" && body.message) ||
    `Listingrail API returned HTTP ${res.status}`;

  return new ListingrailApiError(message, res.status, code, upgradeUrl);
}

async function requestJson<T>(url: string, init: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw await parseErrorResponse(res);
  }
  return (await res.json()) as T;
}

export async function fetchSources(baseUrl = DEFAULT_BASE_URL): Promise<SourcesResponse> {
  return requestJson<SourcesResponse>(`${baseUrl}/v1/sources`, {
    method: "GET",
    headers: buildAuthHeaders(),
  });
}

export async function fetchSandboxSample(
  options: { source?: string; city?: string; type?: ListingKind } = {},
  baseUrl = DEFAULT_BASE_URL,
): Promise<SandboxSampleResponse> {
  const params = new URLSearchParams();
  if (options.source) params.set("source", options.source);
  if (options.city) params.set("city", options.city);
  if (options.type) params.set("type", options.type);
  const qs = params.toString();
  const url = `${baseUrl}/v1/sandbox/sample${qs ? `?${qs}` : ""}`;
  return requestJson<SandboxSampleResponse>(url, {
    method: "GET",
    headers: buildAuthHeaders(),
  });
}

export async function searchListings(
  apiKey: string,
  req: SearchRequest,
  baseUrl = DEFAULT_BASE_URL,
): Promise<SearchResponse> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new ListingrailApiError(
      "Add your Listingrail API key in Extension Preferences to run live searches, or use Sandbox Preview for free.",
      401,
      "missing_api_key",
      SIGNUP_URL,
    );
  }
  const payload: Record<string, unknown> = {
    source: req.source.trim(),
    location: req.location.trim(),
    limit: parseLimit(req.limit, 25),
  };
  if (req.type) payload.type = req.type;
  if (req.minPrice !== undefined) payload.minPrice = req.minPrice;
  if (req.maxPrice !== undefined) payload.maxPrice = req.maxPrice;
  if (req.minBeds !== undefined) payload.minBeds = req.minBeds;

  return requestJson<SearchResponse>(`${baseUrl}/v1/listings/search`, {
    method: "POST",
    headers: {
      ...buildAuthHeaders(trimmedKey),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export async function fetchFeedSample(baseUrl = DEFAULT_BASE_URL): Promise<FeedSampleResponse> {
  return requestJson<FeedSampleResponse>(`${baseUrl}/v1/feed-sample`, {
    method: "GET",
    headers: buildAuthHeaders(),
  });
}

export async function fetchMonitors(apiKey: string, baseUrl = DEFAULT_BASE_URL): Promise<MonitorsResponse> {
  return requestJson<MonitorsResponse>(`${baseUrl}/v1/monitors`, {
    method: "GET",
    headers: buildAuthHeaders(apiKey),
  });
}

export async function fetchAccount(apiKey: string, baseUrl = DEFAULT_BASE_URL): Promise<AccountResponse> {
  return requestJson<AccountResponse>(`${baseUrl}/v1/account`, {
    method: "GET",
    headers: buildAuthHeaders(apiKey),
  });
}
