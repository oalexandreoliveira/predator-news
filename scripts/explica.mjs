const groups = ['INSS e cartão consignado','Empréstimos e juros','Pix e segurança']
const tools = {diagnostico:'Conferir o código do extrato',calculadora:'Simular o saldo do cartão',comparador:'Comparar os juros',pix:'Abrir o assistente Pix',provas:'Organizar documentos em PDF'}
const sources = {
 inss:['INSS · Regras do crédito consignado','https://www.gov.br/inss/pt-br/centrais-de-conteudo/legislacao/instrucao-normativa/2022/in138pres-inss-alterada19-5-2026.pdf'],
 extrato:['Meu INSS · Extrato de empréstimos','https://www.gov.br/pt-br/servicos/emitir-extrato-de-emprestimo-consignado'],
 excluir:['Gov.br · Contestar consignado não contratado','https://www.gov.br/pt-br/servicos/solicitar-exclusao-de-emprestimo-consignado'],
 cet:['Banco Central · Custo do crédito','https://bcb.gov.br/content/cidadaniafinanceira/documentos_cidadania/Cuidando_do_seu_dinheiro_Gestao_de_Financas_Pessoais/caderno_cidadania_financeira.pdf#page=37'],
 scr:['Banco Central · Correções no SCR','https://bcb.gov.br/meubc/faqs/p/como-corrigir-informacoes-do-relatorio4'],
 media:['Banco Central · Taxas de juros','https://www.bcb.gov.br/estatisticas/txjuros'],
 med:['Banco Central · Como funciona o MED','https://bcb.gov.br/meubc/faqs/p/o-que-e-e-como-funciona-o-mecanismo-especial-de-devolucao-med'],
 golpe:['Banco Central · Golpes e erros no Pix','https://bcb.gov.br/meubc/faqs/p/vitima-fez-um-pix-e-caiu-em-um-golpe'],
 devolver:['Banco Central · Devolução de Pix','https://bcb.gov.br/meubc/faqs/p/devolucao-de-dinheiro-com-pix'],
 bo:['Ministério da Justiça · Registros de fraude','https://www.gov.br/mj/pt-br/acesso-a-informacao/acoes-e-programas/sofri-um-golpe-e-agora/cai-no-golpe-do-falso-pix']
}
// slug | pergunta | resposta | exemplo | três ações | ferramenta | fontes | tese relacionada
const rows = `
rmc-rcc|Qual é a diferença entre RMC e RCC?|A RMC reserva margem para o cartão de crédito consignado. A RCC está ligada ao cartão consignado de benefício. A reserva sozinha não comprova que saiu dinheiro naquele mês.|Se o extrato mostra uma reserva de R$ 70, procure a linha de desconto antes de incluir esse valor no orçamento. Somar as duas linhas pode duplicar a despesa.|Abra o extrato de pagamento no Meu INSS e escolha o mês.|Anote o código de cada linha junto do valor.|Confira a instituição no extrato de empréstimos e peça a fatura do produto correspondente.|diagnostico|inss extrato|liberacao_margem_desaverbacao
codigos-extrato-inss|O que significam 217, 322, 268 e 383 no extrato do INSS?|No extrato de pagamento, 217 e 268 identificam descontos. Já 322 e 383 informam reservas de margem. Confira também a descrição da linha.|Se aparecem 322 e 217, a primeira linha informa a reserva do cartão de crédito consignado. A segunda registra o desconto. Para o cartão de benefício, o par é 383 e 268.|Use o extrato de pagamento, pois outros relatórios podem ter códigos diferentes.|Some apenas os valores efetivamente descontados.|Se a descrição divergir ou o código for outro, peça esclarecimento ao INSS pelo 135.|diagnostico|inss extrato|restituicao_por_periodo_dos_descontos
divida-cartao-consignado|Por que pago o cartão consignado e a dívida não acaba?|O desconto no benefício pode cobrir só parte da fatura. Compare os saldos de dois meses e confira juros, saques, compras e pagamentos adicionais.|Com saldo de R$ 1.000, encargos de R$ 30 e pagamento de R$ 50, sem outras movimentações, o saldo cai para R$ 980. Só R$ 20 reduziram a dívida.|Peça as faturas completas dos dois meses e o saldo atualizado.|Localize o desconto do benefício entre os pagamentos da fatura e conte-o uma única vez.|Se o saldo não fechar, solicite a memória de cálculo e a forma de financiamento do restante.|calculadora|inss cet|abusividade_rmc_perpetuidade_divida
emprestimo-ou-cartao|Pedi um empréstimo e recebi um cartão. Como conferir?|Compare o que foi oferecido com o contrato e a primeira fatura. Um depósito na conta também pode vir de um saque vinculado ao cartão.|Uma oferta menciona 36 parcelas. Depois do depósito, chega uma fatura com a palavra “saque”. A diferença entre a oferta e a fatura é o ponto a esclarecer.|Guarde a proposta com as condições anunciadas e a data.|Peça o contrato, o registro da autorização e o comprovante de liberação.|Pergunte por escrito qual produto gerou o depósito e como se calcula o valor mensal.|provas|inss extrato|vicio_consentimento_cartao_consignado
consignado-nao-contratado|Apareceu um consignado que não contratei. O que faço?|Conteste a operação pelo canal oficial da instituição e guarde o protocolo. O serviço de exclusão do governo orienta a registrar o pedido no Consumidor.gov.br.|Um desconto aparece em maio, mas o contrato listado é de março. Consulte também o extrato bancário de março para verificar se houve algum crédito.|Identifique contrato, data e instituição no extrato de empréstimos do Meu INSS.|Solicite ao banco a prova de contratação e o destino do crédito. Não transfira dinheiro para chaves recebidas por mensagem.|Registre a reclamação no canal indicado pelo governo e guarde a resposta e os extratos seguintes.|provas|excluir extrato|fraude_inexistencia_contratacao
juros-acima-media|Juros acima da média do Banco Central são abusivos?|A diferença isolada não resolve essa questão. Primeiro confira se a comparação usa o mesmo mês, a mesma modalidade e a mesma unidade de tempo.|Uma taxa de 3% ao mês diante de uma média de 2% ao mês tem diferença de um ponto percentual. Isso não significa que exista um ponto a devolver em cada parcela.|Localize a data do contrato e os juros mensais, separados do CET.|Selecione a modalidade exata. Não use a média do empréstimo do INSS para cartão consignado.|Registre a série consultada e confira também prazo, garantias e condições da proposta.|comparador|media cet|recalculo_juros_emprestimo_consignado
cet-juros|Qual é a diferença entre juros e CET?|Os juros remuneram o crédito. O custo efetivo total reúne também despesas da operação, como tributos, tarifas e seguros cobrados.|Duas propostas liberam R$ 5 mil pelo mesmo prazo. Aquela com juros menores pode ter CET maior se incluir despesas adicionais.|Peça a planilha do CET antes de decidir.|Compare propostas com o mesmo valor líquido liberado, prazo e datas de pagamento.|Para consultar a média mensal, transcreva a taxa de juros mensal, sem usar o CET anual.|comparador|cet media|violacao_dever_informacao_transparencia
financiamento-veiculo|Como comparar duas propostas de financiamento de veículo?|Fixe o preço à vista, a entrada e o prazo antes de comparar parcelas. Confira se há pagamento final maior ou serviços incluídos no financiamento.|Com a mesma entrada, 48 parcelas de R$ 900 somam R$ 43.200. Já 60 de R$ 790 somam R$ 47.400. A segunda parcela cabe melhor no mês, mas o total é maior.|Peça o preço do veículo separado dos serviços e seguros.|Some entrada, parcelas e eventual saldo final, sem repetir valores já financiados.|Confira o CET e consulte a modalidade de aquisição de veículos no mês da contratação.|comparador|cet media|venda_casada
divida-registrato|Encontrei uma dívida desconhecida no Registrato. Como contestar?|Procure a instituição que informou a operação no Relatório de Empréstimos e Financiamentos (SCR). Peça a identificação do contrato e a correção se houver erro.|Um relatório de abril mostra uma dívida quitada em junho. Antes de apontar erro, confira a posição do mês consultado e compare com o comprovante de pagamento.|Salve o relatório com o mês de referência e o nome da instituição.|Peça ao SAC o detalhamento da operação e registre o protocolo.|Se a resposta não esclarecer a divergência, encaminhe o histórico à ouvidoria da instituição.|provas|scr|prova_vinculada_a_operacao
taxa-anual-mensal|Posso dividir os juros anuais por 12?|Para taxas efetivas equivalentes com capitalização mensal, a divisão simples dá um resultado diferente. Prefira a taxa mensal indicada no contrato.|A 2% ao mês, o fator anual é 1,02 elevado a 12. Isso equivale a aproximadamente 26,82% ao ano. Dividir 26,82 por 12 produziria cerca de 2,24% ao mês.|Confira se a taxa é nominal ou efetiva e se está expressa ao mês ou ao ano.|Se só houver taxa anual efetiva, peça a equivalente mensal e a forma de capitalização.|Use a mesma periodicidade da série consultada e não converta o CET em juros.|comparador|cet media|recalculo_juros_emprestimo_consignado
golpe-pix|Fiz um Pix para um golpista. O que faço agora?|Conteste o Pix no aplicativo oficial ou avise o banco imediatamente. Peça o Mecanismo Especial de Devolução (MED) sem esperar pelo boletim de ocorrência.|Se foram dois pagamentos na mesma conversa, confira se a contestação abrange ambos. Cada comprovante identifica uma transação.|Interrompa o contato com o suspeito e use um aparelho seguro.|Informe os dados de cada Pix ao banco e peça os protocolos.|Guarde comprovantes e conversas originais e registre a ocorrência na Polícia Civil.|pix|golpe bo|
prazo-med|Quanto tempo tenho para pedir o MED do Pix?|Em caso de fraude, o Banco Central orienta solicitar o MED ao seu banco em até 80 dias da transação. Quanto antes você comunicar, melhor.|Quem descobriu o golpe hoje, mas transferiu o dinheiro há 30 dias, deve considerar a data do Pix. Os 80 dias são para solicitar a devolução, não uma previsão de pagamento.|Confira a data de cada comprovante.|Solicite a contestação imediatamente e confirme se o banco abriu o procedimento.|Se já passaram 80 dias, comunique a fraude mesmo assim e confira se houve pedido anterior. A recuperação pode ser parcial ou não ocorrer.|pix|med golpe|
pix-chave-errada|Enviei um Pix para a chave errada. Posso cancelar?|Se a transferência já foi concluída, o erro de destinatário por si só não permite acionar o MED. Avise o banco e peça orientação para buscar a devolução.|Escolher um contato homônimo por engano é diferente de ser induzido a pagar por alguém que se passou por um familiar. No segundo caso, relate a fraude imediatamente.|Confirme no extrato se o Pix foi concluído ou se ainda é um agendamento.|Registre o pedido de ajuda no banco com o comprovante.|Se houver contato seguro com o destinatário, peça a devolução pela própria transação. Nunca pague uma taxa para liberar o valor.|pix|golpe devolver|
recebi-pix-por-engano|Recebi um Pix por engano. Como devolver com segurança?|Abra o próprio aplicativo bancário e confirme o crédito. Se a entrada indevida for real, use a função de devolução da transação original.|Alguém mostra um comprovante de R$ 300 e pede que você envie o valor para outra conta. Uma captura de tela não prova que houve crédito na sua conta.|Confira valor, horário e remetente no extrato.|Se não localizar o crédito, não transfira nada. Em caso de dúvida, fale com o banco.|Se confirmar o erro, localize o Pix recebido, selecione Devolver e guarde o comprovante.|pix|devolver golpe|
provas-fraude-bancaria|Quais provas guardar depois de uma fraude bancária?|Avise o banco primeiro. Depois, organize o contato inicial, a movimentação financeira e as providências tomadas em uma única linha do tempo.|Uma ligação às 10h, um Pix às 10h12 e um protocolo às 10h19 são três fatos distintos. Vincule cada um ao registro que permite conferir aquele horário.|Preserve os arquivos originais, as mensagens completas e os registros de chamadas.|Guarde extratos, alertas e comprovantes com os identificadores das transações.|Registre os protocolos, o boletim de ocorrência e as respostas. No resumo, use referências aos arquivos sem expor credenciais.|provas|bo golpe|prova_vinculada_a_operacao
`.trim().split('\n').map(line=>line.split('|'))
import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'

