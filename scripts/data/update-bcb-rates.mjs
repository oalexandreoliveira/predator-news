// Atualiza as médias de juros do comparador com os dados abertos do Banco Central (SGS).
// Só grava se todas as séries passarem na conferência; em caso de dúvida, falha e mantém o que está no ar.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const FILE = 'src/comparador.html';
const PATTERN = /const series=(\{.*?\]\})/;
export const FIRST_YEAR = 2017;

// Converte a resposta do SGS em centésimos de ponto percentual, exigindo meses seguidos desde 01/2017.
export function parseSeries(code, rows) {
  if (!Array.isArray(rows) || !rows.length) throw new Error(`Série ${code}: resposta vazia ou inesperada.`);
  return rows.map(({ data, valor }, i) => {
    const expected = `01/${String(i % 12 + 1).padStart(2, '0')}/${FIRST_YEAR + Math.floor(i / 12)}`;
    if (data !== expected) throw new Error(`Série ${code}: esperado ${expected}, recebido ${data}.`);
    const value = Math.round(Number(valor) * 100);
    if (!/^\d+(\.\d+)?$/.test(valor) || value < 10 || value > 3000) throw new Error(`Série ${code}: valor inválido em ${data}: ${valor}.`);
    return value;
  });
}

// O Banco Central revisa meses recentes; revisão grande demais ou perda de meses exige conferência humana.
export function checkUpdate(code, before, after) {
  if (after.length < before.length) throw new Error(`Série ${code}: a nova resposta tem menos meses que a atual.`);
  before.forEach((old, i) => {
    if (Math.abs(after[i] - old) > old * 0.2) throw new Error(`Série ${code}: o mês ${i + 1} mudou de ${old} para ${after[i]}. Confira antes de publicar.`);
  });
}

export function applyUpdate(html, series, date) {
  const current = JSON.parse(html.match(PATTERN)[1]);
  for (const code of Object.keys(current)) checkUpdate(code, current[code], series[code]);
  if (JSON.stringify(current) === JSON.stringify(series)) return html;
  const stamp = /Base incorporada em \d{2}\/\d{2}\/\d{4}/;
  if (!stamp.test(html)) throw new Error('Data da base não encontrada na página.');
  return html.replace(PATTERN, () => `const series=${JSON.stringify(series)}`).replace(stamp, `Base incorporada em ${date}`);
}

async function download(code, end) {
  const url = `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${code}/dados?formato=json&dataInicial=01/01/${FIRST_YEAR}&dataFinal=${end}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(30000), headers: { accept: 'application/json' } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return parseSeries(code, await response.json());
    } catch (error) {
      if (attempt === 4) throw new Error(`Série ${code}: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, attempt * 5000));
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const html = await readFile(FILE, 'utf8');
  const today = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());
  const series = {};
  for (const code of Object.keys(JSON.parse(html.match(PATTERN)[1]))) series[code] = await download(code, today);
  const next = applyUpdate(html, series, today);
  if (next !== html) await writeFile(FILE, next);
  const months = Object.entries(series).map(([code, values]) => `${code}: ${values.length} meses`).join(', ');
  console.log(`${next === html ? 'Sem novidades' : 'Médias atualizadas'} (${months}).`);
}
