# Listingrail Changelog

## [Initial Release] - 2026-12-25

- Added **Search Property Listings** (`search-listings`) supporting live queries across 24 portals in 13 countries (`POST /v1/listings/search`) plus instant zero-cost sandbox samples (`GET /v1/sandbox/sample`) without an API key.
- Added **Browse Property Portals** (`browse-portals`) listing all 24 live Listingrail sources (`GET /v1/sources`) with country/kind filtering, location format examples, sample previews, and one-click `curl` snippet export.
- Added **Property Market Changes** (`market-changes`) displaying daily new listings, price changes, and removals from your personal Listingrail monitors (`GET /v1/monitors`) or the keyless Manchester Rightmove and Zoopla daily feed sample (`GET /v1/feed-sample`).
- Added one-action clipboard export for single rows and full result sets as JSON, CSV, and Markdown tables.
