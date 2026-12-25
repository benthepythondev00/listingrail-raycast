export type ListingKind = "sale" | "rent";

export interface ListingrailSource {
  source: string;
  countries: string[];
  kinds: ListingKind[];
  filters: string[];
  location: string;
  details: boolean;
  credits_per_row: number;
}

export interface SourcesResponse {
  sources: ListingrailSource[];
}

export interface ListingItem {
  id?: string | null;
  source?: string | null;
  url?: string | null;
  title?: string | null;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  postal_code?: string | null;
  country?: string | null;
  lat?: number | null;
  lng?: number | null;
  price?: number | null;
  currency?: string | null;
  price_period?: string | null;
  beds?: number | null;
  rooms?: number | null;
  baths?: number | null;
  area?: number | null;
  area_unit?: string | null;
  property_type?: string | null;
  listed_at?: string | null;
  last_seen?: string | null;
  is_private?: boolean | null;
  [key: string]: unknown;
}

export interface SearchRequest {
  source: string;
  location: string;
  type?: ListingKind;
  minPrice?: number;
  maxPrice?: number;
  minBeds?: number;
  limit?: number;
}

export interface SearchResponse {
  source: string;
  location: string;
  type?: string;
  count: number;
  credits_used?: number;
  credits_remaining?: number;
  notice?: string;
  upgrade_url?: string;
  listings: ListingItem[];
}

export interface SandboxSampleResponse {
  sandbox: boolean;
  source: string;
  location: string;
  type?: string;
  captured_at?: string;
  count: number;
  listings: ListingItem[];
  available_sources?: string[];
}

export interface FeedDiffRow {
  id?: string | null;
  url?: string | null;
  address?: string | null;
  postal_code?: string | null;
  beds?: number | null;
  price?: number | null;
  old_price?: number | null;
  new_price?: number | null;
}

export interface FeedSampleMonitor {
  monitor_id: number;
  source: string;
  location: string;
  filters?: Record<string, unknown>;
  checked_at?: string | null;
  previous_check?: string | null;
  listings_seen?: number;
  new_count?: number;
  removed_count?: number;
  price_changed_count?: number;
  new?: FeedDiffRow[];
  removed?: FeedDiffRow[];
  price_changed?: FeedDiffRow[];
}

export interface FeedSampleResponse {
  city: string;
  started?: string;
  monitors: FeedSampleMonitor[];
}

export interface MonitorChanges {
  checked_at?: string;
  previous_check?: string;
  listings_seen?: number;
  new?: FeedDiffRow[];
  removed?: FeedDiffRow[];
  price_changed?: FeedDiffRow[];
  note?: string;
}

export interface MonitorItem {
  id: number;
  source: string;
  location: string;
  filters?: Record<string, unknown>;
  webhook_url?: string | null;
  created_at?: string;
  last_checked_at?: string | null;
  changes?: MonitorChanges | null;
}

export interface MonitorsResponse {
  slots: number;
  monitors: MonitorItem[];
}

export interface AccountResponse {
  email: string;
  plan: string;
  billing_interval?: string | null;
  credits_remaining: number;
  credits_used_this_period: number;
  low_credits?: boolean;
}
