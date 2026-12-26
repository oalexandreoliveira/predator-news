import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { loadData } from '../scripts/data/load-data.mjs';
import { validateData } from '../scripts/data/validate-data.mjs';
import { readOutcome, outcomeConflicts } from '../src/ingestion/classification/outcome.mjs';
import { recordToDecision } from '../scripts/ingestion/publish-official-tjdft.mjs';

// Trechos de cabeçalho de ementas do TJDFT que a versão anterior classificou de forma errada.
const cases = [
  ['0715138-16', 'REQUISITOS DE VALIDADE DO NEGÓCIO JURÍDICO. MANIFESTAÇÃO DE VONTADE LIVRE E CONSCIENTE. AUSÊNCIA. INEXISTÊNCIA DO CONTRATO. DANOS MORAIS. CONFIGURADOS RECURSO CONHECIDO E NÃO PROVIDO.', { contract: 'inexistente' }],
  ['0715243-76', 'CARTÃO DE CRÉDITO CONSIGNADO. VÍCIO DE CONSENTIMENTO. DEVER DE INFORMAÇÃO. CONTRATO VÁLIDO. RECURSO CONHECIDO E DESPROVIDO', { contract: 'mantido' }],
  ['0700390-74', 'NULIDADE DE CONTRATO. VÍCIO DO CONSENTIMENTO NÃO COMPROVADO. CLÁUSULAS CONTRATUAIS OSTENSIVA E CLARAS. RECURSO CONHECIDO E DESPROVIDO.', { contract: 'mantido' }],
  ['0702907-82', 'ALEGAÇÃO DE VÍCIO DE CONSENTIMENTO. NÃO COMPROVAÇÃO. DEVER DE INFORMAÇÃO OBSERVADO. CONTRATAÇÃO REGULAR. REPETIÇÃO DE INDÉBITO INCABÍVEL. DANOS MORAIS NÃO CONFIGURADOS.', { contract: 'mantido', refund: 'indeferida', moral: 'indeferido' }],
  ['0704497-64', 'AUSÊNCIA DE VÍCIO DE CONSENTIMENTO. INFORMAÇÃO ADEQUADA. CONTRATAÇÃO VÁLIDA. DESPROVIMENTO.', { contract: 'mantido' }],
  ['0706573-64', 'AÇÃO DECLARATÓRIA C/C REPETIÇÃO DO INDÉBITO C/C INDENIZATÓRIA. VÍCIO DE CONSENTIMENTO. NÃO CONFIGURADO. RECURSO CONHECIDO E PROVIDO.', { contract: 'mantido', refund: null }],
  ['0761917-33', 'VÍCIO DE CONSENTIMENTO. INEXISTENTE. DEVER DE INFORMAÇÃO RESPEITADO. VALIDADE DA CONTRATAÇÃO. DANO MORAL. INEXISTENTE.', { contract: 'mantido', moral: 'indeferido' }],
  ['0710362-88', 'FALHA INFORMACIONAL. VÍCIO DE CONSENTIMENTO. PRÁTICA ABUSIVA. NULIDADE DO CONTRATO. DANO MORAL IN RE IPSA CONFIGURADO. RECURSO PROVIDO.', { contract: 'anulado', moral: 'deferido' }],
  ['0707797-62', 'NULIDADE CONTRATUAL. ENGANO JUSTIFICÁVEL. REPETIÇÃO SIMPLES. DANO MORAL NÃO CONFIGURADO. RECURSO DESPROVIDO.', { contract: 'anulado', refund: 'simples', moral: 'indeferido' }],
  ['0754989-66', 'A COBRANÇA DE SEGURO SEM PROVA DA CONTRATAÇÃO VÁLIDA ENSEJA A DECLARAÇÃO DE NULIDADE DO NEGÓCIO JURÍDICO. DEVOLUÇÃO EM DOBRO.', { contract: null, refund: 'dobro' }],
  ['0719780-36', 'FALHA NO DEVER DE INFORMAÇÃO. CONVERSÃO DA OPERAÇÃO EM EMPRÉSTIMO CONSIGNADO. RESTITUIÇÃO SIMPLES DOS VALORES PAGOS A MAIOR. DANOS MORAIS NÃO CONFIGURADOS.', { contract: 'convertido', refund: 'simples', moral: 'indeferido', conversion: 'deferida' }]
];
for (const [process, ementa, expected] of cases) {
  test(`resultado da ementa ${process}`, () => {
    const read = readOutcome(`${ementa} I. CASO EM EXAME 1. A autora alega falha no dever de informação e pede restituição em dobro.`);
    for (const [field, value] of Object.entries(expected)) assert.equal(read[field], value, field);
  });
}

test('sinais ausentes ou contraditórios não viram resultado', () => {
  assert.deepEqual(readOutcome('CARTÃO CONSIGNADO. REPETIÇÃO DE INDÉBITO. DANO MORAL.'), { contract: null, refund: null, moral: null, conversion: null });
  assert.equal(readOutcome('CONTRATAÇÃO VÁLIDA. FALHA NO DEVER DE INFORMAÇÃO.').contract, null);
});

test('o acervo não tem tese que contrarie o resultado, e a validação bloqueia uma nova', async () => {
  const data = await loadData(resolve('.'));
  for (const { value } of data.decisions) assert.deepEqual(outcomeConflicts(value), [], value.id);
  const target = data.decisions.find(({ value }) => value.resultado.repeticao_indebito === 'indeferida' && value.teses.some(t => t.slug === 'repeticao_indebito_descontos'));
  target.value.teses.find(t => t.slug === 'repeticao_indebito_descontos').status = 'acolhida';
  const result = await validateData({ root: resolve('.'), data });
  assert.equal(result.valid, false);
  assert.match(result.errors.join('\n'), /se contradizem em repetição do indébito/);
});

test('a coleta descarta consórcio, multa administrativa e processo sem julgamento do mérito', () => {
  const record = { base: 'acordaos', possuiInteiroTeor: true, identificador: '1', uuid: 'u', processo: '0000000-00.2025.8.07.0001', inteiroTeor: 'Seguro prestamista e dever de informação.' };
  const collected = recordToDecision({ ...record, ementa: 'SEGURO PRESTAMISTA. DEVER DE INFORMAÇÃO.' });
  assert.equal(collected.status, 'em_revisao', 'decisão coletada só entra no site após aprovação humana');
  for (const subject of ['CONTRATO DE CONSÓRCIO.', 'MULTA APLICADA PELO PROCON/DF.', 'EXTINÇÃO DO PROCESSO SEM RESOLUÇÃO DO MÉRITO.']) {
    assert.equal(recordToDecision({ ...record, ementa: `${subject} SEGURO PRESTAMISTA. DEVER DE INFORMAÇÃO.` }), null);
  }
});
