import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { loadData } from '../scripts/data/load-data.mjs';
import { reviewSummary } from '../scripts/data/analyze-catalog.mjs';
import { matchesDecision } from '../src/jurisprudencia-filter.mjs';
import { recordToDecision } from '../scripts/ingestion/publish-official-tjdft.mjs';
import { catalogReview, examine, thesisSignals, foundationSignals } from '../src/ingestion/classification/catalog-review.mjs';

const db = await loadData(resolve('.'));
const decision = {
  id: 'registro-sintetico', status: 'ativo', revisao: { status: 'confirmada_por_humano' },
  teses: [{ slug: 'validade_contratacao_digital', status: 'rejeitada' }],
  fundamentos: ['rastreabilidade_contratacao_digital']
};
const sample = (...values) => ({ ...db, decisions: values.map(value => ({ value })) });

test('a triagem cobre o vocabulário ativo dos dois bancos', () => {
  for (const [list, rules] of [[db.theses, thesisSignals], [db.foundations, foundationSignals]]) {
    const active = list.filter(x => x.value.status === 'ativo').map(x => x.value.slug);
    assert.deepEqual(Object.keys(rules).sort(), active.sort());
  }
});

test('cada uma das oito teses tem evidência para seus fundamentos em fichas vinculadas', () => {
  const examples = {
    compensacao_do_credito_recebido: 'Compensação do crédito recebido após prova do repasse.',
    restituicao_por_periodo_dos_descontos: 'Devolução simples até março e em dobro após essa data.',
    recalculo_juros_emprestimo_consignado: 'Recálculo pela taxa média de mercado.',
    aplicacao_teto_juros_consignado: 'Teto de juros do empréstimo consignado.',
    liberacao_margem_desaverbacao: 'Determina-se a desaverbação do contrato.',
    reducao_indenizacao_dano_moral: 'Redução da indenização por dano moral.',
    conversao_sem_pedido_expresso: 'Conversão sem pedido da parte.',
    prova_vinculada_a_operacao: 'O contrato juntado dizia respeito a outra operação.'
  };
  for (const [slug, ementa] of Object.entries(examples)) {
    assert.ok(examine(decision, { ementa }).theses.some(t => t.slug === slug), slug);
    const thesis = db.theses.find(x => x.value.slug === slug).value;
    const cases = db.decisions.filter(x => x.value.status === 'ativo' && x.value.teses.some(t => t.slug === slug));
    assert.ok(cases.length && thesis.fundamentos.length, slug);
    for (const f of thesis.fundamentos) assert.ok(cases.some(x => x.value.fundamentos.includes(f)), f);
  }
});

test('sinais da fonte entram na fila sem mudar a revisão, expor trechos ou inferir acolhimento', () => {
  const input = sample(decision, decision);
  const original = structuredClone(input.decisions);
  const record = { ementa: 'COMPENSAÇÃO DO CRÉDITO RECEBIDO rejeitada. Prazo decadencial afastado.',
    inteiroTeor: 'Elemento sintético confidencial. Ordem de exibição de documentos.' };
  const signals = examine(decision, record);
  const observed = new Map([[decision.id, signals]]);
  const report = catalogReview(input, observed);
  assert.deepEqual(report, catalogReview(input, observed));
  assert.deepEqual(input.decisions, original);
  assert.equal(report.totals.decisions, 1);
  const [item] = report.queue;
  assert.equal(item.review, 'pending');
  assert.deepEqual(item.proposedTheses, [{ slug: 'compensacao_do_credito_recebido', field: 'ementa' }]);
  assert.ok(item.proposedGrounds.some(x => x.slug === 'credito_comprovado_para_compensacao'));
  assert.deepEqual(item.candidates.map(t => t.kind), ['tese', 'fundamento']);
  assert.equal(item.candidates[1].field, 'inteiro_teor');
  assert.doesNotMatch(JSON.stringify(report), /confidencial|rejeitada/);
  assert.doesNotMatch(reviewSummary(report, 'tjdft'), /registro-sintetico|confidencial/);
});

test('sigilo, fichas inativas e supressão na fonte impedem sugestões', () => {
  for (const record of [{ nivelSigilo: 1 }, { segredoJustica: true }, { ementa: 'Processo em segredo de justiça' }]) {
    assert.equal(examine(decision, record), null);
    assert.equal(recordToDecision({ base: 'acordaos', possuiInteiroTeor: true, identificador: '1', uuid: 'u',
      processo: '0000000-00.2025.8.07.0001', inteiroTeor: 'RMC e dever de informação.', ...record }), null);
  }
  const data = sample({ ...decision, fonte: { sigiloso: true } }, { ...decision, status: 'inativo' });
  assert.equal(catalogReview(data).totals.decisions, 0);
  assert.equal(catalogReview(sample(decision), new Map([[decision.id, null]])).queue.length, 0);
});

test('pergunta, vínculos existentes e compensação por dano moral não geram novas teses de crédito', () => {
  const screened = { ...decision, questao_juridica: 'É cabível a compensação do crédito recebido?',
    titulo: 'Contratação digital e geolocalização' };
  assert.deepEqual(catalogReview(sample(screened)).queue, []);
  assert.ok(!examine(decision, { ementa: 'Compensação de dano moral.' }).theses.some(x => x.slug === 'compensacao_do_credito_recebido'));
  const pending = { ...screened, revisao: { status: 'automatizada_pendente_revisao_humana' } };
  assert.equal(catalogReview(sample(pending)).queue[0].verifyCurrent, true);
});

test('o resultado filtrado deve pertencer à própria tese', () => {
  const record = { teses: ['credito', 'conversao'], statusTese: ['acolhida', 'rejeitada'] };
  assert.equal(matchesDecision(record, { tese: 'credito', statusTese: 'rejeitada' }), false);
  assert.equal(matchesDecision(record, { tese: 'conversao', statusTese: 'rejeitada' }), true);
  assert.equal(matchesDecision(record, { statusTese: 'acolhida' }), true);
});

test('vínculo recusado para uma ficha não retorna à fila dela', () => {
  const observed = new Map([[decision.id, examine(decision, { ementa: 'Compensação do crédito recebido.' })]]);
  const before = catalogReview(sample(decision), observed).queue[0];
  const slugs = [...before.proposedTheses, ...before.proposedGrounds, ...before.candidates].map(x => x.slug);
  assert.ok(slugs.length);
  assert.deepEqual(catalogReview(sample(decision), observed, { [decision.id]: slugs }).queue, []);
  assert.equal(catalogReview(sample(decision), observed, { outra: slugs }).queue.length, 1);
});
