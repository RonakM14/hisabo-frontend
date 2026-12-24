import { session } from "./session";
import type { Transaction } from "./types";

export type Merchant = { id: string; name: string; logo?: string | null; aliases?: string[] };
export type MerchantSettings = {
  revision: number;
  custom: Merchant[];
  aliases: Record<string, string>;
  transactions: Record<string, string>;
};
export const emptyMerchants = (): MerchantSettings => ({
  revision: 0,
  custom: [],
  aliases: {},
  transactions: {},
});

const brands: [string, string, string[]][] = [
  ["airbnb", "Airbnb", []],
  ["apple", "Apple", ["apple com bill", "itunes com bill", "apple store"]],
  ["doordash", "DoorDash", ["door dash"]],
  ["ebay", "eBay", []],
  ["etsy", "Etsy", []],
  ["mcdonalds", "McDonald’s", ["mcdonald s"]],
  ["netflix", "Netflix", ["netflix com"]],
  ["paypal", "PayPal", []],
  ["shell", "Shell", ["shell oil", "shell service station"]],
  ["spotify", "Spotify", []],
  ["starbucks", "Starbucks", []],
  ["target", "Target", ["target com", "target store"]],
  ["uber", "Uber", ["uber trip"]],
  ["ubereats", "Uber Eats", ["uber eats", "ubereats"]],
  ["venmo", "Venmo", []],
];

export const knownMerchants: Merchant[] = brands.map(([id, name, aliases]) => ({
  id,
  name,
  aliases,
  logo: import.meta.env.BASE_URL + "merchants/" + id + ".svg",
}));

export function merchantKey(description: string) {
  return description
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const exactOnly = new Set(["apple", "target", "shell"]);
export function merchantResolver(catalog: Merchant[] = knownMerchants) {
  const entries = new Map(catalog.map(item => [item.id, item]));
  const patterns = catalog.flatMap(item => [item.name, ...(item.aliases ?? [])]
    .map(alias => ({ item, key: merchantKey(alias) })))
    .filter(pattern => pattern.key)
    .sort((a, b) => b.key.length - a.key.length);
  return (t: Pick<Transaction, "id" | "type" | "description">, settings: MerchantSettings): Merchant | undefined => {
    const selected = merchantSelection(t, settings);
    if (selected !== "automatic")
      return settings.custom.find(item => item.id === selected) ?? entries.get(selected);
    if (t.type === "INCOME") return;
    const description = merchantKey(t.description).replace(/^(?:sq|tst) /, "");
    return patterns.find(p => description === p.key || (
      description.startsWith(p.key + " ") &&
      (!exactOnly.has(p.key) || /^\d/.test(description.slice(p.key.length + 1)))
    ))?.item;
  };
}

export function merchantSelection(
  t: Pick<Transaction, "id" | "description">,
  settings: MerchantSettings,
) {
  const key = merchantKey(t.description);
  if (Object.hasOwn(settings.transactions, t.id))
    return settings.transactions[t.id];
  return Object.hasOwn(settings.aliases, key)
    ? settings.aliases[key]
    : "automatic";
}

export const resolveMerchant = merchantResolver();

export function setMerchantMatch(
  settings: MerchantSettings,
  transaction: Pick<Transaction, "id" | "description">,
  selection: string,
  remember: boolean,
): MerchantSettings {
  const transactions = { ...settings.transactions };
  const aliases = { ...settings.aliases };
  const key = merchantKey(transaction.description);
  delete transactions[transaction.id];
  if (remember && key) {
    if (selection === "automatic") delete aliases[key];
    else
      Object.defineProperty(aliases, key, {
        value: selection,
        enumerable: true,
        configurable: true,
        writable: true,
      });
  } else if (selection === "automatic" && Object.hasOwn(aliases, key)) {
    // Bypass a remembered alias for this transaction, without changing other matches.
    transactions[transaction.id] = "automatic";
  } else if (selection !== "automatic") {
    transactions[transaction.id] = selection;
  }
  return { ...settings, transactions, aliases };
}

export function merchantStorageKey(profileId: string) {
  return "hisabo.merchants.v1:" + encodeURIComponent(profileId);
}

export function loadMerchantSettings(profileId: string): MerchantSettings {
  if (session.mode === "google") return emptyMerchants();
  try {
    const raw = localStorage.getItem(merchantStorageKey(profileId));
    if (raw) {
      const data = JSON.parse(raw);
      if (Array.isArray(data?.custom) && data.aliases && data.transactions)
        return { ...data, revision: 0 };
    }
  } catch {
    /* A blocked store should not prevent the ledger from opening. */
  }
  return emptyMerchants();
}
