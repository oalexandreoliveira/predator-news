import { hasRestrictedAccess } from '../adapters/publicity.mjs';

// Signals for editorial review. These expressions never decide the outcome of a claim.
const normalize = text => String(text ?? '').replace(/<[^>]*>/g, ' ').normalize('NFD')
  .replace(/\p{M}/gu, '').replace(/\s+/g, ' ').toLowerCase().trim();

export const thesisSignals = {
  abusividade_rmc_perpetuidade_divida: /divida (?:sem fim|impagavel|perpetua)|nao amortiza|sem amortizacao|saldo (?:que )?nao diminui/,
  conversao_cartao_em_emprestimo_consignado: /conver(?:sao|t\w*)[^.]{0,72}(?:emprestimo|mutuo|consignado comum)/,
  credito_saque_como_prova_negocio: /(?:deposito|saque|credito em conta).{0,48}(?:comprov|demonstr|evidenc|confirma)/,
  dano_moral_desconto_consignado: /dano(?:s)? mora(?:l|is)|reparacao extrapatrimonial/,
  forca_probatoria_assinatura: /assinatura.{0,50}(?:comprov|autoria|demonstr|impugn|fals)|grafotecn/,
  fraude_inexistencia_contratacao: /contratacao fraudulenta|falsificacao|inexistencia (?:do contrato|de relacao)|fraude bancaria/,
  hipervulnerabilidade_consumidor_idoso: /hipervulnerab|(?:consumidor[a]?|pensionista|pessoa) idos[ao]/,
  integracao_revisao_desvantagem_exagerada: /desvantagem exagerada|revisao d[ae]s? clausulas|reequilibrio contratual/,
  litigancia_predatoria_prova_individualizada: /litigancia (?:predatoria|abusiva)|demandas predatorias/,
  prescricao_termo_inicial_rmc: /prescri(?:cao|cional)|termo inicial.{0,40}desconto/,
  repeticao_indebito_descontos: /repeticao d[oe] indebito|restituicao|devolucao (?:simples|em dobro)/,
  uso_reiterado_confirma_contratacao: /uso reiterado|diversas compras|compras (?:em|repetidas|regulares)/,
  validade_contratacao_analfabeto: /analfabet|assinatura a rogo|assinad[ao] a rogo/,
  validade_contratacao_digital: /contratacao (?:digital|eletronica)|biometria|assinatura (?:digital|eletronica)/,
  vicio_consentimento_cartao_consignado: /vicio (?:de|no) consentimento|erro substancial|falta de consentimento/,
  violacao_dever_informacao_transparencia: /dever (?:de informar|de informacao|informacional)|falha (?:informacional|de informacao)|falta de transparencia/,
  compensacao_do_credito_recebido: /compensa(?:cao|r|d[ao]s?)\b[^.]{0,66}(?:credito|recebid|deposit|transferid|liberad|disponibiliz|emprestad|valor(?:es)? (?:do contrato|do saque|mutuados))|(?:credito|transferencia|deposito)[^.]{0,55}compensacao|encontro de contas|abatimento do valor (?:recebido|creditado)/,
  restituicao_por_periodo_dos_descontos: /(?:simples|dobro).{0,50}(?:anterior|posterior|periodo|marco|ate \d|a partir|apos \d)|dobro modulado|restituicao (?:temporalmente modulada|conforme a data)|simples.{0,42}(?:dobro|dobrada)/,
  recalculo_juros_emprestimo_consignado: /recalculo.{0,60}(?:taxa|juros|prestacoes|saldo|consignado)|(?:juros|taxa).{0,30}(?:mercado|media do banco central|media divulgada)|revisao dos encargos anteriores/,
  aplicacao_teto_juros_consignado: /teto (?:de |dos )?(?:juros|emprestimo|consignado)|limitacao dos juros|taxa no teto|teto de outra modalidade/,
  liberacao_margem_desaverbacao: /desaverba|libera(?:r|cao) (?:d?a )?(?:reserva de )?margem|retir(?:ar|ada) (?:d?a )?averbacao/,
  reducao_indenizacao_dano_moral: /(?:reduziu|reduz\w*|reducao|minoracao).{0,42}(?:indenizacao|dano moral|quantum)|(?:indenizacao|dano moral|quantum).{0,32}(?:reduz|reduca|minorad)/,
  conversao_sem_pedido_expresso: /(?:extra petita.{0,70}conversao|conversao.{0,70}extra petita)|(?:conversao|converter).{0,68}(?:nao constava|sem pedido|fora dos pedidos)|(?:ausencia de|sem) pedido (?:expresso )?de conversao/,
  venda_casada: /venda casada|contratacao condicionada/,
  prova_vinculada_a_operacao: /(?:documento|instrumento|contrato).{0,60}(?:diverso|outra operacao|distint[ao]s? d|operacoes diferentes)|(?:registros?|biometria|documentacao digital).{0,40}sem (?:vinculo|cadeia)|nao vinculou.{0,28}registro|conjunto eletronico individualizado/
};

