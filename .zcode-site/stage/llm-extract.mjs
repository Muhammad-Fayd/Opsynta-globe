/**
 * LLM extraction route — server half of the Quick Intelligence Input pipeline.
 *
 * Shared by static-server.mjs (deployed site) and vite.config.ts (dev/preview).
 * Takes pasted/fetched/PDF text and asks an OpenAI-compatible chat model to
 * return records that follow the Opsynta `IntelligenceRecord` contract
 * (src/types.ts). The model never returns coordinates — only place-name hints;
 * the browser-side hydrator (src/services/extraction/llm.ts) resolves those
 * against the verified gazetteer and keeps the human Review step mandatory.
 *
 * Configuration (environment variables — the key never reaches the browser):
 *   OPSYNTA_LLM_API_KEY  (fallback: OPENAI_API_KEY)
 *   OPSYNTA_LLM_BASE_URL default https://api.openai.com/v1
 *   OPSYNTA_LLM_MODEL    default gpt-4o-mini
 *   OPSYNTA_LLM_TIMEOUT_MS default 45000
 *
 * When no key is configured the route answers { ok:false, status:'not-configured' }
 * and the client silently falls back to the rule-based pipeline.
 */

const CATEGORIES = ['shipment', 'country_intel', 'carrier_insight', 'port_info', 'agent_network', 'rates_transit', 'maritime_event', 'general_note'];
const CONFIDENCE = ['explicit', 'source-reported', 'inferred', 'low'];
const MAX_SOURCE_CHARS = 12000;
const MAX_RECORDS = 25;

const nullableString = { type: ['string', 'null'] };
const nullableNumber = { type: ['number', 'null'] };

function payloadSchema(properties) {
  return {
    type: 'object',
    additionalProperties: false,
    required: Object.keys(properties),
    properties,
  };
}

const SHIPMENT_PAYLOAD = payloadSchema({
  commodity: nullableString,
  mode: { type: ['string', 'null'], enum: ['sea', 'air', 'land', 'unknown', null] },
  pol: nullableString,
  pod: nullableString,
  shipping_line: nullableString,
  equipment_type: nullableString,
  quantity: nullableNumber,
  weight: nullableString,
  status: nullableString,
  etd: nullableString,
  eta: nullableString,
});

const COUNTRY_PAYLOAD = payloadSchema({
  preferred_carriers: { type: 'array', items: { type: 'string' } },
  freight_insights: nullableString,
  transit_time_insights: nullableString,
  logistics_notes: nullableString,
  registered_agents: nullableNumber,
});

const EVENT_PAYLOAD = payloadSchema({
  event_type: nullableString,
  description: nullableString,
  affected_area: nullableString,
  event_date: nullableString,
  event_status: { type: ['string', 'null'], enum: ['monitoring', 'active', 'resolved', null] },
  expiry_date: nullableString,
});

const RATES_PAYLOAD = payloadSchema({
  carrier: nullableString,
  rate: nullableString,
  transit_time: nullableString,
  route: nullableString,
  scope_note: nullableString,
});

const AGENT_PAYLOAD = payloadSchema({
  company: nullableString,
  contact: nullableString,
  location: nullableString,
});

const PORT_PAYLOAD = payloadSchema({
  note: nullableString,
  restrictions: nullableString,
});

const NOTE_PAYLOAD = payloadSchema({ note: nullableString });

