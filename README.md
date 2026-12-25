# Listingrail for Raycast

**Listingrail for Raycast** is an MIT-licensed Raycast extension for macOS and Windows that queries live real-estate and rental listings from 24 property portals across 13 countries through the [Listingrail API](https://listingrail.com/). You can browse portals, preview unredacted sandbox samples, and inspect daily market diffs without an API key, or add a free key (250 monthly credits) to run live searches and export results as JSON, CSV, or Markdown.

## Why query property portals from Raycast instead of switching tabs?

Proptech engineers, analysts, and brokers often need a quick rent comp, price-drop check, or structured JSON sample from Zillow, Rightmove, Idealista, or ImmoScout24 without opening four portal tabs or writing a one-off script. Listingrail normalizes 24 sources into one JSON schema (`price`, `currency`, `beds`, `baths`, `area`, `address`, `url`) at 1 credit per returned listing, with failed portal reads billed at 0 credits. This extension puts those endpoints directly into the Raycast launcher with local encrypted key storage.

## What commands are included?

1. **Search Property Listings (`search-listings`)** — Run live sale or rental searches across 24 portals with optional price, bedroom, and row-limit filters, or preview instant zero-cost sandbox samples (`GET /v1/sandbox/sample`) before adding a key. Inspect every listing in Raycast's split List + Detail view and copy one row or the full result set as JSON, CSV, or a Markdown table.
2. **Browse Property Portals (`browse-portals`)** — Fetch the live portal directory (`GET /v1/sources`, no key required), filter by country or sale/rent kind, check supported filters and location formats, preview a sample from any portal, or copy a ready-to-run `curl` request.
3. **Property Market Changes (`market-changes`)** — View daily new listings, price changes, and removed listings. Without a key, it loads the live Manchester Rightmove and Zoopla feed sample (`GET /v1/feed-sample`). With a key, it loads your active Listingrail monitors (`GET /v1/monitors`) and current credit balance (`GET /v1/account`).

## Which property portals are supported?

All 24 sources return the same normalized listing schema via `https://listingrail.com/v1/listings/search`:

| Region | Country | Source keys | Kinds |
|---|---|---|---|
| North America | United States | `zillow`, `zillow-rentals`, `realtor`, `redfin`, `redfin-rentals`, `zumper`, `padmapper`, `apartments-com`, `craigslist` | Sale & Rent |
| North America | Canada | `padmapper` | Rent |
| United Kingdom & Ireland | UK, Ireland | `rightmove`, `zoopla`, `daft` | Sale & Rent |
| Western & Southern Europe | Spain, Italy, Portugal, France, Netherlands | `idealista`, `fotocasa`, `immobiliare`, `imovirtual`, `leboncoin`, `funda` | Sale & Rent |
| Central & Northern Europe | Germany, Poland, Sweden | `immobilienscout24`, `kleinanzeigen`, `otodom`, `hemnet` | Sale & Rent |
| Middle East | UAE | `bayut`, `propertyfinder` | Sale & Rent |

## How do I install and run it in Raycast?

### Local installation (works today on macOS and Windows)

```bash
git clone https://github.com/benthepythondev00/listingrail-raycast.git
cd listingrail-raycast
npm install
npm run dev
```

1. Open Raycast and run **Browse Property Portals** or **Property Market Changes** right away (no API key needed).
2. To run custom live searches or inspect your personal monitors, get a free API key (250 credits/month) at [listingrail.com/signup/](https://listingrail.com/signup/) and paste it into the extension's **Listingrail API Key** preference.

### Publishing to the Raycast Extensions Store

This extension follows the official [Raycast Extension Guidelines](https://developers.raycast.com/basics/prepare-an-extension-for-store) and validates against `https://www.raycast.com/schemas/extension.json`:

```bash
npm run typecheck
npm test
npm run build
npm run publish
```

## Pricing and usage transparency

- **Keyless endpoints** (`/v1/sources`, `/v1/sandbox/sample`, `/v1/feed-sample`): free, no API key required.
- **Free API key**: 250 credits per 30-day period (1 credit = 1 listing returned; failed portal calls cost 0 credits).
- **Paid plans**: $9 top-up pack (2,500 credits), Starter ($49/mo, 25,000 credits), Growth ($149/mo, 90,000 credits), and Team / Feed ($499/mo, 250,000 credits + 25 unmetered daily monitors). Full details: [listingrail.com/pricing/](https://listingrail.com/pricing/).

## Verification and testing

Typed API client logic, query normalization, error handling (including HTTP 402 credit exhaustion), CSV/Markdown exporters, and manifest validation are verified with automated Node.js 22 tests:

```bash
npm run typecheck
npm test
```

## License and links

Released under the [MIT License](LICENSE). Built and maintained by [Listingrail](https://listingrail.com/).

- API Documentation: [listingrail.com/docs/](https://listingrail.com/docs/)
- OpenAPI Reference: [listingrail.com/reference](https://listingrail.com/reference)
- Remote MCP Server: [listingrail.com/mcp/](https://listingrail.com/mcp/)
- Free API Key Signup: [listingrail.com/signup/](https://listingrail.com/signup/)