export const foundationSignals = {
  assinatura_como_prova_autoria: /assinatura.{0,28}(?:autoria|autenticidade|demonstra|confirma)/,
  ausencia_uso_cartao_indicio_vicio: /sem compras|sem uso|ausencia de (?:compras|uso)|nao (?:foi )?utiliz[ao]/,
  autenticidade_nao_equivale_consentimento: /(?:assinatura|autenticacao|biometria).{0,62}(?:nao|insuficiente|por si so)/,
  conduta_posterior_como_prova: /comportamento posterior|conduta posterior|desbloqueio/,
  conservacao_negocio_com_reequilibrio: /preservacao do negocio|conservacao do negocio|reequilibrio/,
  controle_desvantagem_exagerada: /desvantagem exagerada|onerosidade excessiva/,
  credito_em_conta_comprova_liberacao: /(?:credito|deposito|transferencia).{0,42}(?:recebido|comprovado)|comprovante de (?:ted|transferencia)/,
  dano_moral_exige_repercussao_concreta: /mero (?:dissabor|aborrecimento)|repercussao (?:concreta|extrapatrimonial)|prova do abalo/,
  desconto_indevido_em_beneficio: /descontos? indevidos?.{0,32}(?:beneficio|verba alimentar)/,
  desconto_minimo_sem_amortizacao_adequada: /minimo.{0,58}(?:sem amortizacao|nao amortiza|ausencia de amortizacao)/,
  descontos_sucessivos_e_prescricao: /trato sucessivo|prescri.{0,60}ultimo desconto/,
  dever_informacao_qualificado: /dever de informacao (?:reforcado|qualificado)|dever informacional reforcado/,
  formalidades_contratacao_analfabeto: /a rogo|leitura.{0,48}testemunhas/,
  hipervulnerabilidade_consumidor_idoso: /hipervulnerab.{0,40}idos|idos[oa].{0,50}hipervulnerab/,
  informacao_sobre_amortizacao_e_custo: /(?:informacao|informacoes|esclarec).{0,65}(?:rotativo|custo|encargos|amortizacao)/,
  ma_fe_exige_conduta_individualizada: /ma-fe.{0,45}(?:individual|concreta)/,
  onus_instituicao_provar_contratacao: /(?:incumbe|cabe|onus).{0,40}(?:banco|instituicao financeira|fornecedor)/,
  padronizacao_demanda_nao_basta: /(?:padronizacao|peticoes identicas).{0,44}(?:insuficiente|nao basta)/,
  pericia_grafotecnica_define_autenticidade: /grafotecn|laudo pericial.{0,40}assinatura/,
  primazia_realidade_economica_operacao: /finalidade economica|funcao economica|emprestimo disfarcado/,
  rastreabilidade_contratacao_digital: /geolocalizacao|endereco (?:de )?ip|metadados|trilha (?:digital|de auditoria)/,
  restituicao_conforme_boa_fe_objetiva: /engano justificavel|(?:devolucao|restituicao|dobro).{0,65}boa-fe objetiva/,
  saque_unico_indicio_mutuo: /saque unico|apenas (?:um )?saque|so (?:um )?saque/,
  termo_inicial_ciencia_lesao: /ciencia (?:do dano|da lesao|inequivoca do desconto)/,
  uso_reiterado_cartao_indicio_consentimento: /compras (?:repetidas|em diversos|em diferentes|regulares)|uso reiterado|diversas compras/,
  credito_comprovado_para_compensacao: /compensa(?:cao|r).{0,52}(?:credit|deposit|disponibiliz|recebid|comprov)|transferencia.{0,80}afastou a compensacao/,
  saldo_liquido_apos_compensacao: /(?:saldo|excesso|liquidacao).{0,55}compensa|compensa.{0,60}(?:liquidacao|excesso|saldo)|encontro de contas/,
  marco_temporal_dos_descontos: /(?:descontos?|parcelas?).{0,30}(?:posterior|anterior)|simples.{0,32}(?:ate |antes|dobro por periodo)|dobro (?:apos|a partir|modulado)/,
  prova_das_parcelas_no_cumprimento: /(?:comprovar|provar|demonstrar).{0,64}(?:descontos|parcelas).{0,45}cumprimento/,
  juros_da_modalidade_reconhecida: /taxa media|taxas? (?:de mercado|do consignado comum)|juros de mercado/,
  deducao_prestacoes_pagas: /(?:dedu|abati|compensa).{0,28}(?:ja pago|ja foi pago|prestacoes|pagamentos|parcelas pagas)/,
  limite_juros_por_produto: /(?:teto|limitacao).{0,64}(?:modalidade|emprestimo|consignado|juros)/,
  desaverbacao_e_disponibilidade_da_margem: /desaverba|libera(?:r|cao) d?a margem/,
  proporcionalidade_do_valor_indenizatorio: /(?:reduz|reduca|minora|proporcionalidade).{0,45}(?:quantum|indenizacao|dano moral)|dano moral reduzido/,
  congruencia_com_os_pedidos: /extra petita|fora dos pedidos|sem pedido (?:da parte|de conversao)|conversao.{0,30}nao constava/,
  correspondencia_instrumento_operacao: /(?:contrato|instrumentos?|documentos?).{0,55}(?:diverso|outra operacao|distint[ao]s?|operacoes diferentes)/,
  liberdade_escolha_seguro: /(?:recusar|escolha|facultat\w*).{0,60}segur|segur.{0,60}(?:facultat\w*|livre escolha|alternativa)/,
  gravacao_como_prova_esclarecimento: /gravac(?:ao|oes) (?:telefonicas?|de voz|de audio|audiovisua(?:l|is))|audio da contratacao/,
  vinculo_registro_digital_adesao: /(?:biometria|documentacao digital).{0,44}sem (?:vinculo|cadeia)|registros digitais ao negocio|conjunto eletronico individualizado/
};