const RECORD_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: [
    'category',
    'subject',
    'country_code',
    'confidence',
    'extraction_note',
    'missing_fields',
    'publication_date',
    'related_location',
    'related_company',
    'payload',
    'geo',
  ],
  properties: {
    category: { type: 'string', enum: CATEGORIES },
    subject: { type: 'string' },
    country_code: nullableString,
    confidence: { type: 'string', enum: CONFIDENCE },
    extraction_note: { type: 'string' },
    missing_fields: { type: 'array', items: { type: 'string' } },
    publication_date: nullableString,
    related_location: nullableString,
    related_company: nullableString,
    payload: { anyOf: [SHIPMENT_PAYLOAD, COUNTRY_PAYLOAD, EVENT_PAYLOAD, RATES_PAYLOAD, AGENT_PAYLOAD, PORT_PAYLOAD, NOTE_PAYLOAD] },
    geo: {
      type: 'object',
      additionalProperties: false,
      required: ['location_name', 'alternate_names', 'role'],
      properties: {
        location_name: nullableString,
        alternate_names: { type: 'array', items: { type: 'string' } },
        role: { type: 'string', enum: ['pol', 'pod', 'event', 'port', 'country', 'none'] },
      },
    },
  },
};

export const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['records'],
  properties: {
    records: { type: 'array', items: RECORD_SCHEMA },
  },
};

export const SYSTEM_PROMPT = `You are Opsynta's logistics intelligence extraction engine. Convert the submitted source into zero or more structured records that strictly follow the Opsynta IntelligenceRecord contract.

Extraction rules:
1. Only extract facts explicitly supported by the source text. Never invent numbers, dates, places, carriers, companies or contacts. If something is not stated, omit it (null/empty) and list it in missing_fields.
2. Preserve claim scope: a rate, transit time or carrier preference reported for one lane/date is NOT a general market ranking. Put the scope in payload.scope_note or extraction_note.
3. Keep event dates separate from publication dates. Use YYYY-MM-DD for every date or null. Today's date is not a source date.
4. country_code must be an ISO 3166-1 alpha-2 code in uppercase, or null.
5. payload must match the chosen category exactly:
   - shipment: { commodity, mode (sea|air|land|unknown), pol, pod, shipping_line, equipment_type, quantity, weight, status, etd, eta }
   - country_intel: { preferred_carriers (string[]), freight_insights, transit_time_insights, logistics_notes, registered_agents }
   - maritime_event: { event_type, description, affected_area, event_date, event_status (monitoring|active|resolved), expiry_date }
   - rates_transit or carrier_insight: { carrier, rate, transit_time, route, scope_note }
   - agent_network: { company, contact, location }
   - port_info: { note, restrictions }
   - general_note: { note }
   Use null (or [] for arrays) for every field the source does not state.
6. geo is a placement hint only — NEVER output coordinates. geo.location_name is the single most relevant port / chokepoint / city named in the source (plain place name, e.g. "Hamburg", "Strait of Hormuz", "Montreal"); geo.alternate_names lists other place names mentioned; geo.role describes the role of location_name: "pol" (origin port), "pod" (destination port), "event" (location of a maritime event), "port" (port the info is about), "country" (only a country is known), "none" otherwise. If no concrete place is named, use null / "none" — do not guess a nearby port.
7. In a shipment payload, pol and pod are plain place names taken from the source (e.g. "Shanghai", "Hamburg"), not codes.
8. subject: short specific title (max ~90 characters), e.g. "Shanghai → Hamburg — Electronics containers" or "Strait of Hormuz — Navigation alert".
9. confidence: "explicit" when directly stated in the source, "source-reported" when attributed to a source/rumour, "inferred" when derived, "low" when weak.
10. extraction_note: 1-2 sentences summarising what the source actually says (preserve scope). missing_fields: names of important contract fields the source does not provide (e.g. "ETA", "Equipment / weight").
11. Split distinct shipments, events, rates or insights into separate records; never duplicate the same fact.
12. If nothing meaningful can be extracted, return exactly one record with category "general_note", confidence "low".
${'Respond with a single JSON object only, no markdown: { "records": [ ... ] }. Each record has exactly these keys: category, subject, country_code, confidence, extraction_note, missing_fields, publication_date, related_location, related_company, payload, geo.'}`;

