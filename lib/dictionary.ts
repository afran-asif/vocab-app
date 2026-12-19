import { z } from "zod";
import { ipaToBengali } from "./ipa-to-bengali";
import { prisma } from "./prisma";
import { lookupWithAi, type AiEntry } from "./ai-dictionary";

export type DictionaryResult = {
  term: string;
  pronunciation: string;
  partOfSpeech: string;
  meaning: string;
  meaningBn?: string;
  example: string;
  synonyms: string[];
};

/* ---------- Source 1: dictionaryapi.dev ---------- */

const entrySchema = z.object({
  word: z.string(),
  phonetic: z.string().optional(),
  phonetics: z
    .array(z.object({ text: z.string().optional() }))
    .optional()
    .default([]),
  meanings: z.array(
    z.object({
      partOfSpeech: z.string(),
      definitions: z.array(
        z.object({
          definition: z.string(),
          example: z.string().optional(),
          synonyms: z.array(z.string()).optional().default([]),
        }),
      ),
    }),
  ),
});

async function lookupFreeDictionary(term: string): Promise<DictionaryResult | null> {
  const url = `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(term)}`;
  const response = await fetch(url, { cache: "no-store" });

  if (response.status === 404) return null; // word sotti nai
  if (!response.ok) throw new Error(`Free Dictionary API ${response.status}`);

  const parsed = z.array(entrySchema).safeParse(await response.json());
  if (!parsed.success) throw new Error("Free Dictionary: unexpected response shape");

  const entry = parsed.data[0];
  const meaning = entry?.meanings[0];
  const definition = meaning?.definitions[0];
  if (!entry || !meaning || !definition) return null;

  return {
    term: entry.word,
    pronunciation:
      entry.phonetic ?? entry.phonetics.find((item) => item.text)?.text ?? "",
    partOfSpeech: meaning.partOfSpeech,
    meaning: meaning.definitions
      .slice(0, 2)
      .map((item) => item.definition.replace(/[.;\s]+$/, ""))
      .join(", "),
    example: definition.example ?? "",
    synonyms: definition.synonyms.slice(0, 5),
  };
}

/* ---------- Source 2 (fallback): Wiktionary ---------- */

const wiktionarySchema = z.object({
  en: z
    .array(
      z.object({
        partOfSpeech: z.string(),
        definitions: z.array(
          z.object({
            definition: z.string(),
            examples: z.array(z.string()).optional().default([]),
          }),
        ),
      }),
    )
    .optional()
    .default([]),
});

// Wiktionary-r text-e HTML tag thake, seta bad diye plain text banay
function stripHtml(html: string): string {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

async function lookupWiktionary(term: string): Promise<DictionaryResult | null> {
  const url = `https://en.wiktionary.org/api/rest_v1/page/definition/${encodeURIComponent(term)}`;
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      // Wikimedia chay request-e ekta descriptive User-Agent thakuk
      "User-Agent": "vocab-app/1.0 (personal learning project; your-email-or-github-link)",
      Accept: "application/json",
    },
  });

  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Wiktionary API ${response.status}`);

  const parsed = wiktionarySchema.safeParse(await response.json());
  if (!parsed.success) throw new Error("Wiktionary: unexpected response shape");

  for (const entry of parsed.data.en) {
    const definitions = entry.definitions
      .map((item) => ({
        text: stripHtml(item.definition),
        example: item.examples[0] ? stripHtml(item.examples[0]) : "",
      }))
      .filter((item) => item.text);

    if (definitions.length === 0) continue;

    return {
      term,
      pronunciation: "", // Wiktionary response-e pronunciation nai
      partOfSpeech: entry.partOfSpeech.toLowerCase(),
      meaning: definitions
        .slice(0, 2)
        .map((item) => item.text.replace(/[.;\s]+$/, ""))
        .join(", "),
      example: definitions.find((item) => item.example)?.example ?? "",
      synonyms: [], // eitao nai
    };
  }

  return null;
}

const BENGALI_SCRIPT = /[\u0980-\u09FF]/;

async function translateToBengali(text: string): Promise<string> {
  const clean = text.trim();
  if (!clean) return "";

  try {
    const params = new URLSearchParams({
      q: clean.slice(0, 100),
      langpair: "en|bn",
    });
    if (process.env.MYMEMORY_EMAIL) params.set("de", process.env.MYMEMORY_EMAIL);

    const response = await fetch(
      `https://api.mymemory.translated.net/get?${params}`,
      { cache: "no-store" },
    );
    if (!response.ok) return "";

    const data = await response.json();
    if (Number(data?.responseStatus) !== 200) return "";

    const candidates: unknown[] = [
      data?.responseData?.translatedText,
      ...(Array.isArray(data?.matches)
        ? data.matches.map((match: { translation?: unknown }) => match.translation)
        : []),
    ];

    const best = candidates.find(
      (item): item is string =>
        typeof item === "string" &&
        BENGALI_SCRIPT.test(item) &&
        !item.toUpperCase().includes("MYMEMORY WARNING"),
    );

    return best?.trim() ?? "";
  } catch (error) {
    console.error("[translate] failed:", error);
    return "";
  }
}

/* ---------- Public function ---------- */

