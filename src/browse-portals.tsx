import { Action, ActionPanel, Color, Icon, List, Toast, showToast, useNavigation } from "@raycast/api";
import { useEffect, useState } from "react";
import { ListingsResultsView } from "./components/ListingsResultsView";
import SearchListingsCommand from "./search-listings";
import { DOCS_URL, SIGNUP_URL, fetchSandboxSample, fetchSources } from "./lib/listingrail-client";
import { buildCurlSnippet, countryLabel } from "./lib/formatters";
import type { ListingKind, ListingrailSource } from "./lib/types";

export default function BrowsePortalsCommand() {
  const { push } = useNavigation();
  const [sources, setSources] = useState<ListingrailSource[]>([]);
  const [kindFilter, setKindFilter] = useState<string>("all");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSources()
      .then((res) => {
        if (active) {
          setSources(res.sources);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : String(err));
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = sources.filter((s) => (kindFilter === "all" ? true : s.kinds.includes(kindFilter as ListingKind)));

  async function previewSample(src: ListingrailSource) {
    const toast = await showToast({ style: Toast.Style.Animated, title: `Fetching ${src.source} sample...` });
    try {
      const sample = await fetchSandboxSample({ source: src.source, type: src.kinds[0] });
      toast.style = Toast.Style.Success;
      toast.title = `Loaded ${sample.count} sample listings`;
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
      toast.title = "Sample unavailable";
      toast.message = err instanceof Error ? err.message : String(err);
    }
  }

  return (
    <List
      isLoading={isLoading}
      isShowingDetail
      navigationTitle="Listingrail Property Portals"
      searchBarPlaceholder="Filter 24 portals by name or country..."
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by listing kind" value={kindFilter} onChange={setKindFilter}>
          <List.Dropdown.Item title="All Kinds (Sale & Rent)" value="all" />
          <List.Dropdown.Item title="Rentals" value="rent" />
          <List.Dropdown.Item title="For Sale" value="sale" />
        </List.Dropdown>
      }
    >
      {errorMessage ? (
        <List.EmptyView icon={Icon.ExclamationMark} title="Could not load portals" description={errorMessage} />
      ) : (
        <List.Section title="Supported Property Portals" subtitle={`${filtered.length} sources`}>
          {filtered.map((src) => {
            const countries = countryLabel(src.countries);
            const curl = buildCurlSnippet(src.source, src.location.split(", e.g.")[0] || "Austin, TX", src.kinds[0] ?? "rent");
            const portalDocsUrl = `https://listingrail.com/sources/${src.source}/`;
            const detailMd = [
              `# ${src.source}`,
              "",
              `**Countries:** ${countries}`,
              `**Kinds:** ${src.kinds.join(", ")}`,
              `**Location format:** ${src.location}`,
              "",
              "## Quickstart curl",
              "```bash",
              curl,
              "```",
            ].join("\n");

            return (
              <List.Item
                key={src.source}
                icon={Icon.Globe}
                title={src.source}
                subtitle={countries}
                accessories={src.kinds.map((k) => ({
                  tag: { value: k, color: k === "rent" ? Color.Blue : Color.Green },
                }))}
                detail={
                  <List.Item.Detail
                    markdown={detailMd}
                    metadata={
                      <List.Item.Detail.Metadata>
                        <List.Item.Detail.Metadata.Label title="Source Key" text={src.source} />
                        <List.Item.Detail.Metadata.Label title="Countries" text={countries} />
                        <List.Item.Detail.Metadata.Label title="Filters" text={src.filters.join(", ") || "location"} />
                        <List.Item.Detail.Metadata.Label
                          title="Details Endpoint"
                          text={src.details ? "Supported" : "Search only"}
                        />
                        <List.Item.Detail.Metadata.Label title="Cost" text={`${src.credits_per_row} credit / listing`} />
                        <List.Item.Detail.Metadata.Link title="Portal Docs" target={portalDocsUrl} text={portalDocsUrl} />
                      </List.Item.Detail.Metadata>
                    }
                  />
                }
                actions={
                  <ActionPanel>
                    <Action title="Preview Free Sandbox Sample" icon={Icon.Eye} onAction={() => previewSample(src)} />
                    <Action.Push
                      title="Open in Search Form"
                      icon={Icon.MagnifyingGlass}
                      target={<SearchListingsCommand initialSource={src.source} initialKind={src.kinds[0] ?? "rent"} />}
                    />
                    <Action.CopyToClipboard title="Copy curl Snippet" content={curl} />
                    <Action.CopyToClipboard title="Copy Source Key" content={src.source} />
                    <Action.OpenInBrowser title="Open Portal Documentation" url={portalDocsUrl} />
                    <Action.OpenInBrowser title="Open Listingrail API Docs" url={DOCS_URL} />
                    <Action.OpenInBrowser title="Get Free API Key (250 Credits/Mo)" url={SIGNUP_URL} />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      )}
    </List>
  );
}
