import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_HTML_LENGTH = 2_500_000;
const MAX_DESCRIPTION_LENGTH = 16_000;

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function decodeHtml(value: string) {
  const entities: Record<string, string> = {
    amp: "&",
    apos: "'",
    copy: "(c)",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
    rsquo: "'",
    lsquo: "'",
    rdquo: '"',
    ldquo: '"',
  };

  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([a-f0-9]+);/gi, (_, code: string) =>
      String.fromCharCode(Number.parseInt(code, 16)),
    )
    .replace(/&([a-z]+);/gi, (_, key: string) => entities[key.toLowerCase()] ?? " ");
}

function cleanText(value: string) {
  return decodeHtml(value)
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripHtml(value: string) {
  return cleanText(
    value
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<(br|p|div|li|h[1-6]|section|article|tr)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
}

function getTagContent(html: string, tag: string) {
  const match = html.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return match?.[1] ? stripHtml(match[1]) : "";
}

function getMeta(html: string, names: string[]) {
  for (const name of names) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["'][^>]*>`,
      "i",
    );
    const alternateRegex = new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["'][^>]*>`,
      "i",
    );
    const match = html.match(regex) ?? html.match(alternateRegex);
    if (match?.[1]) return cleanText(match[1]);
  }
  return "";
}

function readString(value: unknown): string {
  if (typeof value === "string") return stripHtml(value);
  if (isRecord(value) && typeof value.name === "string") return stripHtml(value.name);
  return "";
}

function flattenJsonLd(value: unknown): JsonRecord[] {
  if (Array.isArray(value)) return value.flatMap(flattenJsonLd);
  if (!isRecord(value)) return [];
  const graph = Array.isArray(value["@graph"]) ? value["@graph"].flatMap(flattenJsonLd) : [];
  return [value, ...graph];
}

function findJobPosting(records: JsonRecord[]) {
  return records.find((record) => {
    const type = record["@type"];
    if (Array.isArray(type)) {
      return type.some((item) => String(item).toLowerCase() === "jobposting");
    }
    return String(type).toLowerCase() === "jobposting";
  });
}

function parseJsonLd(html: string) {
  const scripts = html.matchAll(
    /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  );
  const records: JsonRecord[] = [];

  for (const script of scripts) {
    const raw = decodeHtml(script[1] ?? "").trim();
    if (!raw) continue;
    try {
      records.push(...flattenJsonLd(JSON.parse(raw) as unknown));
    } catch {
      continue;
    }
  }

  return findJobPosting(records);
}

function readLocation(value: unknown): string {
  const locations = Array.isArray(value) ? value : [value];
  const labels = locations
    .map((location) => {
      if (!isRecord(location)) return "";
      const address = isRecord(location.address) ? location.address : location;
      return [
        readString(address.addressLocality),
        readString(address.addressRegion),
        readString(address.addressCountry),
      ]
        .filter(Boolean)
        .join(", ");
    })
    .filter(Boolean);

  return labels[0] ?? "";
}

function inferFromTitle(title: string) {
  const cleaned = title.replace(/\s+/g, " ").trim();
  const separators = [" chez ", " at ", " - ", " | ", " · "];
  for (const separator of separators) {
    const [first, ...rest] = cleaned.split(separator);
    if (first && rest.length) {
      return { title: first.trim(), company: rest.join(separator).trim() };
    }
  }
  return { title: cleaned, company: "" };
}

function hostIsBlocked(hostname: string) {
  const host = hostname.toLowerCase();
  return (
    host === "localhost" ||
    host.endsWith(".local") ||
    host === "0.0.0.0" ||
    host === "::1" ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
  );
}

function extractJob(html: string, finalUrl: string) {
  const url = new URL(finalUrl);
  const sourceName = url.hostname.replace(/^www\./, "");
  const jobPosting = parseJsonLd(html);
  const pageTitle =
    readString(jobPosting?.title) ||
    getMeta(html, ["og:title", "twitter:title"]) ||
    getTagContent(html, "title");
  const inferred = inferFromTitle(pageTitle);
  const company =
    readString(jobPosting?.hiringOrganization) ||
    getMeta(html, ["og:site_name", "application-name"]) ||
    inferred.company;
  const location = readLocation(jobPosting?.jobLocation);
  const description =
    readString(jobPosting?.description) ||
    getMeta(html, ["description", "og:description", "twitter:description"]) ||
    stripHtml(html);
  const title = inferred.title || pageTitle;
  const warning =
    description.length < 500
      ? "Extraction partielle : le site a peut-être masqué l'offre. Colle le texte complet si le résultat est trop court."
      : "";

  return {
    title: title.slice(0, 160),
    company: company.slice(0, 120),
    location: location.slice(0, 120),
    description: cleanText(
      [title, company, location, description].filter(Boolean).join("\n\n"),
    ).slice(0, MAX_DESCRIPTION_LENGTH),
    finalUrl,
    sourceName,
    warning,
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { url?: unknown };
    if (typeof body.url !== "string" || !body.url.trim()) {
      return NextResponse.json({ error: "Lien d'offre manquant." }, { status: 400 });
    }

    const target = new URL(body.url.trim());
    if (!["http:", "https:"].includes(target.protocol) || hostIsBlocked(target.hostname)) {
      return NextResponse.json(
        { error: "Lien refusé. Utilise une URL publique en http ou https." },
        { status: 400 },
      );
    }

    const response = await fetch(target.toString(), {
      headers: {
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "accept-language": "fr-FR,fr;q=0.9,en;q=0.8",
        "user-agent":
          "Mozilla/5.0 (compatible; CVRedactionStudio/1.0; +https://cv-redaction-studio.vercel.app)",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(12_000),
    });

    const contentLength = Number(response.headers.get("content-length") ?? 0);
    if (contentLength > MAX_HTML_LENGTH) {
      return NextResponse.json(
        { error: "La page est trop lourde à analyser automatiquement." },
        { status: 413 },
      );
    }

    if (!response.ok) {
      return NextResponse.json(
        {
          error:
            "Impossible de lire cette offre automatiquement. Colle le texte de l'annonce dans le champ fiche de poste.",
        },
        { status: 502 },
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html") && !contentType.includes("application/xhtml")) {
      return NextResponse.json(
        { error: "Ce lien ne renvoie pas une page HTML d'offre d'emploi." },
        { status: 415 },
      );
    }

    const html = await response.text();
    return NextResponse.json(extractJob(html.slice(0, MAX_HTML_LENGTH), response.url));
  } catch {
    return NextResponse.json(
      {
        error:
          "Analyse du lien impossible. Les sites comme LinkedIn peuvent bloquer l'extraction ; colle alors le texte de l'annonce.",
      },
      { status: 500 },
    );
  }
}