function providerConfig() {
  return {
    key: process.env.OPSYNTA_LLM_API_KEY || process.env.OPENAI_API_KEY || '',
    baseUrl: (process.env.OPSYNTA_LLM_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: process.env.OPSYNTA_LLM_MODEL || 'gpt-4o-mini',
    timeoutMs: Number(process.env.OPSYNTA_LLM_TIMEOUT_MS || 45000),
  };
}

function contentToText(content) {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) {
    return content
      .map((part) => (typeof part === 'string' ? part : part && typeof part.text === 'string' ? part.text : ''))
      .join('\n');
  }
  return '';
}

function parseJsonRecords(raw) {
  let text = String(raw || '').trim();
  // Tolerate ```json fences some providers add even in JSON mode.
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      parsed = JSON.parse(text.slice(start, end + 1));
    } catch {
      return null;
    }
  }
  const records = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.records) ? parsed.records : null;
  return records ? records.slice(0, MAX_RECORDS) : null;
}

async function callModel(config, messages, responseFormat) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.key}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0,
        max_tokens: 3000,
        messages,
        response_format: responseFormat,
      }),
      signal: controller.signal,
    });
    const text = await res.text();
    let data = null;
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
    return { status: res.status, ok: res.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Handle a POST /api/extract body. Returns { status, json } for the HTTP layer.
 * The client applies its own hydration/validation and falls back to the
 * rule-based pipeline whenever ok !== true.
 */
export async function handleLlmExtract(body) {
  const text = typeof body?.text === 'string' ? body.text.trim() : '';
  if (text.length < 10) {
    return { status: 400, json: { ok: false, status: 'bad-request', message: 'Missing text (at least a sentence).' } };
  }

  const config = providerConfig();
  if (!config.key) {
    return {
      status: 200,
      json: {
        ok: false,
        status: 'not-configured',
        message: 'LLM extraction is not configured (set OPSYNTA_LLM_API_KEY). Falling back to rule-based extraction.',
      },
    };
  }

  const sourceType = ['text', 'url', 'pdf'].includes(body?.source_type) ? body.source_type : 'text';
  const meta = [];
  if (body?.title) meta.push(`Title: ${String(body.title).slice(0, 200)}`);
  if (body?.url) meta.push(`URL: ${String(body.url).slice(0, 500)}`);
  meta.push(`Source type: ${sourceType}`);

  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: `${meta.join('\n')}\n\n--- SOURCE TEXT ---\n${text.slice(0, MAX_SOURCE_CHARS)}` },
  ];

  const schemaFormat = {
    type: 'json_schema',
    json_schema: { name: 'opsynta_intelligence_records', strict: true, schema: RESPONSE_SCHEMA },
  };

  try {
    let result = await callModel(config, messages, schemaFormat);
    // Some OpenAI-compatible providers reject json_schema — retry in plain JSON mode.
    if (!result.ok && (result.status === 400 || result.status === 422 || result.status === 404)) {
      result = await callModel(config, messages, { type: 'json_object' });
    }
    if (!result.ok) {
      const detail = result.data?.error?.message ? String(result.data.error.message).slice(0, 200) : `HTTP ${result.status}`;
      return { status: 200, json: { ok: false, status: 'llm-error', message: `The extraction model returned an error (${detail}). Falling back to rule-based extraction.` } };
    }
    const content = contentToText(result.data?.choices?.[0]?.message?.content);
    const records = parseJsonRecords(content);
    if (!records) {
      return { status: 200, json: { ok: false, status: 'llm-error', message: 'The extraction model did not return valid JSON. Falling back to rule-based extraction.' } };
    }
    return { status: 200, json: { ok: true, model: config.model, records } };
  } catch (err) {
    const aborted = err?.name === 'AbortError';
    return {
      status: 200,
      json: {
        ok: false,
        status: 'llm-error',
        message: aborted
          ? 'The extraction model timed out. Falling back to rule-based extraction.'
          : 'The extraction model could not be reached. Falling back to rule-based extraction.',
      },
    };
  }
}
