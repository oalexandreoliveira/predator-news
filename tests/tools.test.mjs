import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { applyUpdate, parseSeries } from '../scripts/data/update-bcb-rates.mjs';
import { readYaml } from '../scripts/data/load-data.mjs';

const tools = ['ferramentas', 'diagnostico', 'calculadora', 'comparador', 'pix', 'provas'];
const page = name => readFile(`dist/${name}/index.html`, 'utf8');
// Extrai uma função de nível superior da página, sem precisar de navegador.
async function pure(name, fn) {
  const source = (await page(name)).match(new RegExp(`\\nfunction ${fn}\\([\\s\\S]*?\\n}\\n`))[0];
  const run = vm.runInNewContext(`${source};${fn}`);
  return (...args) => JSON.parse(JSON.stringify(run(...args)));
}

test('as ferramentas têm ícone, endereço canônico e prévia de compartilhamento', async () => {
  for (const name of tools) {
    const html = await page(name);
    for (const part of ['rel="icon"', `/predator-news/${name}/"`, 'og:title', 'og:description', 'og:image'])
      assert.ok(html.includes(part), `${name}: ${part}`);
    for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code);
  }
});

test('o aviso do Tema 1.414 aparece nas ferramentas de cartão consignado', async () => {
  const { tema_1414: alert } = await readYaml('data/avisos.yaml');
  for (const name of tools) {
    const html = await page(name);
    assert.equal(html.includes('precedent-notice'), alert.ativo && ['calculadora', 'diagnostico'].includes(name), name);
    assert.ok(!html.includes('<!--tema-1414-->'), name);
  }
});

test('a calculadora acerta redução, estabilidade, crescimento e quitação do saldo', async () => {
  const simulate = await pure('calculadora', 'simulate');
  const { balance, interest, paid } = simulate(200000, 250, 8000, 12);
  assert.deepEqual([balance, interest, paid], [158614, 54614, 96000]);
  assert.equal(simulate(200000, 250, 5000, 12).balance, 200000);
  assert.equal(simulate(200000, 250, 4000, 12).balance, 213796);
  const settled = simulate(200000, 300, 999999, 12);
  assert.deepEqual([settled.balance, settled.paid, settled.rows.length], [0, 206000, 1]);
  assert.equal(simulate(999999999, 10000, 0, 60), null);
});

test('o comparador traz séries completas e avisa sobre taxa improvável', async () => {
  const html = await page('comparador');
  const series = JSON.parse(html.match(/const series=(\{.*?\]\})/)[1]);
  assert.deepEqual(Object.keys(series), ['25464', '25466', '25467', '25468', '25471']);
  for (const values of Object.values(series)) {
    assert.ok(values.length >= 118); // 01/2017 a 10/2026, ao menos
    assert.ok(values.every(v => Number.isInteger(v) && v >= 10 && v <= 3000));
  }
  assert.match(html, /\$\('check'\)\.hidden=a<3\*b/);
});

test('o guia do Pix responde a todas as combinações', async () => {
  const plan = await pure('pix', 'plan');
  const html = await page('pix');
  const options = id => [...html.match(new RegExp(`<select id="${id}"[\\s\\S]*?</select>`))[0].matchAll(/value="(\w+)"/g)].map(m => m[1]);
  for (const kind of options('kind')) for (const when of options('when')) for (const status of options('status')) {
    const { title, info, tasks } = plan(kind, when, status);
    assert.ok(title && info && tasks.length >= 3, `${kind}/${when}/${status}`);
    assert.ok(![title, info, ...tasks].some(text => /undefined/.test(text)));
  }
  assert.match(plan('refunded').info, /80 dias contados da devolução/);
  assert.match(plan('scam', 'late', 'no').info, /já passou/);
});

test('o organizador pede confirmação antes de perder o que foi preenchido', async () => {
  assert.match(await page('provas'), /addEventListener\('beforeunload',e=>\{if\(filled\(\)\)/);
});

test('a atualização das médias aceita mês novo e recusa dado estranho', () => {
  const rows = values => values.map((valor, i) => ({ data: `01/${String(i + 1).padStart(2, '0')}/2017`, valor }));
  const html = 'const series={"1":[226,224]}\nBase incorporada em 01/01/2026.';
  const update = values => applyUpdate(html, { 1: parseSeries('1', rows(values)) }, '03/02/2026');
  assert.equal(update(['2.26', '2.24']), html);
  assert.equal(update(['2.26', '2.25', '2.10']), 'const series={"1":[226,225,210]}\nBase incorporada em 03/02/2026.');
  assert.throws(() => update(['2.26']), /menos meses/);
  assert.throws(() => update(['2.26', '3.90']), /Confira/);
  assert.throws(() => update(['2.26', '']), /inválido/);
  assert.throws(() => parseSeries('1', [{ data: '01/02/2017', valor: '2.26' }]), /esperado/);
  assert.throws(() => parseSeries('1', []), /vazia/);
});
