import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  ListingrailApiError,
  buildAuthHeaders,
  parseLimit,
  parseOptionalNumber,
  searchListings,
} from "../src/lib/listingrail-client.ts";
import {
  buildCurlSnippet,
  countryLabel,
  formatPrice,
  formatSpecs,
  listingTitle,
  listingsToCsv,
  listingsToMarkdown,
} from "../src/lib/formatters.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

test("parseLimit clamps values into 1..500", () => {
  assert.equal(parseLimit("25"), 25);
  assert.equal(parseLimit("0", 30), 30);
  assert.equal(parseLimit("-5", 15), 15);
  assert.equal(parseLimit("9999"), 500);
  assert.equal(parseLimit("abc", 20), 20);
});

test("parseOptionalNumber parses currency-like strings safely", () => {
  assert.equal(parseOptionalNumber("2,500"), 2500);
  assert.equal(parseOptionalNumber("  "), undefined);
  assert.equal(parseOptionalNumber("-10"), undefined);
  assert.equal(parseOptionalNumber("3.5"), 3.5);
});

test("buildAuthHeaders adds X-API-Key only when present", () => {
  const keyless = buildAuthHeaders("");
  assert.equal("X-API-Key" in keyless, false);
  const authed = buildAuthHeaders(" re_test_123 ");
  assert.equal(authed["X-API-Key"], "re_test_123");
});

test("formatPrice handles currencies and rental periods", () => {
  assert.equal(formatPrice(2890, "USD", "month"), "$2,890/mo");
  assert.equal(formatPrice(380000, "GBP", null), "£380,000");
  assert.equal(formatPrice(990000, "EUR"), "€990,000");
  assert.equal(formatPrice(null, "USD"), "Price N/A");
});

test("formatSpecs and listingTitle normalize listing fields", () => {
  const item = {
    address: "149 New Montgomery St\nSan Francisco, CA",
    beds: 2,
    baths: 1.5,
    area: 920,
    area_unit: "sqft",
    property_type: "Apartment",
  };
  assert.equal(listingTitle(item), "149 New Montgomery St San Francisco, CA");
  assert.equal(formatSpecs(item), "2 bd · 1.5 ba · 920 sqft · Apartment");
  assert.equal(formatSpecs({ beds: 0 }), "Studio");
});

test("listingsToCsv escapes commas and quotes per RFC 4180", () => {
  const csv = listingsToCsv([
    {
      id: "1",
      source: "zumper",
      address: '100 Main St, "Unit 4B"',
      city: "Austin",
      region: "TX",
      postal_code: "78701",
      country: "US",
      price: 2100,
      currency: "USD",
      price_period: "month",
      beds: 1,
      baths: 1,
      area: 700,
      area_unit: "sqft",
      property_type: "Apartment",
      url: "https://example.com/1",
    },
  ]);
  const lines = csv.split("\n");
  assert.equal(lines.length, 2);
  assert.ok(lines[1].includes('"100 Main St, ""Unit 4B"""'));
});

test("listingsToMarkdown escapes pipes and emits valid table", () => {
  const md = listingsToMarkdown([
    {
      address: "Apt 4 | Downtown",
      price: 2200,
      currency: "USD",
      price_period: "month",
      beds: 2,
      source: "zumper",
      url: "https://listingrail.com/",
    },
  ]);
  assert.ok(md.includes("Apt 4 \\| Downtown"));
  assert.ok(md.includes("$2,200/mo"));
  assert.ok(md.includes("[Open](https://listingrail.com/)"));
});

test("countryLabel and buildCurlSnippet produce valid output", () => {
  assert.equal(countryLabel(["US", "CA"]), "United States, Canada");
  const curl = buildCurlSnippet("rightmove", "Manchester", "sale", 10);
  assert.ok(curl.includes("https://listingrail.com/v1/listings/search"));
  assert.ok(curl.includes('"source":"rightmove"'));
});

test("searchListings rejects empty API key with ListingrailApiError 401", async () => {
  await assert.rejects(
    () => searchListings("", { source: "zumper", location: "Austin, TX" }),
    (err) => err instanceof ListingrailApiError && err.status === 401 && err.code === "missing_api_key",
  );
});

test("package.json satisfies Raycast Store manifest requirements", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(repoRoot, "package.json"), "utf8"));
  assert.equal(pkg.$schema, "https://www.raycast.com/schemas/extension.json");
  assert.equal(pkg.license, "MIT");
  assert.ok(Array.isArray(pkg.commands) && pkg.commands.length === 3);
  assert.ok(pkg.keywords.length <= 12);
  assert.ok(fs.existsSync(path.join(repoRoot, "assets", pkg.icon)));
  for (const cmd of pkg.commands) {
    assert.ok(fs.existsSync(path.join(repoRoot, "src", `${cmd.name}.tsx`)), `Missing command file for ${cmd.name}`);
  }
});
