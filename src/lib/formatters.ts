import type { ListingItem, ListingKind } from "./types";

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$",
  GBP: "£",
  EUR: "€",
  CAD: "CA$",
  PLN: "PLN ",
  SEK: "SEK ",
  AED: "AED ",
};

const COUNTRY_NAMES: Record<string, string> = {
  US: "United States",
  CA: "Canada",
  GB: "United Kingdom",
  ES: "Spain",
  IT: "Italy",
  PT: "Portugal",
  DE: "Germany",
  NL: "Netherlands",
  FR: "France",
  IE: "Ireland",
  PL: "Poland",
  SE: "Sweden",
  AE: "UAE",
};

export function formatPrice(
  price: number | null | undefined,
  currency?: string | null,
  period?: string | null,
): string {
  if (price === null || price === undefined || !Number.isFinite(price)) {
    return "Price N/A";
  }
  const code = (currency ?? "USD").toUpperCase();
  const symbol = CURRENCY_SYMBOLS[code] ?? `${code} `;
  const formatted = Math.round(price).toLocaleString("en-US");
  const suffix = period === "month" ? "/mo" : period === "week" ? "/wk" : period === "year" ? "/yr" : "";
  return `${symbol}${formatted}${suffix}`;
}

export function formatSpecs(item: ListingItem): string {
  const parts: string[] = [];
  if (typeof item.beds === "number" && Number.isFinite(item.beds)) {
    parts.push(item.beds === 0 ? "Studio" : `${item.beds} bd`);
  } else if (typeof item.rooms === "number" && Number.isFinite(item.rooms)) {
    parts.push(`${item.rooms} rm`);
  }
  if (typeof item.baths === "number" && Number.isFinite(item.baths)) {
    parts.push(`${item.baths} ba`);
  }
  if (typeof item.area === "number" && Number.isFinite(item.area)) {
    parts.push(`${Math.round(item.area)} ${item.area_unit ?? "sqft"}`);
  }
  if (item.property_type) {
    parts.push(String(item.property_type));
  }
  return parts.join(" · ");
}

export function listingTitle(item: ListingItem): string {
  const raw = item.address || item.title || item.city || item.id || "Untitled listing";
  return String(raw).replace(/\s+/g, " ").trim();
}

export function countryLabel(codes: string[]): string {
  return codes.map((c) => COUNTRY_NAMES[c.toUpperCase()] ?? c.toUpperCase()).join(", ");
}

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value).replace(/\r?\n/g, " ");
  if (/[",]/.test(str)) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

export function listingsToCsv(items: ListingItem[]): string {
  const headers = [
    "id",
    "source",
    "address",
    "city",
    "region",
    "postal_code",
    "country",
    "price",
    "currency",
    "price_period",
    "beds",
    "baths",
    "area",
    "area_unit",
    "property_type",
    "url",
  ];
  const rows = [headers.join(",")];
  for (const item of items) {
    rows.push(headers.map((h) => escapeCsvCell(item[h])).join(","));
  }
  return rows.join("\n");
}

function escapeMdCell(value: unknown): string {
  return String(value ?? "")
    .replace(/\r?\n/g, " ")
    .replaceAll("|", "\\|")
    .trim();
}

export function listingsToMarkdown(items: ListingItem[]): string {
  const lines = [
    "| Address | Price | Specs | Source | URL |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const item of items) {
    const addr = escapeMdCell(listingTitle(item));
    const price = escapeMdCell(formatPrice(item.price, item.currency, item.price_period));
    const specs = escapeMdCell(formatSpecs(item) || "-");
    const source = escapeMdCell(item.source ?? "-");
    const url = item.url ? `[Open](${item.url})` : "-";
    lines.push(`| ${addr} | ${price} | ${specs} | ${source} | ${url} |`);
  }
  return lines.join("\n");
}

export function buildCurlSnippet(source: string, location: string, kind: ListingKind = "rent", limit = 25): string {
  const body = JSON.stringify({
    source,
    location,
    type: kind,
    limit,
  });
  return [
    "curl -s -X POST https://listingrail.com/v1/listings/search \\",
    "  -H 'X-API-Key: YOUR_LISTINGRAIL_API_KEY' \\",
    "  -H 'Content-Type: application/json' \\",
    `  -d '${body.replaceAll("'", "'\\''")}'`,
  ].join("\n");
}
