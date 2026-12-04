const CURRENCY_BY_SYMBOL: Readonly<Record<string, string>> = {
  "£": "GBP",
  $: "USD",
  "€": "EUR",
};

const RATING_BY_WORD: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
};

export interface Price {
  amount: number;
  currency: string;
}

export function parsePrice(text: string): Price | null {
  const match = /^([£$€])\s*(\d{1,3}(?:,\d{3})*(?:\.\d+)?|\d+(?:\.\d+)?)$/.exec(text.trim());
  if (!match?.[1] || !match[2]) {
    return null;
  }
  const currency = CURRENCY_BY_SYMBOL[match[1]];
  if (!currency) {
    return null;
  }
  return { amount: Number(match[2].replaceAll(",", "")), currency };
}

export function parseRatingWord(word: string): number | null {
  return RATING_BY_WORD[word.trim().toLowerCase()] ?? null;
}

export function parseAvailableCount(text: string): number | null {
  const normalized = text.replace(/\s+/g, " ").trim();
  const inStock = /\((\d+) available\)/i.exec(normalized);
  if (inStock?.[1]) {
    return Number(inStock[1]);
  }
  if (/^out of stock$/i.test(normalized)) {
    return 0;
  }
  return null;
}
