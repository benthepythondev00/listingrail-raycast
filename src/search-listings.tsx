import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Toast,
  getPreferenceValues,
  openExtensionPreferences,
  showToast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { ListingsResultsView } from "./components/ListingsResultsView";
import {
  ListingrailApiError,
  SIGNUP_URL,
  fetchSandboxSample,
  fetchSources,
  parseLimit,
  parseOptionalNumber,
  searchListings,
} from "./lib/listingrail-client";
import { buildCurlSnippet, countryLabel } from "./lib/formatters";
import type { ListingKind, ListingrailSource } from "./lib/types";

interface SearchFormProps {
  initialSource?: string;
  initialLocation?: string;
  initialKind?: ListingKind;
}

const FALLBACK_SOURCES: ListingrailSource[] = [
  {
    source: "zumper",
    countries: ["US"],
    kinds: ["rent"],
    filters: ["minPrice", "maxPrice", "minBeds"],
    location: "Austin, TX",
    details: false,
    credits_per_row: 1,
  },
  {
    source: "zillow",
    countries: ["US"],
    kinds: ["sale"],
    filters: ["minPrice", "maxPrice", "minBeds"],
    location: "Austin, TX",
    details: false,
    credits_per_row: 1,
  },
  {
    source: "rightmove",
    countries: ["GB"],
    kinds: ["sale", "rent"],
    filters: ["minPrice", "maxPrice", "minBeds"],
    location: "Manchester",
    details: false,
    credits_per_row: 1,
  },
  {
    source: "idealista",
    countries: ["ES", "IT", "PT"],
    kinds: ["sale", "rent"],
    filters: ["minPrice", "maxPrice", "minBeds"],
    location: "Madrid",
    details: false,
    credits_per_row: 1,
  },
];

export default function SearchListingsCommand({
  initialSource = "zumper",
  initialLocation = "Austin, TX",
  initialKind = "rent",
}: SearchFormProps = {}) {
  const prefs = getPreferenceValues<ExtensionPreferences>();
  const { push } = useNavigation();

  const [sources, setSources] = useState<ListingrailSource[]>(FALLBACK_SOURCES);
  const [source, setSource] = useState<string>(initialSource);
  const [location, setLocation] = useState<string>(initialLocation);
  const [kind, setKind] = useState<ListingKind>(initialKind);
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [minBeds, setMinBeds] = useState<string>("");
  const [limit, setLimit] = useState<string>(String(parseLimit(prefs.defaultLimit, 25)));
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    fetchSources()
      .then((res) => {
        if (active && res.sources.length > 0) {
          setSources(res.sources);
        }
      })
      .catch(() => {
        // Keep fallback sources if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedSource = sources.find((s) => s.source === source);

  async function runSandboxPreview() {
    setIsLoading(true);
    const toast = await showToast({ style: Toast.Style.Animated, title: `Loading ${source} sandbox sample...` });
    try {
      const sample = await fetchSandboxSample({ source, type: kind });
      toast.style = Toast.Style.Success;
      toast.title = `Loaded ${sample.count} zero-cost sample listings`;
      push(
        <ListingsResultsView
          title={`${sample.source} — ${sample.location}`}
          subtitle="Sandbox Sample (0 credits)"
          listings={sample.listings}
          isSandbox
        />,
      );
    } catch (err) {
      toast.style = Toast.Style.Failure;
      toast.title = "Sandbox preview failed";
      toast.message = err instanceof Error ? err.message : String(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit() {
    const apiKey = (prefs.apiKey ?? "").trim();
    if (!apiKey) {
      await runSandboxPreview();
      return;
    }
    if (!location.trim()) {
      await showToast({ style: Toast.Style.Failure, title: "Enter a city, ZIP/postcode, or portal search URL" });
      return;
    }

    setIsLoading(true);
    const toast = await showToast({
      style: Toast.Style.Animated,
      title: `Searching ${source} in ${location.trim()}...`,
    });
    try {
      const res = await searchListings(apiKey, {
        source,
        location: location.trim(),
        type: kind,
        minPrice: parseOptionalNumber(minPrice),
        maxPrice: parseOptionalNumber(maxPrice),
        minBeds: parseOptionalNumber(minBeds),
        limit: parseLimit(limit, 25),
      });
      toast.style = Toast.Style.Success;
      toast.title = `Found ${res.count} listings`;
      push(
        <ListingsResultsView
          title={`${res.source} — ${res.location}`}
          subtitle={`${res.type ?? kind} search`}
          listings={res.listings}
          creditsUsed={res.credits_used}
          creditsRemaining={res.credits_remaining}
          notice={res.notice}
        />,
      );
    } catch (err) {
      toast.style = Toast.Style.Failure;
      toast.title = err instanceof ListingrailApiError ? `API Error (${err.status})` : "Search failed";
      toast.message = err instanceof Error ? err.message : String(err);
    } finally {
      setIsLoading(false);
    }
  }

  const hasKey = Boolean((prefs.apiKey ?? "").trim());
  const curlSnippet = buildCurlSnippet(source, location || "Austin, TX", kind, parseLimit(limit, 25));

  return (
    <Form
      isLoading={isLoading}
      navigationTitle="Search Property Listings"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={hasKey ? "Run Live Search" : "Preview Sandbox Sample (No Key)"}
            icon={Icon.MagnifyingGlass}
            onSubmit={handleSubmit}
          />
          <Action title="Preview Zero-Cost Sandbox Sample" icon={Icon.Eye} onAction={runSandboxPreview} />
          <Action.CopyToClipboard title="Copy curl Command" content={curlSnippet} />
          <Action title="Configure Listingrail API Key" icon={Icon.Key} onAction={openExtensionPreferences} />
          <Action.OpenInBrowser title="Get Free API Key (250 Credits/Mo)" url={SIGNUP_URL} />
        </ActionPanel>
      }
    >
      <Form.Description
        title="Mode"
        text={
          hasKey
            ? "Live API key active (1 credit = 1 listing returned; failed portal calls cost 0 credits)."
            : "No API key configured. Submitting loads a zero-cost sandbox sample, or add a free key (250 credits/mo) in Preferences."
        }
      />
      <Form.Dropdown id="source" title="Portal" value={source} onChange={setSource}>
        {sources.map((s) => (
          <Form.Dropdown.Item
            key={s.source}
            value={s.source}
            title={`${s.source} (${countryLabel(s.countries)} · ${s.kinds.join("/")})`}
          />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="location"
        title="Location"
        placeholder={selectedSource?.location ?? "Austin, TX"}
        value={location}
        onChange={setLocation}
      />
      <Form.Dropdown id="kind" title="Listing Kind" value={kind} onChange={(val) => setKind(val as ListingKind)}>
        <Form.Dropdown.Item value="rent" title="Rent" />
        <Form.Dropdown.Item value="sale" title="Sale" />
      </Form.Dropdown>
      <Form.TextField id="minPrice" title="Min Price" placeholder="Optional (e.g. 1500)" value={minPrice} onChange={setMinPrice} />
      <Form.TextField id="maxPrice" title="Max Price" placeholder="Optional (e.g. 3500)" value={maxPrice} onChange={setMaxPrice} />
      <Form.TextField id="minBeds" title="Min Bedrooms" placeholder="Optional (e.g. 2)" value={minBeds} onChange={setMinBeds} />
      <Form.TextField id="limit" title="Max Listings (1-500)" placeholder="25" value={limit} onChange={setLimit} />
    </Form>
  );
}
