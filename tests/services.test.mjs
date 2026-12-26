import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import vm from 'node:vm';

const page = path => readFile(`dist/${path}/index.html`, 'utf8');
const folders = async name => (await readdir(`dist/${name}`, { withFileTypes: true })).filter(x => x.isDirectory()).map(x => `${name}/${x.name}`);

test('Explica, Radar e Alerta têm título, descrição, prévia e scripts válidos em todas as páginas', async () => {
  const pages = ['explica', 'radar', 'alerta', ...await folders('explica'), ...await folders('radar'), ...await folders('alerta')];
  assert.equal(pages.length, 3 + 15 + 17 + 8);
  for (const path of pages) {
    const html = await page(path);
    assert.equal(html.match(/<h1[ >]/g).length, 1, path);
    for (const part of ['rel="canonical"', 'og:title', 'og:description', 'og:image']) assert.ok(html.includes(part), `${path}: ${part}`);
    assert.ok(!/undefined|NaN/.test(html), path);
    for (const [, code] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(code);
    JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  }
  const home = await readFile('dist/index.html', 'utf8');
  assert.ok(home.includes('og:description'));
});

test('a busca do Radar encontra o banco com ou sem a palavra banco', async () => {
  const html = await page('radar');
  const matches = vm.runInNewContext(`${html.match(/\nfunction matches\([\s\S]*?\n}\n/)[0]};matches`);
  const banks = [...html.matchAll(/data-search="([^"]*)"/g)].map(m => m[1]);
  assert.equal(banks.length, 17);
  for (const query of ['Itaú', 'banco itaú', 'Banco BMG', 'banco bradesco', 'banco santander', 'banco do brasil', 'pan', 'pagbank', 'caixa'])
    assert.equal(banks.filter(text => matches(text, query)).length, 1, query);
  assert.equal(banks.filter(text => matches(text, 'daycoval')).length, 0);
});

test('os índices do Radar conferem com reclamações estimadas e clientes', async () => {
  const source = await readFile('scripts/radar.mjs', 'utf8');
  const banks = JSON.parse(`[${source.match(/const banks = \[\n([\s\S]*?)\n\]\n/)[1]}]`);
  assert.equal(banks.filter(bank => !bank.other).length, 15);
  for (const bank of banks) for (const [index, , , estimated, , clients] of bank.v)
    assert.ok(Math.abs(estimated / clients * 1e6 - index) < 0.1, bank.name);
});

test('o Radar é informativo e não leva ao site do escritório', async () => {
  for (const path of ['radar', ...await folders('radar')])
    assert.ok(!(await page(path)).includes('alexandreoliveiraadv.com.br'), path);
  assert.ok((await page('ferramentas')).includes('href="../radar/"'));
});

test('os cartões de alerta trazem o endereço do site', async () => {
  for (const path of await folders('alerta'))
    assert.match(await page(path), /data-site="oalexandreoliveira\.github\.io\/predator-news\/alerta\/"/, path);
});
