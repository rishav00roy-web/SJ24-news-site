/**
 * Machine translation for the stories desk. Import it only from server code
 * (app/story-actions.ts), so the Bhashini keys never reach a browser.
 *
 * 1. Bhashini (Government of India, free): needs BHASHINI_USER_ID and
 *    BHASHINI_API_KEY from bhashini.gov.in → profile → "Generate API key".
 * 2. Fallback: Google Translate's free web endpoints (what the deep-translator
 *    package uses). No key, unofficial, and Google may refuse busy servers.
 * 3. Last resort: MyMemory's free API (small daily allowance).
 */

export type Lang = "as" | "en" | "hi";
export type Engine = "bhashini" | "google" | "mymemory";
export type TranslateResult = { texts: string[]; engine: Engine } | { error: string };

const BHASHINI_CONFIG_URL = "https://meity-auth.ulcacontrib.org/ulca/apis/v0/model/getModelsPipeline";
// MeitY's public pipeline; override only if Bhashini tells you to.
const BHASHINI_PIPELINE_ID = process.env.BHASHINI_PIPELINE_ID || "64392f96daac500b55c543cd";
const TIMEOUT_MS = 25_000;
const CHUNK = 4000; // characters per request, under both services' limits

type Endpoint = { url: string; header: string; key: string; serviceId: string; at: number };
const endpoints = new Map<string, Endpoint>();

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/** Bhashini first asks which server and model to use; that answer is reused for an hour. */
async function bhashiniEndpoint(from: Lang, to: Lang): Promise<Endpoint | null> {
  const userId = process.env.BHASHINI_USER_ID;
  const apiKey = process.env.BHASHINI_API_KEY;
  if (!userId || !apiKey) return null;

  const cached = endpoints.get(`${from}-${to}`);
  if (cached && Date.now() - cached.at < 3_600_000) return cached;

  const language = { sourceLanguage: from, targetLanguage: to };
  const data = await post(
    BHASHINI_CONFIG_URL,
    { userID: userId, ulcaApiKey: apiKey },
    {
      pipelineTasks: [{ taskType: "translation", config: { language } }],
      pipelineRequestConfig: { pipelineId: BHASHINI_PIPELINE_ID },
    },
  );
  const serviceId: string | undefined = data?.pipelineResponseConfig?.[0]?.config?.[0]?.serviceId;
  const api = data?.pipelineInferenceAPIEndPoint;
  if (!serviceId || !api?.callbackUrl || !api?.inferenceApiKey?.value) throw new Error("unexpected config reply");
  const ep: Endpoint = {
    url: api.callbackUrl,
    header: api.inferenceApiKey.name || "Authorization",
    key: api.inferenceApiKey.value,
    serviceId,
    at: Date.now(),
  };
  endpoints.set(`${from}-${to}`, ep);
  return ep;
}

async function bhashini(chunks: string[], from: Lang, to: Lang): Promise<string[] | null> {
  const ep = await bhashiniEndpoint(from, to);
  if (!ep) return null;
  const data = await post(
    ep.url,
    { [ep.header]: ep.key },
    {
      pipelineTasks: [
        { taskType: "translation", config: { language: { sourceLanguage: from, targetLanguage: to }, serviceId: ep.serviceId } },
      ],
      inputData: { input: chunks.map((source) => ({ source })) },
    },
  );
  const out: { target?: string }[] | undefined = data?.pipelineResponse?.[0]?.output;
  if (!out || out.length !== chunks.length || out.some((o) => typeof o.target !== "string")) {
    endpoints.delete(`${from}-${to}`);
    throw new Error("unexpected translation reply");
  }
  return out.map((o) => o.target!.trim());
}

/** Google's free web endpoints, tried in turn: a server that one refuses may pass another. */
const GOOGLE_ENDPOINTS = [
  { url: "https://translate.googleapis.com/translate_a/single?client=gtx&dt=t", shape: "single" },
  { url: "https://clients5.google.com/translate_a/t?client=dict-chrome-ex", shape: "t" },
  { url: "https://translate.google.com/translate_a/single?client=gtx&dt=t", shape: "single" },
] as const;
let googleFirst = 0; // the endpoint that last worked goes first next time