// Review labels only. No publication or automatic addition to the vocabulary.
const watch = {
  prazo_decadencial: /decadencia|prazo decadencial/,
  repeticao_de_demanda: /litispendencia|coisa julgada/,
  sancoes_processuais: /multa por litigancia|embargos protelatorios/,
  encargos_de_sucumbencia: /honorarios (?:de sucumbencia|advocaticios|recursais)|ajuste de oficio dos honorarios/,
  necessidade_de_pericia: /cerceamento de defesa|indeferimento da prova pericial/,
  negativacao: /inscricao indevida|negativacao/,
  dever_de_exibir_documentos: /ordem de (?:exibicao|apresentar)|exibicao (?:de|dos) (?:comprovantes|contratos|documentos)/,
  prazo_para_cumprimento: /prazo de.{0,24}dias para (?:liberar|cessar|retirar|desaverbar)|multa diaria/
};

export function isRestricted(decision, record) {
  return [decision, decision?.identificacao, decision?.fonte, record].filter(Boolean).some(hasRestrictedAccess)
    || /(?:processo|autos|documento) (?:que (?:tramita|esta) )?(?:(?:em|sob) (?:segredo de justica|sigilo)|sigilos[oa]s?)|acesso restrito por sigilo|segredo de justica\s*[:=]\s*(?:s\b|sim|true|1\b)/.test(normalize(
      [record?.ementa, record?.inteiroTeor, decision?.titulo, decision?.questao_juridica, decision?.resumo_predator, decision?.ratio_decidendi].join(' ')));
}

