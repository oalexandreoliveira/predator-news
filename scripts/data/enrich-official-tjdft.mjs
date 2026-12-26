import { unlink, readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { searchTjdf, reviewedDecision, buildTjdfDecisionUrl } from "../../src/ingestion/adapters/tjdft-public-api.mjs";

import { examine, isRestricted } from "../../src/ingestion/classification/catalog-review.mjs";
import { readOutcome } from "../../src/ingestion/classification/outcome.mjs";
import { analyzeCatalog } from "./analyze-catalog.mjs";

const root = fileURLToPath(new URL("../..", import.meta.url));
const directory = join(root, "data", "jurisprudencia");
const fold = (value) => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const clean = (value) => String(value || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();


function analyze(decision, ementa) {
  const text = clean(ementa);
  const f = fold(text);
  const add = (array, value) => { if (!array.includes(value)) array.push(value); };
  const themes = [], facts = [], proofs = [], theses = [], foundations = [];
  const thesis = (slug, result) => { if (!theses.some((item) => item.slug === slug)) theses.push({ slug, status: result }); };
  const foundation = (slug) => add(foundations, slug);
  const outcomeRead = readOutcome(ementa);
  const valid = outcomeRead.contract === "mantido";
  const invalid = ["anulado", "inexistente", "convertido"].includes(outcomeRead.contract);
  const verdict = { indeferida: "rejeitada", indeferido: "rejeitada", simples: "acolhida", dobro: "acolhida", deferida: "acolhida", deferido: "acolhida" };
  const digital = /contratacao (?:digital|eletronica)|biometria|selfie|geolocalizacao|ip\b/.test(f);
  const fraud = /fraude|falsifica|inexistencia de (?:contrato|relacao juridica)|ausencia de prova formal/.test(f);
  const info = /dever de informacao|informacao clara|transparencia|clausulas? (?:ostensivas?|claras?)/.test(f);
  const conversion = /conversao em emprestimo consignado/.test(f);
  const repeat = /repeticao|restituicao/.test(f);
  const moral = /dano moral|danos morais/.test(f);
  const prescription = /prescri/.test(f);
  const elderly = /idos[oa]|hipervulnerab/.test(f);
  const use = /utilizacao do cartao|compras|faturas|uso (?:do|reiterado)/.test(f);
  const credit = /deposito|credito disponibilizado|transferencia|saque/.test(f);
  const signature = /assinatura|biometria|selfie|grafotecn/.test(f);
  const abusive = /abusiv|juros|amortiza|saldo devedor/.test(f);

  if (/\brmc\b|reserva de margem|cartao de credito consignado/.test(f)) themes.push("consentimento");
  if (info) { add(themes, "dever_informacao"); thesis("violacao_dever_informacao_transparencia", valid ? "rejeitada" : invalid ? "acolhida" : "resultado_nao_informado"); foundation("dever_informacao_qualificado"); foundation("informacao_sobre_amortizacao_e_custo"); }
  if (/vicio de consentimento|consentimento/.test(f)) { thesis("vicio_consentimento_cartao_consignado", valid ? "rejeitada" : invalid ? "acolhida" : "resultado_nao_informado"); foundation("autenticidade_nao_equivale_consentimento"); }
  if (digital) { add(themes, "contratacao_digital"); thesis("validade_contratacao_digital", valid ? "acolhida" : invalid ? "rejeitada" : "resultado_nao_informado"); foundation("rastreabilidade_contratacao_digital"); add(proofs, "assinatura"); }
  if (signature) { add(themes, "prova_contratacao"); thesis("forca_probatoria_assinatura", valid ? "acolhida" : invalid ? "rejeitada" : "resultado_nao_informado"); foundation("assinatura_como_prova_autoria"); add(proofs, "assinatura"); }
  if (fraud) { add(themes, "fraude_bancaria"); thesis("fraude_inexistencia_contratacao", invalid ? "acolhida" : valid ? "rejeitada" : "resultado_nao_informado"); foundation("onus_instituicao_provar_contratacao"); }
  if (conversion) { thesis("conversao_cartao_em_emprestimo_consignado", verdict[outcomeRead.conversion] ?? "resultado_nao_informado"); foundation("primazia_realidade_economica_operacao"); }
  if (repeat) { thesis("repeticao_indebito_descontos", verdict[outcomeRead.refund] ?? "resultado_nao_informado"); foundation("restituicao_conforme_boa_fe_objetiva"); }
  if (moral) { thesis("dano_moral_desconto_consignado", verdict[outcomeRead.moral] ?? "resultado_nao_informado"); foundation("dano_moral_exige_repercussao_concreta"); }
  if (prescription) { thesis("prescricao_termo_inicial_rmc", /prescricao[^.]{0,30}afastada/.test(f) ? "rejeitada" : "resultado_nao_informado"); foundation("termo_inicial_ciencia_lesao"); foundation("descontos_sucessivos_e_prescricao"); }
  if (elderly) { thesis("hipervulnerabilidade_consumidor_idoso", invalid ? "acolhida" : valid ? "rejeitada" : "resultado_nao_informado"); foundation("hipervulnerabilidade_consumidor_idoso"); add(decision.contexto.perfis_consumidor ||= [], "idoso"); }
  if (use) { add(themes, "uso_cartao"); thesis("uso_reiterado_confirma_contratacao", valid ? "acolhida" : invalid ? "rejeitada" : "resultado_nao_informado"); foundation("conduta_posterior_como_prova"); add(proofs, "historico_uso"); }
  if (credit) { add(themes, "saque"); thesis("credito_saque_como_prova_negocio", valid ? "acolhida" : invalid ? "rejeitada" : "resultado_nao_informado"); foundation("credito_em_conta_comprova_liberacao"); add(proofs, "comprovante_transferencia"); }
  if (abusive) { add(themes, "juros_abusivos"); thesis("abusividade_rmc_perpetuidade_divida", /ausencia de abusividade|juros[^.]{0,30}(?:regulares|mantidos)/.test(f) ? "rejeitada" : invalid ? "acolhida" : "resultado_nao_informado"); foundation("desconto_minimo_sem_amortizacao_adequada"); }
  if (!theses.length) thesis("vicio_consentimento_cartao_consignado", "resultado_nao_informado");
  if (!proofs.length) add(proofs, /prova documental|contrato|termo de adesao/.test(f) ? "contrato" : "nao_informado");
  if (/prova documental|contrato|termo de adesao/.test(f)) add(proofs, "contrato");

  const main = theses.find((item) => item.slug !== "vicio_consentimento_cartao_consignado") || theses[0];
  const outcome = valid ? "reconheceu a regularidade da contratação" : invalid ? "reconheceu vício relevante na contratação" : "definiu os efeitos jurídicos da controvérsia";
  const evidence = digital ? "os registros eletrônicos e a biometria" : use ? "a documentação e a utilização posterior do cartão" : credit ? "a documentação e a disponibilização do crédito" : "o conjunto documental descrito no acórdão";
  const result = decision.resultado;
  result.contrato = outcomeRead.contract ?? "nao_informado";
  result.conversao = conversion ? outcomeRead.conversion ?? "nao_informado" : "nao_aplicavel";
  result.repeticao_indebito = outcomeRead.refund ?? "nao_informado";
  result.dano_moral = outcomeRead.moral ?? "nao_informado";
  decision.contexto.temas = [...new Set(themes.length ? themes : ["prova_contratacao"])];
  decision.contexto.fatos_relevantes = [valid ? "contrato_claro" : invalid ? "contrato_diverso" : "nao_informado"];
  decision.contexto.meio_contratacao = digital ? "digital" : "nao_informado";
  decision.provas = proofs;
  decision.teses = theses;
  decision.fundamentos = foundations.length ? foundations : ["dever_informacao_qualificado"];
  decision.titulo = main.slug === "prescricao_termo_inicial_rmc" ? "Prescrição afastada em relação de trato sucessivo" : valid ? "Provas do caso confirmam a contratação consignada" : invalid ? "Falha informacional compromete a contratação consignada" : "TJDFT delimita efeitos da contratação bancária discutida";
  decision.questao_juridica = `O colegiado examinou se ${info ? "as informações contratuais foram claras e suficientes" : "a contratação foi validamente demonstrada"}${digital ? ", se os registros digitais comprovavam autoria e consentimento" : ""}${prescription ? " e se a pretensão estava prescrita" : ""}.`;
  decision.ratio_decidendi = `O TJDFT ${outcome} porque considerou determinantes ${evidence}, avaliados em conjunto com ${info ? "o dever de informação e a transparência da modalidade" : "a distribuição do ônus da prova e a execução do negócio"}.`;
  decision.resumo_predator = `O acórdão ${outcome}. A conclusão decorreu de ${evidence}${conversion ? " e também definiu o pedido de conversão para empréstimo consignado" : ""}${repeat ? ", com exame da restituição dos descontos" : ""}${moral ? " e da responsabilidade por dano moral" : ""}.`;
  decision.revisao = { status: "automatizada_pendente_revisao_humana", analisado_em: new Date().toISOString().slice(0, 10), revisado_em: null, revisor: null };
  return decision;
}

const observed = new Map();
let enriched = 0;
let unconfirmed = 0;
for (const file of (await readdir(directory)).filter((name) => name.startsWith("tjdft-") && name.endsWith(".yaml"))) {
  const path = join(directory, file);
  const decision = YAML.parse(await readFile(path, "utf8"));
  if (reviewedDecision(decision) || decision.status === "arquivado" || decision.revisao?.analisado_em) continue;
  if (decision.fonte?.recuperado_via !== "portal_tribunal" || (decision.ratio_decidendi && !decision.provas?.includes("nao_informado"))) continue;
  const response = await searchTjdf({ query: decision.identificacao.processo, tamanho: 5 });
  const record = response.records.find((item) => item.processo === decision.identificacao.processo
    && buildTjdfDecisionUrl(item) === decision.fonte.url_inteiro_teor);
  if (!record?.ementa || clean(record.ementa).length < 500 || isRestricted(decision, record)) {
    // Sem ementa pública confirmada, a ficha ainda não analisada sai do lote. Só o total vai para o log.
    await unlink(path);
    unconfirmed++;
    continue;
  }
  const before = structuredClone(decision);
  const after = analyze(decision, record.ementa);
  observed.set(after.id, examine(after, record));
  const previousDate = before.revisao?.analisado_em;
  if (previousDate && YAML.stringify(before) === YAML.stringify({
    ...after, revisao: { ...after.revisao, analisado_em: previousDate },
  })) continue;
  await writeFile(path, YAML.stringify(after), "utf8");
  enriched++;
}
console.log(`Enriquecidos ${enriched} acórdãos oficiais do TJDFT. Descartados sem ementa confirmada: ${unconfirmed}.`);
await analyzeCatalog({ observed, source: "tjdft" });
