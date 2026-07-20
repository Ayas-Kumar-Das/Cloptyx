export type SafeContentLink = { label: string; url: string };

const namedEntities: Record<string, string> = {
  amp: "&",
  apos: "'",
  gt: ">",
  hellip: "...",
  lt: "<",
  nbsp: " ",
  quot: '"',
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
};

export function decodeHtmlEntities(value: string | null | undefined) {
  if (!value) return "";
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith("#")) {
      const hexadecimal = entity[1]?.toLowerCase() === "x";
      const codePoint = Number.parseInt(entity.slice(hexadecimal ? 2 : 1), hexadecimal ? 16 : 10);
      return Number.isFinite(codePoint) && codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : "";
    }
    return namedEntities[entity.toLowerCase()] ?? match;
  });
}

export function plainTextFromHtml(value: string | null | undefined) {
  return decodeHtmlEntities(value)
    .replace(/<\s*br\s*\/?\s*>/gi, "\n")
    .replace(/<\s*li\b[^>]*>/gi, "\n- ")
    .replace(/<\/(p|div|ol|ul|li|h[1-6])\s*>/gi, "\n")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function extractSafeLinks(value: string | null | undefined): SafeContentLink[] {
  if (!value) return [];
  const links: SafeContentLink[] = [];
  const pattern = /<a\b[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (const match of value.matchAll(pattern)) {
    try {
      const url = new URL(decodeHtmlEntities(match[1]));
      if (url.protocol !== "https:" && url.protocol !== "http:") continue;
      links.push({ label: plainTextFromHtml(match[2]) || url.hostname, url: url.toString() });
    } catch {
      continue;
    }
  }
  return links.filter((link, index) => links.findIndex((item) => item.url === link.url) === index);
}

export function safeExternalUrl(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(decodeHtmlEntities(value));
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export function extractLists(value: string | null | undefined) {
  if (!value) return [];
  return [...value.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((match) => plainTextFromHtml(match[1])).filter(Boolean);
}

export function recommendationSummary(value: string | null | undefined, maximumLength = 180) {
  const text = plainTextFromHtml(value).replace(/\n+/g, " ");
  if (text.length <= maximumLength) return text;
  return `${text.slice(0, maximumLength - 3).trimEnd()}...`;
}

export function safeSpreadsheetCell(value: unknown) {
  const text = value === null || value === undefined ? "" : String(value);
  return /^[=+\-@]/.test(text) ? `'${text}` : text;
}