export function examine(decision, record) {
  if (!decision?.id || decision.status !== 'ativo' || isRestricted(decision, record)) return null;
  const fields = {
    ementa: record?.ementa, titulo: decision.titulo, razao: decision.ratio_decidendi,
    resumo: decision.resumo_predator, dispositivo: decision.resultado?.processual,
    efeitos: decision.resultado?.efeitos_materiais?.join(' '), inteiro_teor: record?.inteiroTeor
  };
  const sources = Object.entries(fields).filter(([, v]) => v).map(([k, v]) => [k, normalize(v)]);
  // Text triggers a check, never a conclusion on the merits or a new editorial status.
  const match = rules => Object.entries(rules).flatMap(([slug,pattern]) => {
    const hit = sources.find(([,text])=>pattern.test(text));
    return hit ? [{slug, field:hit[0]}] : [];
  });
  const theses = match(thesisSignals);
  const creditOffset = theses.some(t => t.slug === 'compensacao_do_credito_recebido')
    || decision.teses?.some(t => t.slug === 'compensacao_do_credito_recebido');
  const grounds = match(foundationSignals).filter(g => g.slug !== 'saldo_liquido_apos_compensacao' || creditOffset);
  const topics = match(watch).map(item => ({
    ...item,
    kind: ['dever_de_exibir_documentos', 'prazo_para_cumprimento'].includes(item.slug)
      ? 'fundamento' : 'tese'
  }));
  return {id:decision.id, theses, grounds, topics};
}

export function catalogReview(data, observed = new Map(), dismissed = {}) {
  const activeSlugs = records => new Set(records.filter(x => x.value.status === 'ativo').map(x => x.value.slug));
  const catalog = activeSlugs(data.theses);
  const reasons = activeSlugs(data.foundations);
  const queue = [], seen = new Set();
  const totals = {
    decisions: 0, theses: catalog.size, foundations: reasons.size,
    review: 0, missingTheses: 0, missingGrounds: 0, newTopics: 0
  };
  const counts = new Map();
  for (const { value: d } of data.decisions) {
    if (seen.has(d.id)) continue;
    const signals = observed.has(d.id) ? observed.get(d.id) : examine(d);
    if (!signals || signals.id !== d.id || d.status !== 'ativo' || isRestricted(d)) continue;
    seen.add(d.id);
    // Vínculos já examinados e recusados por ficha não voltam à fila.
    const refused = new Set(dismissed[d.id] ?? []);
    totals.decisions++;
    const assigned = new Set((d.teses ?? []).map(x => x.slug));
    const current = new Set(d.fundamentos ?? []);
    const proposedTheses = signals.theses.filter(t => catalog.has(t.slug) && !assigned.has(t.slug) && !refused.has(t.slug));
    const proposedGrounds = signals.grounds.filter(f => reasons.has(f.slug) && !current.has(f.slug) && !refused.has(f.slug));
    const candidates = signals.topics.filter(t => !catalog.has(t.slug) && !reasons.has(t.slug) && !refused.has(t.slug));
    const pending = d.revisao?.status === 'automatizada_pendente_revisao_humana' || !assigned.size || !current.size;
    if (!proposedTheses.length && !proposedGrounds.length && !candidates.length && !pending) continue;
    totals.missingTheses += proposedTheses.length;
    totals.missingGrounds += proposedGrounds.length;
    totals.newTopics += candidates.length;
    for (const item of candidates) counts.set(item.slug, (counts.get(item.slug) ?? 0) + 1);
    queue.push({ id: d.id, review: 'pending', verifyCurrent: pending, proposedTheses, proposedGrounds, candidates });
  }
  totals.review = queue.length;
  const recurring = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  return { totals, recurring, queue };
}