async function googleOnce(endpoint: (typeof GOOGLE_ENDPOINTS)[number], chunk: string, from: Lang, to: Lang): Promise<string> {
  const res = await fetch(`${endpoint.url}&sl=${from}&tl=${to}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" },
    body: new URLSearchParams({ q: chunk }).toString(),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data: unknown = await res.json();
  let text = "";
  if (endpoint.shape === "single") {
    text = ((data as [[string, string][]])[0] ?? []).map((part) => part[0]).join("");
  } else {
    // ["text"] or [["text", "as"]], depending on the day
    const first = (data as unknown[])[0];
    text = typeof first === "string" ? first : Array.isArray(first) ? String(first[0] ?? "") : "";
  }
  if (!text.trim()) throw new Error("empty reply");
  return text.trim();
}

async function google(chunk: string, from: Lang, to: Lang): Promise<string> {
  let last: unknown;
  for (let i = 0; i < GOOGLE_ENDPOINTS.length; i++) {
    const n = (googleFirst + i) % GOOGLE_ENDPOINTS.length;
    try {
      const text = await googleOnce(GOOGLE_ENDPOINTS[n]!, chunk, from, to);
      googleFirst = n;
      return text;
    } catch (e) {
      last = e;
    }
  }
  throw last;
}

/**
 * MyMemory (free, no key): the last resort. Takes up to 500 bytes a request and about
 * 5,000 characters a day per server, or 50,000 with MYMEMORY_EMAIL set.
 */
async function mymemory(chunk: string, from: Lang, to: Lang): Promise<string> {
  const out: string[] = [];
  for (const piece of split(chunk, 150)) {
    const params = new URLSearchParams({ q: piece, langpair: `${from}|${to}` });
    if (process.env.MYMEMORY_EMAIL) params.set("de", process.env.MYMEMORY_EMAIL);
    const res = await fetch(`https://api.mymemory.translated.net/get?${params}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { responseStatus?: number | string; responseData?: { translatedText?: string } };
    const text = data.responseData?.translatedText?.trim();
    if (Number(data.responseStatus) !== 200 || !text || text === piece) throw new Error(`MyMemory: ${text ?? "no reply"}`);
    out.push(text);
  }
  return out.join(" ");
}

/** Splits long text at sentence ends (। . ? !) so each piece fits one request. */
function split(text: string, size = CHUNK): string[] {
  if (text.length <= size) return [text];
  const parts: string[] = [];
  let rest = text;
  while (rest.length > size) {
    const window = rest.slice(0, size);
    const cut = Math.max(window.lastIndexOf("। "), window.lastIndexOf(". "), window.lastIndexOf("? "), window.lastIndexOf("! "));
    const at = cut > size / 2 ? cut + 2 : size;
    parts.push(rest.slice(0, at).trim());
    rest = rest.slice(at);
  }
  if (rest.trim()) parts.push(rest.trim());
  return parts;
}

/**
 * Translates each text on its own and returns them in the same order.
 * Empty texts stay empty and cost nothing.
 */
export async function translateTexts(texts: string[], from: Lang, to: Lang): Promise<TranslateResult> {
  const pieces: { index: number; chunk: string }[] = [];
  texts.forEach((t, index) => {
    const clean = t.trim();
    if (clean) for (const chunk of split(clean)) pieces.push({ index, chunk });
  });
  if (!pieces.length) return { texts: texts.map(() => ""), engine: "bhashini" };

  const join = (translated: string[]) => {
    const out = texts.map(() => [] as string[]);
    pieces.forEach((p, i) => out[p.index]!.push(translated[i]!));
    return out.map((parts) => parts.join(" "));
  };

  try {
    const done = await bhashini(
      pieces.map((p) => p.chunk),
      from,
      to,
    );
    if (done) return { texts: join(done), engine: "bhashini" };
  } catch (e) {
    console.error("Bhashini translation failed, trying Google:", e);
  }

  for (const [engine, run] of [
    ["google", google],
    ["mymemory", mymemory],
  ] as const) {
    try {
      const done: string[] = [];
      for (const p of pieces) done.push(await run(p.chunk, from, to));
      return { texts: join(done), engine };
    } catch (e) {
      console.error(`${engine} translation failed:`, e);
    }
  }
  return { error: "Translation isn't working right now. Try again in a minute, or type the English yourself." };
}
