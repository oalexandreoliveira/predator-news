import { appendFile, mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadData } from "./load-data.mjs";
import { catalogReview } from "../../src/ingestion/classification/catalog-review.mjs";

const ROOT = resolve(fileURLToPath(new URL("../..", import.meta.url)));

const labels = {
  prazo_decadencial: "Prazo decadencial", repeticao_de_demanda: "Repetição de demanda",
  sancoes_processuais: "Sanções processuais", encargos_de_sucumbencia: "Encargos de sucumbência",
  necessidade_de_pericia: "Necessidade de perícia", negativacao: "Negativação", 
  dever_de_exibir_documentos: "Dever de exibir documentos", prazo_para_cumprimento: "Prazo para cumprimento"
};

export function reviewSummary({ totals: t, recurring }, source) {
  return [
    "### Revisão de teses e fundamentos" + (source === "tjdft" ? " com a coleta do TJDFT" : " do acervo"),
    "",
    t.decisions + " fichas examinadas, " + t.theses + " teses e " + t.foundations + " fundamentos ativos.",
    t.review + " fichas para conferência. Possíveis vínculos adicionais com " +
      t.missingTheses + " ocorrências de teses e " + t.missingGrounds + " de fundamentos.",
    "",
    "Assuntos fora do catálogo que exigem revisão humana",
    "",
    ...(recurring.length ? recurring.map(([slug, n]) => "- " + (labels[slug] ?? "Assunto a conferir") + " (" + n + ")") : ["Nenhum sinal detectado."]),
    ""
  ].join("\n") + "\n";
}

export async function analyzeCatalog({ root = ROOT, observed = new Map(), source = "acervo" } = {}) {
  if (!["acervo", "tjdft"].includes(source)) throw new Error("Origem inválida");
  const dismissed = await readFile(join(root, "ingestion", "config", "catalogo-descartes.json"), "utf8")
    .then(JSON.parse, (error) => { if (error.code === "ENOENT") return {}; throw error; });
  const review = catalogReview(await loadData(root), observed, dismissed);
  const folder = join(root, "ingestion", "review-queue");
  await mkdir(folder, { recursive: true, mode: 0o700 });
  const path = join(folder, "catalogo-" + source + ".json");
  const temp = path + "." + process.pid + ".tmp";
  await writeFile(temp, JSON.stringify(review, null, 2) + "\n", { mode: 0o600 });
  await rename(temp, path);
  // A fila fica fora do site e do Git. O resumo público contém apenas totais e rótulos predefinidos.
  const summary = reviewSummary(review, source);
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, summary);
  return review;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await analyzeCatalog();
