import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDatajudDiscoveryQuery, buildDatajudEndpoint, normalizeDatajudHit, searchDatajud } from '../../src/ingestion/adapters/datajud-public-api.mjs';
import { buildTjdfDecisionUrl, normalizeTjdfRecord, searchTjdf, readTjdft, reviewedDecision } from '../../src/ingestion/adapters/tjdft-public-api.mjs';

test('TJDFT monta URL oficial de inteiro teor apenas para acórdãos completos', () => {
  const record = { base: 'acordaos', identificador: '2155686', uuid: 'e4dd1375-043b-4a25-b0d3-b88329ad9450', possuiInteiroTeor: true, inteiroTeor: 'texto' };
  assert.equal(buildTjdfDecisionUrl(record), 'https://jurisdf.tjdft.jus.br/acordaos/2155686/inteiro-teor/e4dd1375-043b-4a25-b0d3-b88329ad9450');
  assert.equal(buildTjdfDecisionUrl({ base: 'decisoes', identificador: '1', uuid: 'x' }), null);
});

test('TJDFT normaliza registro elegível sem publicar conteúdo bruto', () => {
  const candidate = normalizeTjdfRecord({ base: 'acordaos', identificador: '1', uuid: 'abc', processo: '0710000-00.2025.8.07.0001', possuiInteiroTeor: true, inteiroTeor: 'inteiro', nomeRelator: 'RELATOR', descricaoOrgaoJulgador: '1ª TURMA CÍVEL' });
  assert.equal(candidate.status, 'retrieved');
  assert.equal(candidate.publishability.eligible_source, true);
  assert.equal(candidate.identity.tribunal, 'TJDFT');
});

test('TJDFT pesquisa usa POST, paginação e filtros oficiais', async () => {
  let request;
  const result = await searchTjdf({ query: 'RMC', pagina: 2, tamanho: 20, termosAcessorios: [{ campo: 'descricaoClasseCnj', valor: 'APELAÇÃO CÍVEL' }], fetchImpl: async (url, init) => { request = { url, init }; return { ok: true, async json() { return { hits: 1, registros: [{ base: 'acordaos', identificador: '1', uuid: 'u', processo: '0710000-00.2025.8.07.0001', possuiInteiroTeor: true, inteiroTeor: 'x' }] }; } }; } });
  assert.equal(result.hits, 1); assert.equal(result.candidates[0].status, 'retrieved');
  assert.equal(request.init.method, 'POST'); assert.deepEqual(JSON.parse(request.init.body).pagina, 2); assert.equal(JSON.parse(request.init.body).tamanho, 20);
});

test('Datajud constrói endpoint, Query DSL e Authorization sem fixar chave no código', () => {
  assert.equal(buildDatajudEndpoint('tjdft'), 'https://api-publica.datajud.cnj.jus.br/api_publica_tjdft/_search');
  const body = buildDatajudDiscoveryQuery({ text: 'seguro prestamista', size: 100 });
  assert.equal(body.size, 100); assert.ok(body.sort); assert.ok(body.query.bool.must[0].multi_match);
});

test('Datajud normaliza metadados como enriquecimento, não como fonte canônica', () => {
  const value = normalizeDatajudHit({ _id: 'x', _source: { tribunal: 'TJDFT', numeroProcesso: '07100000020258070001', assuntos: [{ codigo: 1, nome: 'Cartão consignado' }], movimentos: [] } });
  assert.equal(value.tribunal, 'TJDFT'); assert.equal(value.canonical_source_required, true);
});

test('Datajud exige API key e envia o cabeçalho correto', async () => {
  let auth;
  await searchDatajud({ tribunalAlias: 'tjdft', apiKey: 'test-key', body: { size: 10, query: { match_all: {} } }, fetchImpl: async (_url, init) => { auth = init.headers.Authorization; return { ok: true, async json() { return { hits: { total: { value: 0 }, hits: [] } }; } }; } });
  assert.equal(auth, 'APIKey test-key');
  await assert.rejects(searchDatajud({ tribunalAlias: 'tjdft', body: {} , fetchImpl: async () => ({}) }), { code: 'api_key_missing' });
});

test('TJDFT tolera timeout e 503 com limite, sem repetir erro permanente', async () => {
  const delays = [];
  let calls = 0;
  const value = await readTjdft('https://jurisdf.tjdft.jus.br', {}, r => r.status, {
    wait: async ms => delays.push(ms),
    fetchImpl: async () => {
      calls++;
      if (calls === 1) throw new TypeError('fetch failed', { cause: { code: 'UND_ERR_CONNECT_TIMEOUT' } });
      return { status: calls === 2 ? 503 : 200 };
    }
  });
  assert.equal(value, 200);
  assert.deepEqual(delays, [1000, 2000]);
  calls = 0;
  await assert.rejects(searchTjdf({query:'RMC', fetchImpl: async () => { calls++; return {ok:false, status:403}; }}), {code:'http_error'});
  assert.equal(calls, 1);
  calls = 0;
  assert.equal(await readTjdft('https://jurisdf.tjdft.jus.br', {}, r => r.status, {
    wait: async () => {}, fetchImpl: async () => { calls++; return {status:503}; }
  }), 503);
  assert.equal(calls, 3);
});

test('coleta preserva decisões revisadas, sem aprovar os próximos lotes', () => {
  for (const status of ['confirmada_por_humano', 'corrigida_apos_revisao'])
    assert.equal(reviewedDecision({revisao:{status}}), true);
  assert.equal(reviewedDecision({revisao:{status:'automatizada_pendente_revisao_humana'}}), false);
  assert.equal(reviewedDecision({}), false);
});


test('publicidade: busca DataJud devolve apenas itens com nível explicitamente público', async () => {
  const hits = [0, '0', 1, null, undefined].map((nivelSigilo, i) => ({_id: 'synthetic-'+i, _source:{nivelSigilo}}));
  hits.push({_id:'synthetic-denied',_source:{nivelSigilo:0,segredoJustica:true}});
  const result = await searchDatajud({tribunalAlias:'tjdft',apiKey:'test-key',body:{size:10},fetchImpl:async()=>({ok:true,json:async()=>({hits:{hits}})})});
  assert.equal(result.raw_hits.length,2);
  assert.equal(result.records.length,2);
});

test('publicidade: TJDFT elimina registros com restrição expressa, inclusive antes de normalizar', async () => {
  const publicRecord = {base:'acordaos', identificador:'1', uuid:'u', possuiInteiroTeor:true, inteiroTeor:'texto'};
  const restricted = [{...publicRecord,segredoJustica:true},{...publicRecord,nivelSigilo:1},{...publicRecord,sigiloso:'Sim'},{...publicRecord,acessoRestrito:true}];
  for(const record of restricted) {assert.equal(buildTjdfDecisionUrl(record),null);assert.equal(normalizeTjdfRecord(record),null);}
  const result=await searchTjdf({query:'RMC',fetchImpl:async()=>({ok:true,json:async()=>({registros:[...restricted,publicRecord]})})});
  assert.equal(result.records.length,1);assert.equal(result.candidates.length,1);
});
