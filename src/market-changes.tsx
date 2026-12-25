import {
  Action,
  ActionPanel,
  Color,
  Icon,
  List,
  getPreferenceValues,
  openExtensionPreferences,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { PRICING_URL, SIGNUP_URL, fetchAccount, fetchFeedSample, fetchMonitors } from "./lib/listingrail-client";
import { formatPrice } from "./lib/formatters";
import type { AccountResponse, FeedDiffRow, FeedSampleResponse, MonitorItem } from "./lib/types";

interface DiffSection {
  key: string;
  title: string;
  subtitle: string;
  currency: string;
  rows: Array<{ kind: "new" | "price_changed" | "removed"; row: FeedDiffRow }>;
}

function currencyForSource(source: string): string {
  if (source === "rightmove" || source === "zoopla") return "GBP";
  if (["idealista", "immobiliare", "immobilienscout24", "kleinanzeigen", "fotocasa", "funda", "leboncoin", "daft", "imovirtual"].includes(source)) {
    return "EUR";
  }
  if (source === "bayut" || source === "propertyfinder") return "AED";
  if (source === "hemnet") return "SEK";
  if (source === "otodom") return "PLN";
  return "USD";
}

function flattenDiffRows(
  newRows: FeedDiffRow[] = [],
  priceChanged: FeedDiffRow[] = [],
  removed: FeedDiffRow[] = [],
): DiffSection["rows"] {
  return [
    ...priceChanged.map((row) => ({ kind: "price_changed" as const, row })),
    ...newRows.map((row) => ({ kind: "new" as const, row })),
    ...removed.map((row) => ({ kind: "removed" as const, row })),
  ];
}

export default function MarketChangesCommand() {
  const prefs = getPreferenceValues<ExtensionPreferences>();
  const apiKey = (prefs.apiKey ?? "").trim();

  const [sections, setSections] = useState<DiffSection[]>([]);
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [modeLabel, setModeLabel] = useState<string>("Loading...");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        if (apiKey) {
          const [acct, monRes] = await Promise.all([fetchAccount(apiKey), fetchMonitors(apiKey)]);
          if (!active) return;
          setAccount(acct);
          setModeLabel(
            `${acct.plan} plan · ${acct.credits_remaining.toLocaleString("en-US")} credits left · ${monRes.monitors.length}/${monRes.slots} monitors`,
          );
          if (monRes.monitors.length > 0) {
            setSections(
              monRes.monitors.map((m: MonitorItem) => ({
                key: `monitor-${m.id}`,
                title: `${m.source} — ${m.location}`,
                subtitle: m.last_checked_at ? `Checked ${m.last_checked_at}` : "Pending first check",
                currency: currencyForSource(m.source),
                rows: flattenDiffRows(m.changes?.new, m.changes?.price_changed, m.changes?.removed),
              })),
            );
            setIsLoading(false);
            return;
          }
        }

        const sample: FeedSampleResponse = await fetchFeedSample();
        if (!active) return;
        setModeLabel(apiKey ? `No personal monitors yet — showing live ${sample.city} feed sample` : `Keyless live ${sample.city} daily feed sample`);
        setSections(
          sample.monitors.map((m) => ({
            key: `sample-${m.monitor_id}`,
            title: `${m.source} — ${m.location}`,
            subtitle: `+${m.new_count ?? 0} new · ${m.price_changed_count ?? 0} price changes · -${m.removed_count ?? 0} removed`,
            currency: currencyForSource(m.source),
            rows: flattenDiffRows(m.new, m.price_changed, m.removed),
          })),
        );
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [apiKey]);

  return (
    <List
      isLoading={isLoading}
      navigationTitle="Property Market Changes"
      searchBarPlaceholder="Filter new listings, price changes, or removals..."
    >
      {errorMessage ? (
        <List.EmptyView icon={Icon.ExclamationMark} title="Could not load market changes" description={errorMessage} />
      ) : (
        sections.map((section) => (
          <List.Section key={section.key} title={section.title} subtitle={`${section.subtitle} · ${modeLabel}`}>
            {section.rows.slice(0, 60).map(({ kind, row }, idx) => {
              const title = (row.address ?? row.id ?? "Property").replace(/\s+/g, " ").trim();
              const priceText =
                kind === "price_changed"
                  ? `${formatPrice(row.old_price, section.currency)} -> ${formatPrice(row.new_price, section.currency)}`
                  : formatPrice(row.price, section.currency);
              const badge =
                kind === "new"
                  ? { value: "NEW", color: Color.Green }
                  : kind === "price_changed"
                    ? { value: "PRICE", color: Color.Orange }
                    : { value: "REMOVED", color: Color.Red };

              return (
                <List.Item
                  key={`${section.key}-${kind}-${row.id ?? idx}`}
                  icon={kind === "price_changed" ? Icon.Tag : kind === "new" ? Icon.PlusCircle : Icon.MinusCircle}
                  title={title}
                  subtitle={row.beds !== null && row.beds !== undefined ? `${row.beds} bd` : undefined}
                  accessories={[{ text: priceText }, { tag: badge }]}
                  actions={
                    <ActionPanel>
                      {row.url && <Action.OpenInBrowser title="Open Listing in Browser" url={row.url} />}
                      <Action.CopyToClipboard title="Copy Change JSON" content={JSON.stringify({ kind, ...row }, null, 2)} />
                      <Action title="Configure Listingrail API Key" icon={Icon.Key} onAction={openExtensionPreferences} />
                      <Action.OpenInBrowser
                        title={account ? "View Listingrail Plans" : "Get Free API Key (250 Credits/Mo)"}
                        url={account ? PRICING_URL : SIGNUP_URL}
                      />
                    </ActionPanel>
                  }
                />
              );
            })}
          </List.Section>
        ))
      )}
    </List>
  );
}