async function lookupFromDictionaries(term: string): Promise<DictionaryResult | null> {
  const clean = term.trim().toLowerCase();

  let result: DictionaryResult | null;
  try {
    result = await lookupFreeDictionary(clean);
    if (result) console.log(`[lookup] "${clean}" → dictionaryapi.dev`);
  } catch (error) {
    console.error("[dictionary] primary failed, trying Wiktionary:", error);
    result = await lookupWiktionary(clean);
    if (result) console.log(`[lookup] "${clean}" → Wiktionary`);
  }
  

  if (!result) return null;

  const meaningBn = await translateToBengali(result.term);
  return {
    ...result,
    pronunciation: ipaToBengali(result.pronunciation),
    meaningBn,
  };
}

// Prompt ba model bodlale ei number-ta barao
const CACHE_VERSION = 2;
const cacheKey = (term: string) => `v${CACHE_VERSION}:${term}`;
/* ---------- AI + cache ---------- */

const cachedSchema = z.object({
  term: z.string(),
  pronunciation: z.string(),
  partOfSpeech: z.string(),
  meaning: z.string(),
  meaningBn: z.string().optional(),
  example: z.string(),
  synonyms: z.array(z.string()),
});

// Shudhu English akhor, space, hyphen, apostrophe. Cache-e nonsense jete debe na
function isValidTerm(term: string): boolean {
  return /^[a-z][a-z' -]{0,39}$/.test(term);
}

function fromAi(ai: AiEntry, fallbackTerm: string): DictionaryResult {
  return {
    term: ai.term.trim().toLowerCase() || fallbackTerm,
    pronunciation: ai.pronunciationBn.trim(),
    partOfSpeech: ai.partOfSpeech.trim().toLowerCase(),
    meaning: ai.meaningEn.trim(),
    meaningBn: ai.meaningBn.trim(),
    example: ai.example.trim(),
    synonyms: ai.synonyms.slice(0, 5),
  };
}

async function readCache(key: string): Promise<DictionaryResult | null> {
  try {
    const row = await prisma.wordLookup.findUnique({ where: { term: key } });
    if (!row) return null;
    const parsed = cachedSchema.safeParse(row.data);
    return parsed.success ? parsed.data : null;
  } catch (error) {
    console.error("[cache] read failed:", error);
    return null;
  }
}

async function writeCache(key: string, result: DictionaryResult) {
  try {
    const data = JSON.parse(JSON.stringify(result));
    await prisma.wordLookup.upsert({
      where: { term: key },
      update: { data },
      create: { term: key, data },
    });
  } catch (error) {
    console.error("[cache] write failed:", error);
  }
}

export async function lookupWord(term: string): Promise<DictionaryResult | null> {
  const clean = term.trim().toLowerCase();
  if (!isValidTerm(clean)) return null;

  // 1. Cache
  const cached = await readCache(cacheKey(clean));
  if (cached) {
    console.log(`[lookup] "${clean}" → cache`);
    return cached;
  }

  // 2. AI
  try {
    const ai = await lookupWithAi(clean);
    if (!ai) return null; // AI bollo eta English word na

    const result = fromAi(ai, clean);
    console.log(`[lookup] "${clean}" → AI (Gemini)`);
    await writeCache(cacheKey(clean), result);
    return result;

  }  catch (error) {
    console.error("[ai] failed, falling back to dictionaries:", error);
  }

  // 3. Ager dictionary API-gulo
  console.log(`[lookup] "${clean}" → dictionary fallback`);
  return lookupFromDictionaries(clean);
}

// Cache bypass kore AI diye notun kore toiri, tarpor cache-e overwrite
export async function regenerateWord(term: string): Promise<DictionaryResult | null> {
  const clean = term.trim().toLowerCase();
  if (!isValidTerm(clean)) return null;

  const ai = await lookupWithAi(clean, { temperature: 0.8 });
  if (!ai) return null;

  const result = fromAi(ai, clean);
  await writeCache(cacheKey(clean), result);
  return result;
}

/* ---------- Bangla → English ---------- */

// Bangla script, space, hyphen. Bangla word na hole cache-e jabe na
const BANGLA_TERM = /^[\u0980-\u09FF][\u0980-\u09FF\s-]{0,59}$/;

export function isValidBanglaTerm(term: string): boolean {
  return BANGLA_TERM.test(term.trim());
}

// Bangla input-er jonno dictionary API nai, tai sudhu AI. Cache prefix alada.
// Prompt bodlale ei prefix-er version (v1) barao
const BANGLA_CACHE_PREFIX = "bn2en:v1:";

export async function lookupBanglaWord(term: string): Promise<DictionaryResult | null> {
  const clean = term.trim().replace(/\s+/g, " ");
  if (!isValidBanglaTerm(clean)) return null;

  const key = `${BANGLA_CACHE_PREFIX}${clean}`;
  const cached = await readCache(key);
  if (cached) {
    console.log(`[lookup] "${clean}" → cache (bn-en)`);
    return cached;
  }

  // Bangla-r jonno dictionary fallback nai — AI fail korle null
  const ai = await lookupWithAi(clean, { direction: "bn-en" });
  if (!ai) return null;

  const result = fromAi(ai, clean);
  console.log(`[lookup] "${clean}" → AI (Gemini, bn-en)`);
  await writeCache(key, result);
  return result;
}