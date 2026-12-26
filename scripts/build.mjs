import { buildAlerta } from "./alerta.mjs";
import { buildRadar } from "./radar.mjs";
import { buildExplica } from "./explica.mjs";
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadData, readYaml } from "./data/load-data.mjs";
import { aggregateFoundation, aggregateThesis, decisionDate } from "./data/aggregate-legal.mjs";
import { buildEditorialRelations, legalHomeMetrics } from "./data/editorial-links.mjs";
import { createDecisionSearchText, normalizeSearch } from "../src/jurisprudencia-filter.mjs";
import { renderDecisionEditionRelations, renderEditorialStatement, renderEditionIntegration } from "../src/editorial-components.mjs";

import { createInterface, faviconMarkup } from "../src/interface.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONTENT = join(ROOT, "content", "edicoes");
const DIST = join(ROOT, "dist");
const BASE = process.env.BASE_PATH || "/predator-news";

const escapeHtml = (value = "") => String(value)
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function parseEdition(source, filename) {
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n([\s\S]*)$/);
  if (!match) throw new Error(`Front matter ausente em ${filename}`);
  const meta = {};
  for (const line of match[1].split("\n")) {
    const index = line.indexOf(":");
    if (index < 0) continue;
    const key = line.slice(0, index).trim();
    let value = line.slice(index + 1).trim();
    value = value.replace(/^[']|[']$/g, "").replace(/^["]|["]$/g, "");
    meta[key] = value;
  }
  for (const required of ["titulo", "data", "categoria", "resumo"]) {
    if (!meta[required]) throw new Error(`Campo ${required} ausente em ${filename}`);
  }
  return {
    ...meta,
    slug: meta.slug || basename(filename, ".md"),
    numero: meta.numero || "—",
    tempo_leitura: meta.tempo_leitura || "5 min",
    body: match[2].trim(),
  };
}

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function markdown(source = "") {
  const lines = source.split("\n");
  const out = [];
  let paragraph = [];
  let list = false;
  let section = "";
  let newsArticle = false;
  let contentSection = false;
  const flush = () => {
    if (paragraph.length) out.push(`<p>${inline(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const closeList = () => { if (list) out.push("</ul>"); list = false; };
  const closeContentSection = () => { if (contentSection) out.push("</section>"); contentSection = false; };
  const closeNewsArticle = () => { closeContentSection(); if (newsArticle) out.push("</article>"); newsArticle = false; };
  const newsBlockClass = (key) => ({
    "o que aconteceu": "fact", "tese do dia": "interpretation", "onde usar": "application-use",
    "prova que nao pode faltar": "evidence", "risco processual": "risk", "frase de peca": "statement",
    "pergunta da edicao": "question", "pergunta para comentario": "question", fonte: "source",
  })[key] || "detail";
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flush(); closeList(); continue; }
    if (line.startsWith("### ")) {
      flush(); closeList(); closeNewsArticle();
      const title = line.slice(4);
      const number = title.match(/^Notícia\s+(\d+)/i)?.[1] || "";
      newsArticle = true;
      out.push(`<article class="edition-news"${number ? ` id="noticia-${number.padStart(2, "0")}"` : ""}><header class="edition-news-head">${number ? `<span aria-hidden="true">${escapeHtml(number.padStart(2, "0"))}</span>` : ""}<p class="signal">NOTÍCIA ${escapeHtml(number || "SELECIONADA")}</p><h2>${inline(title.replace(/^Notícia\s+\d+\s*:\s*/i, ""))}</h2></header>`);
      continue;
    }
    if (line.startsWith("## ")) {
      flush(); closeList(); closeContentSection();
      section = normalize(line.slice(3));
      if (newsArticle && section !== "fechamento" && section !== "conclusao") {
        contentSection = true;
        out.push(`<section class="news-block news-block-${newsBlockClass(section)}"><h3>${inline(line.slice(3))}</h3>`);
      } else {
        closeNewsArticle();
        const sectionClass = section === "fio condutor da edicao"
          ? "edition-context"
          : ["fechamento", "conclusao"].includes(section) ? "edition-closing" : "edition-legacy-section";
        contentSection = true;
        out.push(`<section class="${sectionClass}"><h2>${inline(line.slice(3))}</h2>`);
      }
      continue;
    }
    if (line.startsWith("# ")) { flush(); closeList(); section = normalize(line.slice(2)); out.push(`<h1>${inline(line.slice(2))}</h1>`); continue; }
    if (line.startsWith("> ")) { flush(); closeList(); out.push(section === "frase de peca" ? renderEditorialStatement(stripMarkdown(line.slice(2)), { copyButton: true, showLabel: false }) : `<blockquote>${inline(line.slice(2))}</blockquote>`); continue; }
    if (line.startsWith("- ")) {
      flush();
      if (!list) { out.push("<ul>"); list = true; }
      out.push(`<li>${inline(line.slice(2))}</li>`);
      continue;
    }
    paragraph.push(line);
  }
  flush(); closeList(); closeContentSection(); closeNewsArticle();
  return out.join("\n");
}

const normalize = (value = "") => String(value)
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

function extractSections(source = "") {
  const matches = [];
  const regex = /^##\s+(.+)$/gm;
  let match;
  while ((match = regex.exec(source))) {
    matches.push({ title: match[1].trim(), index: match.index, bodyStart: regex.lastIndex });
  }
  const sections = new Map();
  for (let index = 0; index < matches.length; index++) {
    const item = matches[index];
    const next = matches[index + 1];
    const body = source.slice(item.bodyStart, next ? next.index : source.length).trim();
    const key = normalize(item.title);
    if (!sections.has(key)) sections.set(key, body);
  }
  return sections;
}

const stripMarkdown = (source = "") => String(source)
  .replace(/^>\s?/gm, "")
  .replace(/^[-*]\s+/gm, "")
  .replace(/^#{1,6}\s+/gm, "")
  .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, "$1")
  .replace(/\*\*(.*?)\*\*/g, "$1")
  .replace(/\*(.*?)\*/g, "$1")
  .replace(/\s+/g, " ")
  .trim();

const compact = (source = "", limit = 210) => {
  const text = stripMarkdown(source);
  if (text.length <= limit) return text;
  const sliced = text.slice(0, limit).replace(/\s+\S*$/, "");
  return `${sliced}...`;
};

function pickSection(sections, labels) {
  for (const label of labels) {
    const value = sections.get(normalize(label));
    if (value) return value;
  }
  return "";
}

function firstBlockquote(source = "") {
  const match = source.match(/^>\s*(.+)$/m);
  return match ? match[1].trim() : stripMarkdown(source);
}

function extractNews(source = "") {
  const matches = [...source.matchAll(/^###\s+Notícia\s+(\d+)\s*:\s*(.+)$/gmi)];
  return matches.map((match, index) => {
    const body = source.slice(match.index + match[0].length, matches[index + 1]?.index ?? source.length);
    const sections = extractSections(body);
    const sourceSection = pickSection(sections, ["Fonte"]);
    const sourceMatch = sourceSection.match(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/);
    return {
      number: match[1].padStart(2, "0"), title: match[2].trim(),
      summary: compact(pickSection(sections, ["O que aconteceu"]), 230),
      source: sourceMatch?.[1] || "Fonte indicada na edição",
    };
  }).slice(0, 3);
}

function renderApplication(edition) {
  const sections = extractSections(edition.body);
  const frase = firstBlockquote(pickSection(sections, ["Frase de peça"]));
  const pergunta = pickSection(sections, ["Pergunta da edição", "Pergunta para comentário"]);
  const points = [
    ["Tese do dia", "scale"],
    ["Prova que não pode faltar", "file-check-2"],
    ["Risco processual", "shield-alert"],
  ].map(([name, glyph]) => ({ name, glyph, value: pickSection(sections, [name]) })).filter((p) => p.value);
  return `<div class="lt-analysis" id="na-pratica">
    <section class="lt-paper lt-practice" aria-labelledby="application-title">
      <div class="lt-row-title"><span>${icon("briefcase-business")}</span><h2 id="application-title">Na prática</h2>
        <a class="lt-round" aria-label="Abrir análise completa" href="${latestUrl}#analise-completa">${icon("arrow-up-right")}</a>
      </div>
      ${points.length ? points.map(({ name, glyph, value }, i) =>
        `<details name="pratica"${i ? "" : " open"}><summary>${icon(glyph,17)}${name}${icon("chevron-down",16)}</summary>
        <div>${markdown(value)}</div></details>`).join("") : `<a href="${latestUrl}">Ler edição completa ${icon("arrow-right",16)}</a>`}
    </section>
    ${collection(decisions)}
  </div>
  ${frase || pergunta ? `<div class="lt-notes">
    ${renderEditorialStatement(frase, { copyButton: true })}
    ${pergunta ? `<a class="lt-question" href="${latestUrl}"><span class="application-label">Pergunta da edição ${icon("arrow-up-right")}</span><h3>${escapeHtml(pergunta)}</h3></a>` : ""}
  </div>` : ""}`;
}

const dateLabel = (date) => new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC"
}).format(new Date(`${date}T00:00:00Z`));

const legalLabels = new Map(Object.entries({
  rmc: "RMC", rcc: "RCC", cartao_credito_consignado: "Cartão de crédito consignado",
  consentimento: "Consentimento", dever_informacao: "Dever de informação", contratacao_digital: "Contratação digital",
  contratacao_analfabeto: "Contratação de pessoa analfabeta", prova_contratacao: "Prova da contratação",
  uso_cartao: "Uso do cartão", saque: "Saque", desconto_beneficio: "Desconto em benefício",
  acolhida: "Acolhida", parcialmente_acolhida: "Parcialmente acolhida", rejeitada: "Rejeitada",
  resultado_nao_informado: "Resultado não informado", nao_enfrentada: "Não enfrentada", prejudicada: "Prejudicada", mantido: "Mantido", anulado: "Anulado",
  inexistente: "Inexistente", convertido: "Convertido", deferida: "Deferida", indeferida: "Indeferida",
  nao_aplicavel: "Não aplicável", simples: "Simples", dobro: "Em dobro", mista: "Mista",
  deferido: "Deferido", indeferido: "Indeferido", acordao: "Acórdão", decisao_monocratica: "Decisão monocrática",
  decisao_terminativa: "Decisão terminativa", jurisprudencia_oficial: "Jurisprudência oficial",
  informativo_oficial: "Informativo oficial", persuasiva: "Persuasiva", idoso: "Pessoa idosa",
  aposentado_pensionista: "Aposentado ou pensionista", analfabeto: "Pessoa analfabeta", hipossuficiente: "Hipossuficiente",
  fisico: "Físico", digital: "Digital", ausencia_contrato: "Ausência de contrato", contrato_claro: "Contrato claro",
  contrato_diverso: "Contrato diverso", saque_unico: "Saque único", uso_reiterado_cartao: "Uso reiterado do cartão",
  contrato: "Contrato", assinatura: "Assinatura",
  assinatura_rogo: "Assinatura a rogo", testemunhas: "Testemunhas", termo_consentimento: "Termo de consentimento",
  comprovante_transferencia: "Comprovante de transferência", faturas: "Faturas", historico_uso: "Histórico de uso",
  pericia_grafotecnica: "Perícia grafotécnica",
}));
const sentenceCase = (value = "") => {
  const text = String(value).replaceAll("_", " ");
  return text ? text[0].toLocaleUpperCase("pt-BR") + text.slice(1) : text;
};
const humanize = (value = "") => legalLabels.get(String(value)) || sentenceCase(value);
const known = (value) => value !== null && value !== undefined && value !== "" && value !== "nao_informado";
const displayDate = (value) => known(value) ? new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(`${value}T00:00:00Z`)).replaceAll(" de ", " ") : "";
const pills = (values = []) => values.map((value) => `<span class="legal-pill">${escapeHtml(humanize(value))}</span>`).join("");
const detailItem = (label, value, formatter = String) => known(value) ? `<div class="legal-detail"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(formatter(value))}</dd></div>` : "";
const listSection = (title, values = []) => values.length ? `<section class="decision-section"><h2>${escapeHtml(title)}</h2><div class="legal-pills">${pills(values)}</div></section>` : "";

function selectFilter(name, label, values, labels = new Map()) {
  const options = values.map((value) => `<option value="${escapeHtml(value)}">${escapeHtml(labels.get(value) || humanize(value))}</option>`).join("");
  return `<label class="legal-filter"><span>${escapeHtml(label)}</span><select data-decision-filter="${escapeHtml(name)}"><option value="">Todos</option>${options}</select></label>`;
}

export function choosePrimaryThesis(decision) {
  const text = normalizeSearch([decision.titulo, decision.questao_juridica, decision.ratio_decidendi, decision.resumo_predator].filter(Boolean).join(" "));
  const weights = new Map([
    ["compensacao_do_credito_recebido", ["compensacao", "encontro de contas", "valor recebido", "credito a compensar"]],
    ["restituicao_por_periodo_dos_descontos", ["simples", "em dobro", "modulacao", "por periodo"]],
    ["recalculo_juros_emprestimo_consignado", ["recalculo", "taxa media", "juros de mercado", "saldo devedor"]],
    ["aplicacao_teto_juros_consignado", ["teto", "limite de juros", "outra modalidade"]],
    ["liberacao_margem_desaverbacao", ["liberacao da margem", "desaverbacao", "liberar a margem"]],
    ["reducao_indenizacao_dano_moral", ["reducao", "reduziu", "reducao do dano moral", "quantum"]],
    ["conversao_sem_pedido_expresso", ["sem pedido", "nao constava", "extra petita", "fora dos pedidos"]],
    ["prova_vinculada_a_operacao", ["outra operacao", "contrato diverso", "sem vinculo", "registros digitais"]],
    ["fraude_inexistencia_contratacao", ["fraude", "inexistencia", "falsificacao", "nao comprovou"]],
    ["validade_contratacao_digital", ["digital", "eletronica", "biometria", "selfie"]],
    ["validade_contratacao_analfabeto", ["analfabeto", "assinatura a rogo", "testemunhas"]],
    ["integracao_revisao_desvantagem_exagerada", ["integracao", "desvantagem exagerada", "reequilibrio"]],
    ["prescricao_termo_inicial_rmc", ["prescricao", "prescricional", "trato sucessivo"]],
    ["conversao_cartao_em_emprestimo_consignado", ["conversao", "converter", "emprestimo consignado"]],
    ["abusividade_rmc_perpetuidade_divida", ["abusividade", "perpetuidade", "amortizacao", "juros"]],
    ["violacao_dever_informacao_transparencia", ["dever de informacao", "transparencia", "informacao clara"]],
    ["forca_probatoria_assinatura", ["assinatura", "grafotecnica", "autenticidade"]],
    ["uso_reiterado_confirma_contratacao", ["uso reiterado", "compras", "faturas"]],
    ["credito_saque_como_prova_negocio", ["saque", "deposito", "credito em conta"]],
    ["repeticao_indebito_descontos", ["repeticao", "restituicao", "indebito"]],
    ["dano_moral_desconto_consignado", ["dano moral", "indenizacao"]],
    ["hipervulnerabilidade_consumidor_idoso", ["idoso", "hipervulnerabilidade"]],
    ["litigancia_predatoria_prova_individualizada", ["litigancia", "ma fe", "predatoria"]],
    ["vicio_consentimento_cartao_consignado", ["vicio de consentimento", "erro substancial"]],
  ]);
  return decision.teses.map((thesis, index) => ({ thesis, index, score: (weights.get(thesis.slug) || []).reduce((score, term) => score + (text.includes(term) ? 1 : 0), 0) - (thesis.slug === "vicio_consentimento_cartao_consignado" ? 0.25 : 0) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)[0]?.thesis || decision.teses[0];
}

function decisionCard(decision, thesisLabels) {
  const primaryThesis = choosePrimaryThesis(decision);
  const date = decision.identificacao.data_julgamento || decision.identificacao.data_publicacao;
  const filterRecord = {
    tribunal: decision.identificacao.tribunal,
    produtos: decision.contexto.produtos,
    temas: decision.contexto.temas,
    teses: decision.teses.map((item) => item.slug),
    statusTese: decision.teses.map((item) => item.status),
  };
  const attributes = Object.entries(filterRecord).map(([key, value]) => `data-${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}="${escapeHtml(Array.isArray(value) ? value.join("|") : value)}"`).join(" ");
  const resultItems = [
    known(decision.resultado.contrato) ? `<span><small>Contrato</small>${escapeHtml(humanize(decision.resultado.contrato))}</span>` : "",
    known(decision.resultado.dano_moral) ? `<span><small>Dano moral</small>${escapeHtml(humanize(decision.resultado.dano_moral))}</span>` : "",
  ].filter(Boolean).join("");
  return `<article class="legal-card" data-decision-card data-search="${escapeHtml(createDecisionSearchText(decision, { thesisLabels, foundationLabels }))}" ${attributes}>
    <div class="legal-card-meta"><strong>${escapeHtml(decision.identificacao.tribunal)}</strong><span>${escapeHtml(decision.identificacao.orgao_julgador)}</span><time>${escapeHtml(displayDate(date))}</time></div>
    <h2>${escapeHtml(decision.titulo)}</h2><p>${escapeHtml(decision.resumo_predator)}</p>
    <div class="legal-pills">${pills([...decision.contexto.produtos, ...decision.contexto.temas])}</div>
    <div class="legal-thesis"><small>Tese principal</small><strong>${escapeHtml(thesisLabels.get(primaryThesis.slug) || humanize(primaryThesis.slug))}</strong><span data-thesis-status="${escapeHtml(primaryThesis.status)}">${escapeHtml(humanize(primaryThesis.status))}</span></div>
    ${resultItems ? `<div class="legal-results">${resultItems}</div>` : ""}
    <a class="legal-card-link" href="${BASE}/jurisprudencia/${escapeHtml(decision.id)}/">Ver decisão ${icon("arrow-right",16)}</a>
  </article>`;
}

const { tema_1414: precedentAlert } = await readYaml(join(ROOT, "data", "avisos.yaml"));

function precedentNotice(products) {
  if (!precedentAlert?.ativo || !products.some((product) => precedentAlert.produtos.includes(product))) return "";
  return `<aside class="decision-review-notice precedent-notice"><strong>${escapeHtml(precedentAlert.titulo)}</strong><p>${escapeHtml(precedentAlert.texto)}</p><p>Situação conferida em ${escapeHtml(displayDate(precedentAlert.conferido_em))}. <a href="${escapeHtml(precedentAlert.fonte)}" target="_blank" rel="noopener">Consultar o tema no STJ</a></p></aside>`;
}

function renderDecisionPage(decision, thesisLabels, foundationLabels, relatedEditions = []) {
  const identification = decision.identificacao;
  const sourceUrl = decision.fonte.url_inteiro_teor || decision.fonte.url_original;
  const pendingHumanReview = decision.revisao?.status === "automatizada_pendente_revisao_humana";
  const reviewNotice = pendingHumanReview ? `<aside class="decision-review-notice"><strong>Análise automatizada — revisão humana pendente</strong><p>Este caso já passou pelos controles técnicos e jurídicos automatizados do Litigante. O conteúdo será conferido manualmente após a publicação e poderá receber correções.</p></aside>` : "";
  const thesisItems = decision.teses.map((item) => `<li><a href="${BASE}/teses/${escapeHtml(item.slug)}/"><strong>${escapeHtml(thesisLabels.get(item.slug) || humanize(item.slug))}</strong></a><span>${escapeHtml(humanize(item.status))}</span></li>`).join("");
  return shell({
    section: "Jurisprudência", context: "Decisão", reading: true,
  title: `${decision.titulo} — Litigante`, description: decision.resumo_predator,
    content: `<main class="decision-page"><div class="lt-tools"><a class="back" href="${BASE}/jurisprudencia/">${icon("arrow-left",16)} Jurisprudência</a>
      <button data-copy-link aria-label="Copiar link" title="Copiar link">${icon("link-2",18)}</button>
      <button class="lt-print" title="Imprimir" aria-label="Imprimir">${icon("printer",18)}</button></div>
      <div class="edition-kicker">${escapeHtml(identification.tribunal)} · ${escapeHtml(identification.processo)}</div>
      <h1>${escapeHtml(decision.titulo)}</h1>${precedentNotice(decision.contexto.produtos)}${reviewNotice}<p class="decision-editorial-label">RESUMO EDITORIAL LITIGANTE</p><p class="edition-summary">${escapeHtml(decision.resumo_predator)}</p>
      <dl class="decision-identification">${detailItem("Tribunal", identification.tribunal)}${detailItem("Processo", identification.processo)}${detailItem("Tipo de decisão", identification.tipo_decisao, humanize)}${detailItem("Órgão julgador", identification.orgao_julgador)}${detailItem("Relator", identification.relator)}${detailItem("Data de julgamento", displayDate(identification.data_julgamento))}${detailItem("Data de publicação", displayDate(identification.data_publicacao))}</dl>
      ${listSection("Contexto fático", decision.contexto.fatos_relevantes)}
      ${listSection("Perfil do consumidor", decision.contexto.perfis_consumidor)}
      ${known(decision.contexto.meio_contratacao) ? `<section class="decision-section"><h2>Meio de contratação</h2><p>${escapeHtml(humanize(decision.contexto.meio_contratacao))}</p></section>` : ""}
      ${listSection("Provas e elementos probatórios", decision.provas)}
      ${decision.questao_juridica ? `<section class="decision-section"><h2>Questão jurídica</h2><p>${escapeHtml(decision.questao_juridica)}</p></section>` : ""}
      ${decision.ratio_decidendi ? `<section class="decision-section"><h2>Ratio decidendi</h2><p>${escapeHtml(decision.ratio_decidendi)}</p></section>` : ""}
      <section class="decision-section"><h2>Teses enfrentadas</h2><ul class="decision-relations">${thesisItems}</ul></section>
      <section class="decision-section"><h2>Fundamentos identificados</h2><div class="legal-pills">${decision.fundamentos.map((slug) => `<a class="legal-pill" href="${BASE}/fundamentos/${escapeHtml(slug)}/">${escapeHtml(foundationLabels.get(slug) || humanize(slug))}</a>`).join("")}</div></section>
      <section class="decision-section"><h2>Resultados</h2><dl class="decision-results">${detailItem("Contrato", decision.resultado.contrato, humanize)}${detailItem("Conversão", decision.resultado.conversao, humanize)}${detailItem("Repetição do indébito", decision.resultado.repeticao_indebito, humanize)}${detailItem("Dano moral", decision.resultado.dano_moral, humanize)}</dl></section>
      ${decision.resultado.processual ? `<section class="decision-section"><h2>Resultado processual</h2><p>${escapeHtml(decision.resultado.processual)}</p></section>` : ""}
      ${listSection("Efeitos materiais", decision.resultado.efeitos_materiais)}
      <section class="decision-section"><h2>Natureza e autoridade</h2><dl class="decision-results">${detailItem("Natureza da fonte", decision.fonte.natureza, humanize)}${detailItem("Autoridade", decision.autoridade, humanize)}</dl></section>
      ${renderDecisionEditionRelations({ editions: relatedEditions, base: BASE })}
      <section class="decision-source"><div><p class="signal">FONTE JURÍDICA</p><h2>Consulte a decisão na origem</h2><p>A síntese acima é conteúdo editorial do Litigante e não substitui a leitura do documento oficial.</p></div><a href="${escapeHtml(sourceUrl)}" target="_blank" rel="noopener">${decision.fonte.url_inteiro_teor ? "Acessar inteiro teor" : "Acessar fonte oficial"} ${icon("external-link",16)}</a></section>
    </main>`,
  });
}

function indicators(items) {
  return `<dl class="entity-indicators">${items.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>`;
}

function relatedDecisions(decisions, thesisSlug = "") {
  if (!decisions.length) return `<p class="entity-empty">Nenhuma decisão catalogada utiliza esta relação na amostra atual.</p>`;
  return `<div class="related-decisions">${decisions.map((decision) => {
    const thesis = thesisSlug ? decision.teses.find((item) => item.slug === thesisSlug) : null;
    return `<article><div><span>${escapeHtml(decision.identificacao.tribunal)} · ${escapeHtml(decision.identificacao.processo)}</span><h3>${escapeHtml(decision.titulo)}</h3>${thesis ? `<p>Tese: <strong>${escapeHtml(humanize(thesis.status))}</strong></p>` : ""}</div><a href="${BASE}/jurisprudencia/${escapeHtml(decision.id)}/">Ver decisão ${icon("arrow-right",16)}</a></article>`;
  }).join("")}</div>`;
}

function thesisOutcomes(related, slug) {
  if (!related.length) return "";
  const counts = new Map();
  for (const decision of related) {
    const { status } = decision.teses.find((item) => item.slug === slug);
    counts.set(status, (counts.get(status) || 0) + 1);
  }
  const links = [...counts].sort((a, b) => b[1] - a[1]).map(([status, count]) => {
    const query = new URLSearchParams({ tese: slug, statusTese: status });
    return `<a class="legal-pill" href="${BASE}/jurisprudencia/?${escapeHtml(query.toString())}">${escapeHtml(humanize(status))} · ${count}</a>`;
  });
  return `<section class="decision-section"><h2>Resultado da tese na amostra</h2><div class="legal-pills">${links.join("")}</div></section>`;
}

function renderThesisPage(aggregate) {
  const { thesis, decisions: related, foundations, tribunals, latestDecision: latestRelated, products, themes, evidence } = aggregate;
  const latest = latestRelated ? displayDate(decisionDate(latestRelated)) : "Não disponível";
  return shell({
    section: "Teses", context: "Tese", reading: true,
  title: `${thesis.titulo} — Teses — Litigante`, description: thesis.sintese,
    content: `<main class="entity-page"><div class="lt-tools"><a class="back" href="${BASE}/teses/">${icon("arrow-left",16)} Banco de Teses</a>
      <button data-copy-link aria-label="Copiar link" title="Copiar link">${icon("link-2",18)}</button>
      <button class="lt-print" title="Imprimir" aria-label="Imprimir">${icon("printer",18)}</button></div>
      <div class="edition-kicker">TESE EM ACOMPANHAMENTO</div><h1>${escapeHtml(thesis.titulo)}</h1>${precedentNotice(thesis.produtos)}
      <section class="entity-intro"><div><p class="signal">QUESTÃO JURÍDICA</p><p>${escapeHtml(thesis.questao_juridica)}</p></div><div><p class="signal">SÍNTESE LITIGANTE</p><p>${escapeHtml(thesis.sintese)}</p></div></section>
      ${indicators([["Decisões", String(related.length)],["Tribunais", String(tribunals.length)],["Fundamentos usados", String(foundations.length)],["Última decisão", latest]])}
      ${thesisOutcomes(related, thesis.slug)}
      <section class="decision-section"><h2>Escopo da amostra</h2><div class="entity-columns"><div><h3>Produtos</h3><div class="legal-pills">${pills(products)}</div></div><div><h3>Temas identificados</h3><div class="legal-pills">${pills(themes)}</div></div><div><h3>Tribunais representados</h3><div class="legal-pills">${pills(tribunals)}</div></div></div></section>
      <section class="decision-section"><h2>Fundamentos relacionados</h2><div class="entity-link-grid">${foundations.map((foundation) => `<a href="${BASE}/fundamentos/${escapeHtml(foundation.slug)}/"><strong>${escapeHtml(foundation.titulo)}</strong><span>${escapeHtml(foundation.formulacao)}</span></a>`).join("")}</div></section>
      ${evidence.length ? `<section class="decision-section"><h2>Provas recorrentes</h2><div class="legal-pills">${evidence.map((item) => `<span class="legal-pill">${escapeHtml(humanize(item.slug))} · ${item.count}</span>`).join("")}</div></section>` : ""}
      <section class="decision-section"><h2>Decisões relacionadas</h2>${relatedDecisions(related, thesis.slug)}</section>
      <aside class="sample-note"><strong>Limite da amostra</strong><p>Os indicadores refletem somente as decisões catalogadas no dataset atual e não representam conclusão sobre entendimento consolidado ou posição majoritária.</p></aside>
    </main>`,
  });
}

function renderFoundationPage(aggregate) {
  const { foundation, decisions: related, theses: relatedTheses, evidence } = aggregate;
  return shell({
    section: "Fundamentos", context: "Fundamento", reading: true,
  title: `${foundation.titulo} — Fundamentos — Litigante`, description: foundation.formulacao,
    content: `<main class="entity-page"><div class="lt-tools"><a class="back" href="${BASE}/fundamentos/">${icon("arrow-left",16)} Banco de Fundamentos</a>
      <button data-copy-link aria-label="Copiar link" title="Copiar link">${icon("link-2",18)}</button>
      <button class="lt-print" title="Imprimir" aria-label="Imprimir">${icon("printer",18)}</button></div>
      <div class="edition-kicker">FUNDAMENTO JURÍDICO</div><h1>${escapeHtml(foundation.titulo)}</h1>
      <section class="entity-intro"><div><p class="signal">FORMULAÇÃO TÉCNICA</p><p>${escapeHtml(foundation.formulacao)}</p></div></section>
      ${indicators([["Decisões relacionadas", String(related.length)],["Teses relacionadas", String(relatedTheses.length)]])}
      <section class="decision-section"><h2>Aplicabilidade</h2><div class="entity-columns"><div><h3>Produtos</h3><div class="legal-pills">${pills(foundation.produtos)}</div></div><div><h3>Temas</h3><div class="legal-pills">${pills(foundation.temas)}</div></div></div></section>
      ${foundation.base_normativa?.length ? `<section class="decision-section"><h2>Base normativa</h2><ul class="normative-list">${foundation.base_normativa.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul></section>` : ""}
      ${foundation.frase_peca ? `<section class="decision-section foundation-statement"><h2>Frase de peça</h2>${renderEditorialStatement(foundation.frase_peca, { showLabel: false })}</section>` : ""}
      ${evidence.length ? `<section class="decision-section"><h2>Provas relacionadas</h2><div class="legal-pills">${evidence.map((item) => `<span class="legal-pill">${escapeHtml(humanize(item.slug))} · ${item.count}</span>`).join("")}</div></section>` : ""}
      <section class="decision-section"><h2>Teses relacionadas</h2><div class="entity-link-grid">${relatedTheses.map((thesis) => `<a href="${BASE}/teses/${escapeHtml(thesis.slug)}/"><strong>${escapeHtml(thesis.titulo)}</strong><span>${escapeHtml(thesis.questao_juridica)}</span></a>`).join("")}</div></section>
      <section class="decision-section"><h2>Decisões relacionadas</h2>${relatedDecisions(related)}</section>
    </main>`,
  });
}

const legalData = await loadData(ROOT);
await rm(DIST, { recursive: true, force: true });
await mkdir(join(DIST, "assets"), { recursive: true });
await cp(join(ROOT, "src", "style.css"), join(DIST, "assets", "style.css"));
await cp(join(ROOT, "src", "editorial"), join(DIST, "assets", "editorial"), { recursive: true });
for (const file of ["icons.svg", "LICENSE-lucide"]) {
  await cp(join(ROOT, "src", "mongarde", file), join(DIST, "assets", "editorial", file));
}
await writeFile(join(DIST, "favicon.svg"), faviconMarkup);
await writeFile(join(DIST, "favicon-litigante-roman.svg"), faviconMarkup);

await cp(join(ROOT, "src", "jurisprudencia-filter.mjs"), join(DIST, "assets", "jurisprudencia-filter.mjs"));
await writeFile(join(DIST, ".nojekyll"), "");

const names = (await readdir(CONTENT)).filter((name) => name.endsWith(".md") && !name.startsWith("_"));
const editions = [];
for (const name of names) editions.push(parseEdition(await readFile(join(CONTENT, name), "utf8"), name));
editions.sort((a, b) => b.data.localeCompare(a.data));
if (!editions.length) throw new Error("Nenhuma edição encontrada");

// Fichas em revisão ou arquivadas permanecem na base e ficam fora do site.
const decisions = legalData.decisions.map(({ value }) => value).filter((decision) => decision.status === "ativo").sort((a, b) => {
  const dateA = a.identificacao.data_julgamento || a.identificacao.data_publicacao || "";
  const dateB = b.identificacao.data_julgamento || b.identificacao.data_publicacao || "";
  return dateB.localeCompare(dateA) || a.id.localeCompare(b.id);
});
const activeTheses = legalData.theses.map(({ value }) => value).filter((thesis) => thesis.status === "ativo");
const activeFoundations = legalData.foundations.map(({ value }) => value).filter((foundation) => foundation.status === "ativo");
const thesisLabels = new Map(legalData.theses.map(({ value }) => [value.slug, value.titulo]));
const foundationLabels = new Map(legalData.foundations.map(({ value }) => [value.slug, value.titulo]));
const decisionsById = new Map(decisions.map((decision) => [decision.id, decision]));
const editionsByDecision = buildEditorialRelations(editions, decisions);
const latest = editions[0];
const { brand, brandStyle, shell, icon, cover, collection, latestUrl } = createInterface({
  base: BASE, latest, editions, metrics: legalHomeMetrics(decisions, activeTheses, activeFoundations),
});

for (const edition of editions) {
  const directory = join(DIST, "edicoes", edition.slug);
  await mkdir(directory, { recursive: true });
  const page = shell({
    section: "Edições", context: "Leitura", reading: true,
    title: `${edition.titulo} — Litigante`,
    description: edition.resumo,
    content: `<main class="edition-page"><div class="lt-tools"><a class="back" href="${BASE}/#edicoes">${icon("arrow-left",16)} Todas as edições</a>
      <button data-copy-link aria-label="Copiar link" title="Copiar link">${icon("link-2",18)}</button>
      <button class="lt-print" title="Imprimir" aria-label="Imprimir">${icon("printer",18)}</button></div>
      <div class="edition-kicker">EDIÇÃO ${escapeHtml(edition.numero)} · ${dateLabel(edition.data)} · ${escapeHtml(edition.categoria)}</div>
      <h1>${escapeHtml(edition.titulo)}</h1><p class="edition-summary">${escapeHtml(edition.resumo)}</p>
      ${renderEditionIntegration({ edition, decisionsById, thesisLabels, base: BASE, humanize })}
      <section id="analise-completa" class="edition-body" aria-labelledby="analysis-title"><div class="edition-body-heading"><p class="signal">ANÁLISE COMPLETA</p><h2 id="analysis-title">Da notícia à aplicação prática</h2><p>Fato, contexto, consequência jurídica e aplicação prática em uma leitura contínua.</p></div>${markdown(edition.body)}</section></main>`,
  });
  await writeFile(join(directory, "index.html"), page);
}

const filterValues = (getter) => [...new Set(decisions.flatMap(getter))].sort((a, b) => a.localeCompare(b, "pt-BR"));
const tribunals = filterValues((decision) => [decision.identificacao.tribunal]);
const products = filterValues((decision) => decision.contexto.produtos);
const themes = filterValues((decision) => decision.contexto.temas);
const theses = filterValues((decision) => decision.teses.map((item) => item.slug));
const thesisStatuses = filterValues((decision) => decision.teses.map((item) => item.status));
const jurisprudenceDirectory = join(DIST, "jurisprudencia");
await mkdir(jurisprudenceDirectory, { recursive: true });

for (const decision of decisions) {
  const directory = join(jurisprudenceDirectory, decision.id);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "index.html"), renderDecisionPage(decision, thesisLabels, foundationLabels, editionsByDecision.get(decision.id)));
}

const jurisprudencePage = shell({
  section: "Jurisprudência", context: "Acervo jurídico",
  title: "Jurisprudência — Litigante",
  description: "Decisões selecionadas e estruturadas pelo Litigante para pesquisa em Direito Bancário.",
  content: `<main class="jurisprudence-page"><section class="legal-hero"><p class="signal">INTELIGÊNCIA JURÍDICA</p><h1>Jurisprudência</h1><p>Decisões selecionadas e estruturadas pelo Litigante para pesquisa em Direito Bancário aplicado a aposentados e pensionistas do INSS.</p></section>${precedentNotice(products)}
    <section class="legal-explorer" aria-labelledby="legal-results-title">
      <form class="legal-search-row" data-decision-form><label><span>Pesquisar jurisprudência</span><input type="search" data-decision-search placeholder="Processo, tribunal, tese, tema ou fundamento"></label><button type="submit" data-apply-filters>Aplicar filtros</button><button type="button" data-clear-filters>Limpar filtros</button></form>
      <div class="legal-filter-grid">${selectFilter("tribunal", "Tribunal", tribunals)}${selectFilter("produto", "Produto", products)}${selectFilter("tema", "Tema", themes)}${selectFilter("tese", "Tese", theses, thesisLabels)}${selectFilter("statusTese", "Resultado da tese", thesisStatuses)}</div>
      <div class="legal-results-head"><h2 id="legal-results-title">Decisões catalogadas</h2><p aria-live="polite"><strong data-result-count>${decisions.length}</strong> <span data-result-label>resultados</span></p></div>
      <div class="legal-card-list">${decisions.map((decision) => decisionCard(decision, thesisLabels)).join("\n")}</div>
      <p class="legal-empty" data-decision-empty hidden>Nenhuma decisão corresponde aos critérios informados.</p>
    </section></main>`,
  script: `<script type="module">import{matchesDecision}from'${BASE}/assets/jurisprudencia-filter.mjs';const form=document.querySelector('[data-decision-form]'),search=document.querySelector('[data-decision-search]'),selects=[...document.querySelectorAll('[data-decision-filter]')],cards=[...document.querySelectorAll('[data-decision-card]')],count=document.querySelector('[data-result-count]'),empty=document.querySelector('[data-decision-empty]');const split=value=>value?value.split('|'):[];function apply(){const filters={query:search.value};selects.forEach(select=>filters[select.dataset.decisionFilter]=select.value);let visible=0;cards.forEach(card=>{const record={search:card.dataset.search,tribunal:card.dataset.tribunal,produtos:split(card.dataset.produtos),temas:split(card.dataset.temas),teses:split(card.dataset.teses),statusTese:split(card.dataset.statusTese)};const show=matchesDecision(record,filters);card.hidden=!show;if(show)visible++});count.textContent=visible;document.querySelector('[data-result-label]').textContent=visible===1?'resultado':'resultados';empty.hidden=visible!==0}const params=new URLSearchParams(location.search);for(const select of selects){const value=params.get(select.dataset.decisionFilter);if(value&&Array.from(select.options).some(o=>o.value===value))select.value=value}form.addEventListener('submit',event=>{event.preventDefault();apply()});search.addEventListener('input',apply);selects.forEach(select=>select.addEventListener('change',()=>{const url=new URL(location.href);for(const s of selects){const name=s.dataset.decisionFilter;if(s.value)url.searchParams.set(name,s.value);else url.searchParams.delete(name)}history.replaceState(null,'',url);apply()}));document.querySelector('[data-clear-filters]').addEventListener('click',()=>{search.value='';if(location.search)history.replaceState(null,'',location.pathname);selects.forEach(select=>select.value='');apply();search.focus()});apply();</script>`,
});
await writeFile(join(jurisprudenceDirectory, "index.html"), jurisprudencePage);

const thesisAggregates = activeTheses.map((thesis) => {
  const aggregate = aggregateThesis(thesis, decisions, activeFoundations);
  // A single ruling can address unrelated issues. Only show grounds assigned to this thesis.
  return { ...aggregate, foundations: aggregate.foundations.filter((item) => thesis.fundamentos.includes(item.slug)) };
});
const foundationAggregates = activeFoundations.map((foundation) => aggregateFoundation(foundation, decisions, activeTheses));

const thesesDirectory = join(DIST, "teses");
await mkdir(thesesDirectory, { recursive: true });
for (const aggregate of thesisAggregates) {
  const directory = join(thesesDirectory, aggregate.thesis.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "index.html"), renderThesisPage(aggregate));
}
const thesesPage = shell({
  section: "Teses", context: "Acervo jurídico",
  title: "Banco de Teses — Litigante",
  description: "Questões jurídicas acompanhadas a partir das decisões catalogadas pelo Litigante.",
  content: `<main class="jurisprudence-page"><section class="legal-hero"><p class="signal">INTELIGÊNCIA JURÍDICA</p><h1>Banco de Teses</h1><p>${activeTheses.length} teses identificadas nas decisões do acervo. Consulte os fundamentos e veja como os tribunais decidiram cada questão.</p></section><section class="entity-index"><div class="entity-index-grid">${thesisAggregates.map(({ thesis, decisions: related, tribunals: represented, foundations, latestDecision: latest, products, themes: relatedThemes }) => `<article class="entity-card"><p class="signal">TESE EM ACOMPANHAMENTO</p><h2>${escapeHtml(thesis.titulo)}</h2><p>${escapeHtml(thesis.sintese)}</p><div class="legal-pills">${pills([...products, ...relatedThemes])}</div>${indicators([["Decisões", String(related.length)],["Tribunais", String(represented.length)],["Fundamentos", String(foundations.length)],["Última decisão", latest ? displayDate(decisionDate(latest)) : "Não disponível"]])}<a href="${BASE}/teses/${escapeHtml(thesis.slug)}/">Explorar tese ${icon("arrow-right",16)}</a></article>`).join("")}</div></section></main>`,
});
await writeFile(join(thesesDirectory, "index.html"), thesesPage);

const foundationsDirectory = join(DIST, "fundamentos");
await mkdir(foundationsDirectory, { recursive: true });
for (const aggregate of foundationAggregates) {
  const directory = join(foundationsDirectory, aggregate.foundation.slug);
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, "index.html"), renderFoundationPage(aggregate));
}
const foundationsPage = shell({
  section: "Fundamentos", context: "Acervo jurídico",
  title: "Banco de Fundamentos — Litigante",
  description: "Razões jurídicas e probatórias identificadas no acervo do Litigante.",
  content: `<main class="jurisprudence-page"><section class="legal-hero"><p class="signal">INTELIGÊNCIA JURÍDICA</p><h1>Banco de Fundamentos</h1><p>${activeFoundations.length} fundamentos identificados no acervo. Veja quais razões e provas sustentaram as decisões.</p></section><section class="entity-index"><div class="entity-index-grid">${foundationAggregates.map(({ foundation, decisions: related, theses: relatedTheses }) => `<article class="entity-card"><p class="signal">FUNDAMENTO</p><h2>${escapeHtml(foundation.titulo)}</h2><p>${escapeHtml(foundation.formulacao)}</p><div class="legal-pills">${pills([...foundation.produtos, ...foundation.temas])}</div>${indicators([["Decisões", String(related.length)],["Teses", String(relatedTheses.length)]])}<a href="${BASE}/fundamentos/${escapeHtml(foundation.slug)}/">Explorar fundamento ${icon("arrow-right",16)}</a></article>`).join("")}</div></section></main>`,
});
await writeFile(join(foundationsDirectory, "index.html"), foundationsPage);

const categories = [...new Set(editions.map((item) => item.categoria))].sort((a,b) => a.localeCompare(b, "pt-BR"));
const cards = editions.map((edition) => `<article class="edition-card" data-category="${escapeHtml(edition.categoria)}" data-search="${escapeHtml(normalize(`${edition.numero} ${edition.titulo} ${edition.resumo} ${edition.categoria}`))}">
  <div class="edition-number"><span>EDIÇÃO</span><strong>${escapeHtml(edition.numero)}</strong></div>
  <div><div class="edition-meta"><span class="lt-compact-number">Nº ${escapeHtml(edition.numero)} · </span>${dateLabel(edition.data)} · ${escapeHtml(edition.categoria)}</div><h3>${escapeHtml(edition.titulo)}</h3><p>${escapeHtml(edition.resumo)}</p></div>
  <a class="edition-link" href="${BASE}/edicoes/${edition.slug}/" aria-label="Ler ${escapeHtml(edition.titulo)}">${icon("arrow-up-right")}</a></article>`).join("\n");

const readerLinks = [
  ["pix", "shield-alert", "Caí em um golpe no Pix", "Conteste a transação e confira o prazo do MED."],
  ["alerta", "compass", "Recebi uma mensagem suspeita", "Reconheça sinais de fraude e avise outras pessoas."],
  ["diagnostico", "search", "Não reconheço um desconto do INSS", "Identifique os códigos de reserva e desconto no extrato."],
  ["calculadora", "layout-dashboard", "Pago o cartão e a dívida continua", "Some os pagamentos e simule o saldo do cartão consignado."],
  ["comparador", "scale", "Quero comparar os juros", "Consulte a média do Banco Central para o mês do contrato."],
  ["radar", "landmark", "Consultar reclamações por banco", "Veja os indicadores do Banco Central e os canais de atendimento."],
  ["provas", "file-check-2", "Preciso organizar meus documentos", "Reúna datas, protocolos e pendências em um resumo em PDF."],
  ["explica", "layers", "Tenho outra dúvida bancária", "Explore os guias sobre empréstimos, benefícios e Pix."],
];

const home = shell({
  title: "Litigante — Direito Bancário no Radar",
  description: "Informação jurídica clara sobre direitos, decisões e mudanças que afetam a vida real, com atenção a Direito Bancário e RMC/RCC.",
  content: `<main class="lt-home">
    <nav class="lt-routes" aria-label="Acesso por público">
      <a href="#consumidor">${icon("compass",21)}<span>Para consumidores</span>${icon("chevron-down",16)}</a>
      <a href="#advocacia">${icon("scale",21)}<span>Para advogados</span>${icon("chevron-down",16)}</a>
      <a href="${BASE}/pix/">Golpe no Pix? Veja como agir ${icon("arrow-up-right",16)}</a>
    </nav>
    ${cover(extractNews(latest.body))}
    <section id="consumidor" aria-labelledby="consumer-heading">
      <div class="lt-section-head">
        <div><p class="signal">Para consumidores</p><h2 id="consumer-heading">O que aconteceu?</h2></div>
        <a href="${BASE}/ferramentas/">Central de ferramentas ${icon("arrow-up-right",17)}</a>
      </div>
      <div class="lt-situations">${readerLinks.map(([slug,glyph,title,detail]) => `<a id="${slug}" href="${BASE}/${slug}/">
        ${icon(glyph,23)}<span><strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span></span>${icon("arrow-up-right",18)}</a>`).join("")}</div>
    </section>
    <section id="advocacia" aria-labelledby="legal-heading">
      <div class="lt-section-head">
        <div><p class="signal">Para advogados</p><h2 id="legal-heading">Pesquisa e prática jurídica</h2></div>
        <nav aria-label="Pesquisa jurídica">
          <a href="${BASE}/jurisprudencia/">Jurisprudência ${icon("arrow-up-right",15)}</a>
          <a href="${BASE}/teses/">Teses ${icon("arrow-up-right",15)}</a>
          <a href="${BASE}/fundamentos/">Fundamentos ${icon("arrow-up-right",15)}</a>
        </nav>
      </div>
      ${renderApplication(latest)}
    </section>
    <section class="lt-paper archive" id="edicoes">
      <div class="lt-row-title"><span>${icon("archive")}</span><h2>Arquivo de edições</h2><small id="archive-count" aria-live="polite">${editions.length} edições</small></div>
      <div class="lt-filters">
        <label>${icon("search",17)}<input id="search" type="search" placeholder="Buscar por tema, número ou título" aria-label="Buscar no arquivo"></label>
        <label>${icon("sliders-horizontal",17)}<select id="category" aria-label="Categoria"><option value="">Todas as categorias</option>${categories.map((category) => `<option>${escapeHtml(category)}</option>`).join("")}</select></label>
      </div>
      <div id="edition-list">${cards}</div><p id="empty" hidden>Nenhuma edição encontrada.</p>
      <button type="button" id="more-editions" class="lt-btn" aria-controls="edition-list" hidden>Mostrar mais edições</button>
    </section>
    <section class="lt-paper about" id="sobre"><p class="signal">Sobre o Litigante</p><h2>Quem escreve o Litigante</h2><p>Alexandre Oliveira, advogado inscrito na OAB/MA sob o nº 32.892, reúne aqui notícias, decisões e ferramentas para entender as relações entre bancos e consumidores.</p><p class="lt-profile-links"><a href="${BASE}/explica/">Guias do consumidor</a> · <a href="https://alexandreoliveiraadv.com.br/?utm_source=litigante&amp;utm_medium=referral&amp;utm_campaign=capa" rel="noreferrer">Site do escritório ${icon("arrow-up-right",16)}</a></p></section></main>`,
});
const SITE_URL = "https://oalexandreoliveira.github.io/predator-news";
const toolAlert = precedentAlert.ativo
  ? `<div class="precedent-notice" style="background:#f2e6db;border-left:4px solid #aa3018;padding:18px;margin:24px 0;font-size:16px"><b>${escapeHtml(precedentAlert.titulo)}</b><p style="margin:8px 0">${escapeHtml(precedentAlert.texto_ferramentas)}</p><p style="margin:0">Situação conferida em ${escapeHtml(displayDate(precedentAlert.conferido_em))}. <a href="${escapeHtml(precedentAlert.fonte)}" target="_blank" rel="noopener">Consultar o tema no STJ</a></p></div>`
  : "";
for (const tool of ["pix", "comparador", "calculadora", "diagnostico", "provas", "ferramentas"]) {
  const directory = join(DIST, tool);
  await mkdir(directory, { recursive: true });
  let html = await readFile(join(ROOT, "src", tool + ".html"), "utf8");
  // Mantém os HTMLs de origem utilizáveis sem a etapa de publicação.
  html = html.replace(/<header><a [^>]*>(?:<strong>)?Litigante(?:<\/strong>)?<\/a>/, `<header>${brand}`)
    .replace("</style>", `</style>${brandStyle}`);
  if (!["provas", "ferramentas"].includes(tool)) {
    html = html.replace("<footer>", '<footer><a href="../ferramentas/">Central de ferramentas ↗</a> ');
  }
  html = html.replace("<footer>", '<footer><a href="../explica/">Litigante Explica ↗</a> ');
  if (tool === "pix" || tool === "ferramentas") html = html.replace("<footer>", '<footer><a href="../alerta/">Alertas de golpes ↗</a> ');
  html = html.replace("<!--tema-1414-->", toolAlert);
  const pageTitle = html.match(/<title>([^<]+)<\/title>/)[1];
  const pageDescription = html.match(/<meta name="description" content="([^"]+)">/)[1];
  html = html.replace("</title>", `</title>
<link rel="icon" type="image/svg+xml" href="../favicon.svg?v=aspas"><link rel="canonical" href="${SITE_URL}/${tool}/">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Litigante"><meta property="og:title" content="${pageTitle}"><meta property="og:description" content="${pageDescription}"><meta property="og:url" content="${SITE_URL}/${tool}/"><meta property="og:image" content="${SITE_URL}/assets/editorial/capa.webp">`);
  await writeFile(join(directory, "index.html"), html);
}
await buildAlerta({ DIST, BASE, SITE_URL, brand, brandStyle, escapeHtml });
await buildRadar({ DIST, BASE, SITE_URL, brand, brandStyle, decisions, editions, extractNews, escapeHtml });
await buildExplica({ DIST, BASE, SITE_URL, brand, brandStyle, toolAlert, thesisLabels, escapeHtml });
await writeFile(join(DIST, "index.html"), home);
console.log(`Litigante: ${editions.length} edição(ões) gerada(s).`);
