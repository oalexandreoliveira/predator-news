// Lê o resultado na parte da ementa que relata o julgamento. Na dúvida devolve null.
const fold = value => String(value ?? '').replace(/<[^>]*>/g, ' ').normalize('NFD').replace(/\p{M}/gu, '')
  .replace(/\s+/g, ' ').toLowerCase().trim();

const NEG = /\b(?:nao|sem|descab\w*|inviab\w*|inviavel|impossib\w*|inexist\w*|inocorr\w*|incab\w*|indevid[oa]s?|improced\w*|afastad\w*|ausencia|ausente|prejudicad\w*)\b/;
// Complementos que a ementa separa por ponto: "VÍCIO DE CONSENTIMENTO. NÃO CONFIGURADO."
const TAIL = /^(?:(?:nao|sem)\b.{0,32}|(?:inexist|inocorr|impossib|descab|incab|inviab|ausen|verificad|configurad|comprovad|cumprid|cumpriment|observ|ocorrenc|possibilid)\w*)$/;
const CLAIM = /\b(?:alega\w*|pretens\w*|pedido|acao|sustenta\w*|suposta?)\b/;
// Frases de causa e efeito negam a prova, não o resultado: "contrato inexistente enseja dano moral".
const EFFECT = /\b(?:enseja\w*|autoriza\w*|impoe\w*|acarreta\w*|gera)\b/;

export function decidedClauses(ementa) {
  const text = fold(ementa);
  const caseStart = text.search(/caso em exame|\b1\s*[.\-)]\s*(?:trata-se|cuida-se|apelacao|acao)\b/);
  const head = caseStart > 0 ? text.slice(0, caseStart) : text.slice(0, 900);
  const rest = caseStart > 0 ? text.slice(caseStart) : '';
  const end = rest.search(/dispositivo e tese|\biv\b[ .\-–)]*dispositivo/);
  const ruling = end >= 0 ? rest.slice(end).split(/dispositivos relevantes|jurisprudencia relevante/)[0] : '';
  const clauses = [];
  for (const raw of `${head}. ${ruling}`.split(/[.;:]\s*/)) {
    const part = raw.trim();
    if (!part) continue;
    if (clauses.length && TAIL.test(part)) clauses[clauses.length - 1] += ` ${part}`;
    else clauses.push(part);
  }
  return clauses;
}

const only = values => { const found = new Set(values.filter(Boolean)); return found.size === 1 ? [...found][0] : null; };

export function readOutcome(ementa) {
  const clauses = decidedClauses(ementa);
  const valid = clauses.some(c =>
    (/vicio (?:de|do|no) consentimento|falha (?:no dever de informacao|informacional)|nulidade (?:contratual|do contrato|do negocio)/.test(c) && NEG.test(c) && !CLAIM.test(c) && !EFFECT.test(c))
    || (/(?:validade|regularidade) (?:da|das|do|dos) (?:contrat|negocio)|contrat(?:o|ac(?:ao|oes)) (?:valid[oa]|regular|comprovad[oa])|dever de informacao (?:observado|cumprido|respeitado|cumprimento|observancia)|contratacao adequada/.test(c) && !/requisitos de validade/.test(c) && !NEG.test(c) && !CLAIM.test(c)));
  const invalid = clauses.some(c =>
    /falha (?:no dever de informacao|informacional)|vicio informacional|nulidade (?:contratual|do contrato)|contrato nulo|inexistencia (?:de relacao juridica|do contrato)|pratica abusiva/.test(c)
    && !/\b(?:nao|sem|inexistencia de falha|ausencia de|afastad\w*|incab\w*)\b/.test(c) && !CLAIM.test(c));
  // Fraude e falta de informação levam a resultados diferentes. Com os dois sinais, a ficha exige leitura.
  const disputed = invalid && clauses.some(c => /autenticidade|fraude|falsific/.test(c));
  const contract = valid === invalid || disputed ? null : valid ? 'mantido'
    : clauses.some(c => /conversao/.test(c) && !NEG.test(c)) ? 'convertido'
    : clauses.some(c => /inexistencia (?:de relacao juridica|do contrato)/.test(c) && !CLAIM.test(c)) ? 'inexistente' : 'anulado';
  const refund = only(clauses.filter(c => /repeticao|restituicao|devolucao/.test(c) && !CLAIM.test(c)).map(c =>
    NEG.test(c) ? 'indeferida' : /simples/.test(c) ? (/dobr/.test(c) ? null : 'simples') : /dobr/.test(c) ? 'dobro' : null));
  const moral = only(clauses.filter(c => /danos? mora(?:l|is)|extrapatrimoniais/.test(c) && !CLAIM.test(c) && !EFFECT.test(c)).map(c =>
    NEG.test(c) ? 'indeferido' : /configurad|in re ipsa|ocorrencia|devid[oa]/.test(c) ? 'deferido' : null));
  const conversion = only(clauses.filter(c => /conversao/.test(c) && /emprestimo|contrat|ajuste|operacao/.test(c) && !/\bdepende\b/.test(c) && !CLAIM.test(c)).map(c => NEG.test(c) ? 'indeferida' : /emprestimo/.test(c) ? 'deferida' : null));
  return { contract, refund, moral, conversion };
}

// Combinações em que a tese e o resultado publicado se contradizem.
export function outcomeConflicts(decision) {
  const status = Object.fromEntries((decision.teses ?? []).map(t => [t.slug, t.status]));
  const r = decision.resultado ?? {};
  const refund = status.repeticao_indebito_descontos, moral = status.dano_moral_desconto_consignado;
  const conversion = status.conversao_cartao_em_emprestimo_consignado, consent = status.vicio_consentimento_cartao_consignado;
  const found = [];
  if ((refund === 'acolhida' && r.repeticao_indebito === 'indeferida') || (refund === 'rejeitada' && ['simples', 'dobro', 'mista'].includes(r.repeticao_indebito))) found.push('repetição do indébito');
  if ((moral === 'acolhida' && r.dano_moral === 'indeferido') || (moral === 'rejeitada' && r.dano_moral === 'deferido')) found.push('dano moral');
  if ((conversion === 'acolhida' && r.conversao === 'indeferida') || (conversion === 'rejeitada' && r.conversao === 'deferida')) found.push('conversão');
  if ((consent === 'acolhida' && r.contrato === 'mantido') || (consent === 'rejeitada' && ['anulado', 'convertido'].includes(r.contrato))) found.push('vício de consentimento');
  return found;
}
