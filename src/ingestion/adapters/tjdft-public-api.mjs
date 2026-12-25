import { setTimeout as delay } from 'node:timers/promises';
import { hasRestrictedAccess } from './publicity.mjs';

// Only read-only searches and document retrievals are safe to repeat.
export async function readTjdft(url, init, consume, {
  fetchImpl = globalThis.fetch, wait = delay, signal = init.signal,
} = {}) {
  for (let attempt = 0; ; attempt++) {
    signal?.throwIfAborted();
    const timeout = AbortSignal.timeout(30000);
    const requestSignal = signal ? AbortSignal.any([timeout, signal]) : timeout;
    let backoff = 1000 * 2 ** attempt;
    try {
      const response = await fetchImpl(url, { ...init, signal: requestSignal });
      if (attempt === 2 || ![408, 429, 500, 502, 503, 504].includes(response.status)) {
        return await consume(response);
      }
      const retryAfter = response.headers?.get('retry-after');
      if (retryAfter) {
        const ms = /^\d+$/.test(retryAfter) ? 1000 * Number(retryAfter) : Date.parse(retryAfter) - Date.now();
        if (ms > 60000) return await consume(response);
        if (Number.isFinite(ms)) backoff = Math.max(ms, backoff);
      }
      await response.body?.cancel();
    } catch (error) {
      signal?.throwIfAborted();
      const code = error.cause?.code ?? error.code;
      const transient = timeout.aborted || error.name === 'TimeoutError' ||
        ['ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT',
         'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_BODY_TIMEOUT', 'UND_ERR_SOCKET'].includes(code);
      if (!transient || attempt === 2) throw error;
    }
    await wait(backoff, undefined, { signal });
  }
}

export function reviewedDecision(decision) {
  return ['confirmada_por_humano', 'corrigida_apos_revisao'].includes(decision.revisao?.status);
}

const ENDPOINT = 'https://jurisdf.tjdft.jus.br/api/v1/pesquisa';
const DETAIL_BASE = 'https://jurisdf.tjdft.jus.br/acordaos';

export class TjdfPublicApiError extends Error {
  constructor(code, message, details = {}) { super(message); this.name = 'TjdfPublicApiError'; this.code = code; this.details = details; }
}

const assertPage = (pagina, tamanho) => {
  if (!Number.isInteger(pagina) || pagina < 0) throw new TjdfPublicApiError('invalid_page', 'pagina must be a non-negative integer');
  if (!Number.isInteger(tamanho) || tamanho < 1 || tamanho > 1000) throw new TjdfPublicApiError('invalid_page_size', 'tamanho must be between 1 and 1000');
};

export function buildTjdfDecisionUrl(record) {
  if (hasRestrictedAccess(record) || String(record?.base ?? '').toLowerCase() !== 'acordaos') return null;
  if (!record?.identificador || !record?.uuid) return null;
  return `${DETAIL_BASE}/${encodeURIComponent(record.identificador)}/inteiro-teor/${encodeURIComponent(record.uuid)}`;
}

export function normalizeTjdfRecord(record, { batchId = 'tjdft-api' } = {}) {
  if (hasRestrictedAccess(record)) return null;
  const process = record?.processo ?? null;
  const sourceUrl = buildTjdfDecisionUrl(record);
  const fullText = typeof record?.inteiroTeor === 'string' ? record.inteiroTeor.trim() : '';
  const hasFullText = record?.possuiInteiroTeor === true || fullText.length > 0;
  const stableKey = record?.uuid || record?.identificador || process || `seq-${record?.sequencial ?? 'unknown'}`;
  return {
    candidate_id: `cand-tjdft-${String(stableKey).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    batch_id: batchId,
    status: hasFullText && sourceUrl ? 'retrieved' : 'discovered',
    synthetic: false,
    discovery: { source: 'tjdft_public_api', endpoint: ENDPOINT, query_result: true },
    identity: {
      tribunal: 'TJDFT', processo: process, uuid: record?.uuid ?? null, identificador: record?.identificador ?? null,
      tipo_decisao: record?.base === 'acordaos' ? 'acordao' : record?.base ?? null,
      orgao_julgador: record?.descricaoOrgaoJulgador ?? record?.descricaoOrgao ?? null,
      relator: record?.nomeRelator ?? null,
      data_julgamento: record?.dataJulgamento ?? null,
      data_publicacao: record?.dataPublicacao ?? null,
    },
    source: {
      natureza: 'jurisprudencia_oficial', recuperado_via: 'portal_tribunal',
      url_original: sourceUrl, url_inteiro_teor: sourceUrl, api_endpoint: ENDPOINT,
      consultado_em: new Date().toISOString().slice(0, 10),
      possui_inteiro_teor: hasFullText,
    },
    text: { ementa: record?.ementa ?? null, inteiro_teor: fullText || null, inteiro_teor_html: record?.inteiroTeorHtml ?? null },
    deduplication: { status: 'pending', keys: [process, record?.uuid, record?.identificador].filter(Boolean) },
    classification: { status: 'pending', terms: record?.marcadores?.termosAuxiliares ?? [] },
    review: { decision: 'pending', final: false },
    publishability: { eligible_source: Boolean(sourceUrl && hasFullText), reason: sourceUrl && hasFullText ? null : 'official_full_text_or_detail_url_missing' },
  };
}

export async function searchTjdf({ query, termosAcessorios = [], pagina = 0, tamanho = 10, fetchImpl = globalThis.fetch, signal } = {}) {
  if (typeof query !== 'string' || !query.trim()) throw new TjdfPublicApiError('invalid_query', 'query is required');
  if (!Array.isArray(termosAcessorios)) throw new TjdfPublicApiError('invalid_filters', 'termosAcessorios must be an array');
  assertPage(pagina, tamanho);
  if (typeof fetchImpl !== 'function') throw new TjdfPublicApiError('fetch_unavailable', 'fetch implementation is required');
  const payload = await readTjdft(ENDPOINT, {
    method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/json' },
    body: JSON.stringify({ query: query.trim(), termosAcessorios, pagina, tamanho }), signal,
  }, async response => {
    if (!response.ok) throw new TjdfPublicApiError('http_error', `TJDFT API returned ${response.status}`, { status: response.status });
    return response.json();
  }, { fetchImpl });
  const raw = Array.isArray(payload.registros) ? payload.registros : [];
  const records = raw.filter(record => !hasRestrictedAccess(record));
  return { endpoint: ENDPOINT, hits: payload.hits ?? 0, returned: raw.length, pagina, tamanho, agregacoes: payload.agregacoes ?? payload['agregações'] ?? {}, records, candidates: records.map(record => normalizeTjdfRecord(record, { batchId: `tjdft-${Date.now()}` })) };
}
