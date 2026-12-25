import { Action, ActionPanel, Color, Icon, List } from "@raycast/api";
import { PRICING_URL, SIGNUP_URL } from "../lib/listingrail-client";
import { formatPrice, formatSpecs, listingTitle, listingsToCsv, listingsToMarkdown } from "../lib/formatters";
import type { ListingItem } from "../lib/types";

interface ListingsResultsViewProps {
  title: string;
  subtitle?: string;
  listings: ListingItem[];
  isSandbox?: boolean;
  creditsUsed?: number;
  creditsRemaining?: number;
  notice?: string;
}

export function ListingsResultsView({
  title,
  subtitle,
  listings,
  isSandbox = false,
  creditsUsed,
  creditsRemaining,
  notice,
}: ListingsResultsViewProps) {
  const allJson = JSON.stringify(listings, null, 2);
  const allCsv = listingsToCsv(listings);
  const allMd = listingsToMarkdown(listings);

  const sectionSubtitle = [
    `${listings.length} listing${listings.length === 1 ? "" : "s"}`,
    isSandbox ? "Zero-cost sandbox sample" : undefined,
    typeof creditsUsed === "number" ? `${creditsUsed} credits used` : undefined,
    typeof creditsRemaining === "number" ? `${creditsRemaining.toLocaleString("en-US")} remaining` : undefined,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <List navigationTitle={title} isShowingDetail searchBarPlaceholder="Filter listings by address, city, or type...">
      <List.Section title={subtitle ?? title} subtitle={sectionSubtitle}>
        {listings.map((item, idx) => {
          const itemTitle = listingTitle(item);
          const priceLabel = formatPrice(item.price, item.currency, item.price_period);
          const specsLabel = formatSpecs(item);
          const rowJson = JSON.stringify(item, null, 2);
          const mdLines = [
            `# ${itemTitle}`,
            "",
            `**${priceLabel}**${specsLabel ? ` — ${specsLabel}` : ""}`,
            "",
            notice ? `> ${notice}\n` : "",
            "```json",
            rowJson,
            "```",
          ].filter((line) => line !== "");

          return (
            <List.Item
              key={`${item.source ?? "lr"}-${item.id ?? idx}`}
              icon={Icon.House}
              title={itemTitle}
              subtitle={specsLabel}
              accessories={[
                {
                  tag: {
                    value: priceLabel,
                    color: isSandbox ? Color.Blue : Color.Green,
                  },
                },
              ]}
              detail={
                <List.Item.Detail
                  markdown={mdLines.join("\n")}
                  metadata={
                    <List.Item.Detail.Metadata>
                      <List.Item.Detail.Metadata.Label title="Price" text={priceLabel} />
                      {item.source && <List.Item.Detail.Metadata.Label title="Portal" text={String(item.source)} />}
                      {item.city && (
                        <List.Item.Detail.Metadata.Label
                          title="Location"
                          text={[item.city, item.region, item.postal_code, item.country].filter(Boolean).join(", ")}
                        />
                      )}
                      {specsLabel && <List.Item.Detail.Metadata.Label title="Specs" text={specsLabel} />}
                      {item.last_seen && (
                        <List.Item.Detail.Metadata.Label title="Last Seen" text={String(item.last_seen)} />
                      )}
                      {item.url && (
                        <List.Item.Detail.Metadata.Link
                          title="Portal Listing"
                          target={String(item.url)}
                          text="Open on Portal"
                        />
                      )}
                    </List.Item.Detail.Metadata>
                  }
                />
              }
              actions={
                <ActionPanel>
                  <ActionPanel.Section title="Listing">
                    {item.url && <Action.OpenInBrowser title="Open Listing in Browser" url={String(item.url)} />}
                    <Action.CopyToClipboard title="Copy Listing JSON" content={rowJson} />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="Export All Results">
                    <Action.CopyToClipboard title="Copy All as JSON" content={allJson} />
                    <Action.CopyToClipboard title="Copy All as CSV" content={allCsv} />
                    <Action.CopyToClipboard title="Copy All as Markdown Table" content={allMd} />
                  </ActionPanel.Section>
                  <ActionPanel.Section title="Listingrail">
                    <Action.OpenInBrowser title="Get Free API Key (250 Credits/Mo)" url={SIGNUP_URL} />
                    <Action.OpenInBrowser title="View Listingrail Pricing" url={PRICING_URL} />
                  </ActionPanel.Section>
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="No listings returned"
        description="Try broadening your location, price range, or bedroom filter."
      />
    </List>
  );
}
