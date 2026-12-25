import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadData, readYaml } from '../scripts/data/load-data.mjs';

test('o aviso do Tema 1.414 aparece só nas decisões sobre cartão consignado', async () => {
  const { tema_1414: alert } = await readYaml('data/avisos.yaml');
  const { decisions } = await loadData('.');
  let shown = 0;
  for (const { value } of decisions.filter(({ value }) => value.status === 'ativo')) {
    const page = await readFile(`dist/jurisprudencia/${value.id}/index.html`, 'utf8');
    const expected = alert.ativo && value.contexto.produtos.some(product => alert.produtos.includes(product));
    assert.equal(page.includes('precedent-notice'), expected, value.id);
    shown += Number(expected);
  }
  assert.ok(!alert.ativo || shown > 0);
});