export async function buildExplica({DIST,BASE,SITE_URL,toolAlert,thesisLabels,escapeHtml:esc}) {
 const author='Alexandre Oliveira'
 const office='https://alexandreoliveiraadv.com.br/'
 const path=BASE+'/explica/'
 const urls=[]
 const link=i=>'<a href="'+path+rows[i][0]+'/">'+rows[i][1]+'</a>'
 async function page(slug,title,desc,body){
  const suffix=slug?slug+'/':''
  const url=SITE_URL+'/explica/'+suffix
  urls.push(url)
  const schema={'@context':'https://schema.org','@type':slug?'Article':'CollectionPage',name:title,description:desc,url,inLanguage:'pt-BR',...(slug?{headline:title,author:{'@type':'Person',name:author,url:office},datePublished:'2026-12-26',image:SITE_URL+'/assets/editorial/capa.webp'}:{})}
  const html=`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Litigante</title><meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}"><link rel="icon" href="${BASE}/favicon.svg">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="${slug?'article':'website'}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE_URL}/assets/editorial/capa.webp">
<script type="application/ld+json">${JSON.stringify(schema)}</script>
<style>
@font-face{font-family:News;src:url('${BASE}/assets/editorial/newsreader.woff2') format('woff2');font-display:swap}
*{box-sizing:border-box}body{background:#faf8f2;margin:auto;width:min(1080px,92%);color:#201e19;font:18px/1.56 system-ui,sans-serif}
a{color:#982d18;text-underline-offset:4px}a:hover{color:#612212}header,nav,footer{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
header{justify-content:space-between;border-bottom:4px double;padding:16px 0}header>a,h1,h2{font:650 38px/1.08 News,Georgia,serif;letter-spacing:-.035em;color:inherit;text-decoration:none}
main{margin:44px auto}article{max-width:760px;margin:auto}h1{font-size:clamp(40px,5.4vw,70px);margin:14px 0}h2{font-size:32px;margin:34px 0 14px}
small{font-size:13px;letter-spacing:.09em;color:#982d18;text-transform:uppercase;font-weight:700}
.lead{font-size:clamp(19px,2vw,23px);max-width:780px}aside{padding:20px;background:#eeeae0;border-left:4px solid #a82e16}aside b{display:block;margin-bottom:6px}
li{padding:6px 0}li::marker{color:#982d18;font-weight:700}.go{background:#a52d17;color:white;padding:12px 18px;text-decoration:none;display:inline-block}.go:hover{background:#70210f;color:white}
.list{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}.list section{border-top:3px solid #a52d17}.list a{display:block;padding:16px 0;border-top:1px solid #cecac0;text-decoration:none;color:inherit}.list a:hover{text-decoration:underline}
footer,nav,.by{font-size:16px}footer{border-top:1px solid #cecac0;padding:22px 0}
@media(max-width:820px){.list{grid-template-columns:1fr}main{margin:26px auto}nav{gap:12px}header{gap:8px}}
</style></head><body><header><a href="${BASE}/">Litigante</a><nav><a href="${path}">Explica</a><a href="${BASE}/ferramentas/">Ferramentas</a><a href="${BASE}/jurisprudencia/">Jurisprudência</a></nav></header>
<main>${body}</main><footer>Alexandre Oliveira · Advogado · OAB/MA 32.892
<a referrerpolicy="no-referrer" href="${office}?utm_source=litigante&amp;utm_medium=referral&amp;utm_campaign=explica">Site do escritório</a>
<span>Conteúdo informativo. A análise de um caso depende dos documentos e das circunstâncias.</span></footer></body></html>`
  const dir=join(DIST,'explica',slug)
  await mkdir(dir,{recursive:true})
  await writeFile(join(dir,'index.html'),html)
 }
 await page('','Litigante Explica','Guias sobre descontos do INSS, cartão consignado, juros, fraude bancária e Pix, com exemplos, documentos e fontes oficiais.',`<small>Guias do consumidor</small><h1>Litigante Explica</h1><p class="lead">Escolha a pergunta que mais se aproxima do seu caso. Cada guia traz um exemplo e três passos para conferir o que aconteceu.</p>
 <aside>Suspeita de golpe no Pix? Avise seu banco imediatamente pelo canal oficial. <a href="${BASE}/pix/">Abrir o assistente Pix ↗</a></aside>
 <div class="list">${groups.map((g,i)=>'<section><h2>'+g+'</h2>'+rows.slice(i*5,i*5+5).map((_,j)=>link(i*5+j)).join('')+'</section>').join('')}</div>`)
 for(const [i,row] of rows.entries()){
  const [slug,q,answer,example,a,b,c,tool,refs,thesis]=row
  const group=Math.floor(i/5)
  const related=thesis && thesisLabels.has(thesis)?'<a href="'+BASE+'/teses/'+thesis+'/">'+esc(thesisLabels.get(thesis))+'</a>':'<a href="'+BASE+'/jurisprudencia/">Índice geral de jurisprudência bancária</a>'
  await page(slug,q,answer,`<article><small>Litigante Explica · ${groups[group]}</small><h1>${q}</h1><p class="lead">${answer}</p>
  <p class="by">Por ${author} · OAB/MA 32.892 · 26 de dezembro de 2026</p>
  <aside><b>Exemplo fictício</b>${example}</aside>
  <h2>O que fazer agora</h2><ol><li>${a}</li><li>${b}</li><li>${c}</li></ol>
  <a class="go" href="${BASE}/${tool}/">${tools[tool]} ↗</a>
  ${i<4?toolAlert:''}
  <h2>Fontes oficiais</h2><ul>${refs.split(' ').map(key=>'<li><a href="'+sources[key][1]+'">'+sources[key][0]+'</a></li>').join('')}</ul>
  <h2>No acervo do Litigante</h2>${related}
  <h2>Outras dúvidas</h2><ul>${[1,2].map(j=>'<li>'+link(group*5+(i+j)%5)+'</li>').join('')}</ul>
  <a href="${path}">Ver todos os guias</a></article>`)
 }
 await writeFile(join(DIST,'explica','sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>')
}
