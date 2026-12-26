import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
// BCB, RDR. Índice, respondidas, procedentes, procedentes extrapoladas, analisadas, clientes.
const banks = [
{"bc":"99PAY IP","name":"99Pay","slug":"99pay","terms":"99pay|99 pay","other":false,"site":null,"v":[[9.51,1477,100,260,568,27324850],[6.01,1448,68,170,580,28239602],[5.98,1391,74,176,582,29407596]]},
{"bc":"AGIBANK","name":"Agibank","slug":"agibank","terms":"agibank","other":true,"site":"https://agibank.com.br/","v":[[218.64,3566,369,1646,805,7527488],[152.03,3979,235,1233,751,8108491],[108.74,3892,173,943,723,8668294]]},
{"bc":"BANCO C6","name":"C6 Bank","slug":"c6-bank","terms":"banco c6|c6 bank","other":false,"site":null,"v":[[55.3,7347,371,1898,1356,34326775],[59.77,8091,411,2103,1521,35193110],[52.31,8435,363,1893,1501,36191709]]},
{"bc":"BB","name":"Banco do Brasil","slug":"banco-do-brasil","terms":"banco do brasil","other":false,"site":"https://www.bb.com.br/site/pra-voce/atendimento/ouvidoria/","v":[[19.36,23611,64,1608,940,82994859],[32.68,25764,108,2748,1001,84086146],[29.94,24759,100,2547,972,85075920]]},
{"bc":"BMG","name":"BMG","slug":"bmg","terms":"bmg","other":true,"site":"https://www.bancobmg.com.br/ouvidoria/","v":[[77,4188,174,718,1062,9330712],[101.33,4883,189,936,1083,9238227],[82.84,4808,144,758,928,9153764]]},
{"bc":"BRADESCO","name":"Bradesco","slug":"bradesco","terms":"bradesco","other":false,"site":"https://www.institucional.bradesco.com.br/NETFaleConosco/site/conteudo/ouvidoria/default.aspx","v":[[48.92,35387,348,5398,2508,110328071],[84.9,46204,495,9375,2495,110412514],[57.23,38377,396,6333,2368,110653421]]},
{"bc":"BTG PACTUAL/BANCO PAN","name":"BTG Pactual / Banco PAN","slug":"btg-pactual-banco-pan","terms":"btg pactual|banco pan","other":false,"site":null,"v":[[42.81,7867,239,1173,1496,27389127],[41.98,8772,234,1168,1634,27807332],[40.6,8775,245,1127,1640,27766130]]},
{"bc":"CAIXA ECONÔMICA FEDERAL","name":"Caixa Econômica Federal","slug":"caixa-economica-federal","terms":"caixa economica federal","other":false,"site":null,"v":[[23.12,21753,165,3659,981,158194617],[23.32,23153,153,3737,948,160219441],[17.15,24095,99,2761,864,160906922]]},
{"bc":"CLOUDWALK IP","name":"CloudWalk","slug":"cloudwalk","terms":"cloudwalk|infinitepay","other":false,"site":"https://ajuda.infinitepay.io/pt-BR/articles/3406982-quais-sao-os-canais-oficiais-de-contato-da-infinitepay","v":[[6.67,1683,40,121,558,18158220],[7.19,1883,46,147,563,20492659],[10.12,2152,77,229,690,22611827]]},
{"bc":"INTER","name":"Inter","slug":"inter","terms":"banco inter","other":false,"site":"https://www.inter.co/ouvidoria/","v":[[34.86,8097,167,1506,890,43178240],[26.15,7568,137,1163,893,44458414],[18.45,7701,95,848,855,45938075]]},
{"bc":"ITAU","name":"Itaú","slug":"itau","terms":"itau","other":false,"site":"https://www.itau.com.br/atendimento-itau/para-voce/ouvidoria","v":[[34.12,27703,361,3442,3223,100863694],[46.87,28687,426,4596,2811,98052200],[43.2,29086,307,4252,2341,98429795]]},
{"bc":"MERCADO PAGO IP","name":"Mercado Pago","slug":"mercado-pago","terms":"mercado pago","other":false,"site":null,"v":[[30.26,11177,379,2157,1660,71283946],[40.81,11626,344,3048,1452,74660608],[30.57,12215,247,2370,1510,77507600]]},
{"bc":"NEON PAGAMENTOS IP","name":"Neon","slug":"neon","terms":"neon pagamentos|banco neon","other":false,"site":"https://neon.com.br/","v":[[30.55,2843,311,817,1043,26732860],[22.05,2598,196,603,839,27344809],[18.02,2748,182,502,964,27846180]]},
{"bc":"NU PAGAMENTOS","name":"Nubank","slug":"nubank","terms":"nubank|nu pagamentos","other":false,"site":"https://nubank.com.br/contatos","v":[[10.65,31143,78,1223,1748,114737784],[9.2,26330,83,1080,1743,117259020],[10.68,29782,85,1278,1779,119583925]]},
{"bc":"PAGSEGURO","name":"PagSeguro","slug":"pagseguro","terms":"pagseguro|pagbank","other":false,"site":"https://faq.pagbank.com.br/duvida/como-falar-no-telefone-do-pagbank/459","v":[[27.83,4920,179,944,900,33925503],[28.91,4944,207,985,934,34066462],[28.52,4779,213,959,959,33634784]]},
{"bc":"PICPAY","name":"PicPay","slug":"picpay","terms":"picpay","other":false,"site":"https://picpay.com/","v":[[37.22,9459,514,2563,1567,68839517],[35.66,10353,419,2518,1484,70585296],[35.51,11164,442,2564,1601,72189706]]},
{"bc":"SANTANDER","name":"Santander","slug":"santander","terms":"santander","other":false,"site":"https://www.santander.com.br/ajuda/telefones","v":[[34.49,24301,187,2471,1605,71632364],[34.19,24592,177,2472,1537,72310206],[29.75,24189,145,2169,1343,72919598]]}
]
const num=n=>n.toLocaleString('pt-BR')
const fmt=n=>n.toFixed(2).replace('.',',')
const clean=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const source=q=>'https://www3.bcb.gov.br/rdrweb/rest/ext/ranking/arquivo?ano=2026&amp;periodicidade=TRIMESTRAL&amp;periodo='+q+'&amp;tipo=Bancos+e+financeiras'
const css=`
@font-face{font-family:News;src:url('../assets/editorial/newsreader.woff2') format('woff2');font-display:swap}
*{box-sizing:border-box}body{margin:auto;width:min(1060px,92%);color:#201e19;background:#faf8f2;font:17px/1.55 system-ui,sans-serif}
header,nav,.row,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
header{border-bottom:4px double;padding:16px 0}a{color:#992911;text-underline-offset:4px}
h1,h2,strong{font:650 36px/1.08 News,Georgia,serif;letter-spacing:-.035em;color:inherit;text-decoration:none}
main{margin:36px auto}h1{font-size:clamp(42px,6vw,74px);margin:12px 0}h2{font-size:30px;margin:32px 0 14px}strong{font-size:27px}
small{color:#a52d17;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:13px}
p{max-width:800px}input,select{font:inherit;background:white;color:inherit;padding:11px;border:1px solid #a7a295;border-radius:4px;max-width:100%;min-width:0}
input{flex:1 1 260px}.box{padding:20px;background:#eeebe2;margin:22px 0}.box>p:first-child{margin-top:0}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:18px 34px}.bank{color:inherit;display:grid;grid-template-columns:1fr auto;column-gap:12px;align-items:center;text-decoration:none;border-top:1px solid #cecac0;padding:12px 0;font-size:19px;font-weight:600}
.bank:hover{color:#992911}.track{grid-column:1/-1;background:#e5e0d6;height:7px;margin-top:10px}.track i{display:block;background:#ad391e;height:100%}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:10px;border-bottom:1px solid #cecac0}th:first-child,td:first-child{text-align:left}
.scroll{overflow:auto}li{margin:10px 0}footer{font-size:15px;border-top:1px solid #cecac0;padding:18px 0}
[hidden]{display:none!important}@media(max-width:760px){.grid{grid-template-columns:1fr;gap:4px}nav{font-size:15px}.box{padding:14px}th,td{font-size:14px;padding:7px}main{margin:22px auto}}
`
export async function buildRadar({DIST,BASE,SITE_URL,decisions,editions,extractNews,brand,brandStyle,escapeHtml:esc}){
const root=BASE+'/radar/'
const urls=[]
async function page(slug,title,desc,body){
 const url=SITE_URL+'/radar/'+(slug?slug+'/':'')
 urls.push(url)
 const dir=join(DIST,'radar',slug)
 await mkdir(dir,{recursive:true})
 const schema={'@context':'https://schema.org','@type':slug?'WebPage':'CollectionPage',name:title,url,description:desc,inLanguage:'pt-BR'}
 await writeFile(join(dir,'index.html'),`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Litigante Radar</title>
<meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="icon" href="${BASE}/favicon.svg">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE_URL}/assets/editorial/capa.webp">
<script type="application/ld+json">${JSON.stringify(schema)}</script><style>${css.replace('../assets/',BASE+'/assets/')}</style>${brandStyle}</head>
<body><header>${brand}<nav><a href="${root}">Radar</a><a href="${BASE}/explica/">Explica</a><a href="${BASE}/ferramentas/">Ferramentas</a></nav></header>
<main><small>Litigante Radar · 3º trimestre de 2026</small><h1>${esc(title)}</h1><p>${esc(desc)}</p>${body}
<section class="box" id="metodo"><b>Como interpretar o índice</b>
<p>O Banco Central estima quantas reclamações seriam procedentes no conjunto das respondidas a partir dos casos analisados. O índice expressa essa estimativa por milhão de clientes. Usamos o valor publicado pelo BC, que pode diferir de um cálculo feito com os totais arredondados.</p>
<p>Os números são do conglomerado inteiro. Um índice maior não comprova irregularidade em um contrato, nem representa o percentual de clientes insatisfeitos. A base de clientes pode mudar entre trimestres.</p>
<a href="https://www.bcb.gov.br/meubc/faqs/s/ranking-de-reclamacoes">Metodologia do BC</a> · <a href="https://dadosabertos.bcb.gov.br/dataset/ranking-de-instituicoes-por-indice-de-reclamacoes">Dados abertos</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/">ODbL</a>
<p>Arquivos do BC em CSV · 2026 · ${[1,2,3].map(q=>'<a href="'+source(q)+'">'+q+'º trimestre</a>').join(' · ')}</p>
Dados consultados em 26/12/2026. Atualização manual.</section></main>
<footer>Alexandre Oliveira · Advogado · OAB/MA 32.892<span>Conteúdo informativo</span></footer></body></html>`)
}
const scale=Math.max(...banks.map(b=>b.v[2][0]))
function group(other){
 return '<section data-group="'+(other?'outros':'top')+'"><h2>'+(other?'Outros grupos selecionados':'Categoria Top 15 do BC')+'</h2><div class="grid">'+banks.filter(b=>b.other===other).map(b=>`<a class="bank" data-search="${clean(b.name+' '+b.bc+' '+b.terms)}" data-other="${b.other}" data-rate="${b.v[2][0]}" href="${root}${b.slug}/"><span>${b.name} ↗</span><strong>${fmt(b.v[2][0])}</strong><span aria-hidden="true" class="track"><i style="width:${100*b.v[2][0]/scale}%"></i></span></a>`).join('')+'</div></section>'
}
await page('','Reclamações por instituição','Consulte 17 conglomerados financeiros. Abra uma ficha para ver a evolução do índice, os canais de atendimento e o acervo do Litigante.',`
<div class="box"><div class="row"><input type="search" id="query" aria-label="Buscar instituição" placeholder="Busque por nome, como BMG"><select id="order" aria-label="Ordenar instituições"><option value="az">Ordem alfabética</option><option value="desc">Maior índice primeiro</option><option value="asc">Menor índice primeiro</option></select></div><p id="count" aria-live="polite"></p>
Índice por milhão de clientes · julho a setembro de 2026 · <a href="#metodo">Entenda o cálculo</a></div>
<p>As barras usam a mesma escala, de zero a ${fmt(scale)}. A categoria Top 15 é definida pelo BC. BMG e Agibank entraram pelo interesse dos leitores em consignado e aparecem à parte na ordem alfabética. Na ordem por índice, a lista é única.</p>
${group(false)}${group(true)}
<script>
function matches(text,query){
 const words=query.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase().split(/[^a-z0-9]+/).filter(w=>w&&w!=='banco')
 return words.every(w=>text.includes(w))
}
function update(){
 const query=document.querySelector('#query').value
 const mode=document.querySelector('#order').value
 const [top,others]=document.querySelectorAll('[data-group]')
 const items=[...document.querySelectorAll('.bank')].sort((a,b)=>mode==='az'?a.textContent.localeCompare(b.textContent,'pt-BR'):(a.dataset.rate-b.dataset.rate)*(mode==='asc'?1:-1))
 let total=0
 for(const a of items){
  // Na ordem por índice, todos ficam em uma lista só.
  const section=mode==='az'&&a.dataset.other==='true'?others:top
  a.hidden=!matches(a.dataset.search,query)
  section.querySelector('.grid').append(a)
  if(!a.hidden)total++
 }
 top.querySelector('h2').textContent=mode==='az'?'Categoria Top 15 do BC':'Todas as instituições do Radar'
 for(const section of [top,others])section.hidden=![...section.querySelectorAll('.bank')].some(a=>!a.hidden)
 document.querySelector('#count').textContent=total?'Grupos encontrados: '+total:'Nenhum resultado. O Radar reúne ${banks.length} grupos e não cobre todos os bancos. Tente outro nome ou uma sigla.'
}
document.querySelector('#query').oninput=update
document.querySelector('#order').onchange=update
update()
</script>`)

const news=editions.flatMap(e=>extractNews(e.body).map(n=>({...n,slug:e.slug})))
for(const b of banks){
 const [index,answered,valid,estimated,examined,clients]=b.v[2]
 const diff=Math.round((index-b.v[1][0])*100)/100
 const match=s=>b.terms.split('|').some(t=>(' '+clean(s).replace(/[^a-z0-9]+/g,' ')+' ').includes(' '+t+' '))
 const hits=news.filter(n=>match(n.title+' '+n.summary)).slice(0,3)
 const rulings=decisions.filter(d=>match([d.titulo,d.resumo_predator,d.ratio_decidendi,...(d.contexto?.fatos_relevantes||[])].join(' '))).slice(0,3)
 const series=b.v.map(([rate],i)=>`<div class="row"><span>${i+1}º trimestre</span><b>${fmt(rate)}</b></div><div class="track" style="margin-bottom:18px"><i style="width:${100*rate/Math.max(...b.v.map(v=>v[0]))}%"></i></div>`).join('')
 await page(b.slug,b.name+' · Reclamações e atendimento',`O índice do grupo foi de ${fmt(index)} por milhão de clientes entre julho e setembro de 2026. ${diff===0?'Ficou estável':(diff>0?'Subiu ':'Caiu ')+fmt(Math.abs(diff))+' pontos'} em relação ao trimestre anterior.`,`
 <p>Cadastro do BC · ${b.bc} (conglomerado) · ${b.other?'Demais instituições':'Top 15'}</p>
 <div class="grid"><section><h2>Evolução em 2026</h2>${series}<a href="#metodo">Como ler o índice</a></section>
 <section><h2>Dados do 3º trimestre</h2><table><tbody>${['Respondidas','Analisadas pelo BC','Procedentes na análise','Procedentes estimadas','Clientes do grupo'].map((label,i)=>'<tr><th scope="row">'+label+'</th><td>'+num([answered,examined,valid,estimated,clients][i])+'</td></tr>').join('')}</tbody></table></section></div>
 <section class="box"><b>Como registrar uma reclamação</b>
 <ol><li>Confira o nome e o CNPJ da instituição no contrato ou no extrato. Um grupo pode reunir várias empresas.</li>
 <li>Use o aplicativo ou o SAC oficial e anote o protocolo. ${b.site?'<a href="'+b.site+'">'+(b.slug==='cloudwalk'?'Atendimento InfinitePay':'Canal institucional de '+b.name)+' ↗</a>':''}</li>
 <li>Se precisar, procure a empresa pelo nome no <a href="https://www.bcb.gov.br/meubc/lista_ouvidorias">diretório de ouvidorias do Banco Central</a>.</li></ol>
 <p>Também é possível <a href="https://www.bcb.gov.br/acessoinformacao/registrar_reclamacao">reclamar ao BC</a> sem passar antes pela ouvidoria. O BC não decide o caso individual.</p>
 <a href="${BASE}/provas/">Organizar comprovantes e protocolos</a> · <a href="${BASE}/pix/">Suspeita de golpe no Pix? Avise o banco agora</a></section>
 <h2>No acervo do Litigante</h2><p>As referências abaixo são independentes do ranking. Uma menção ao grupo não indica responsabilidade nem vínculo com as reclamações do trimestre.</p>
 <div class="grid"><section><b>Notícias</b>${hits.length?'<ul>'+hits.map(n=>'<li><a href="'+BASE+'/edicoes/'+esc(n.slug)+'/">'+esc(n.title)+'</a></li>').join('')+'</ul>':'<p>Sem menções identificadas nos títulos e resumos.</p>'}<a href="${BASE}/#edicoes">Todas as edições</a></section>
 <section><b>Jurisprudência</b>${rulings.length?'<ul>'+rulings.map(d=>'<li><a href="'+BASE+'/jurisprudencia/'+esc(d.id)+'/">'+esc(d.titulo)+'</a></li>').join('')+'</ul>':'<p>Sem menções identificadas nos textos pesquisados.</p>'}<a href="${BASE}/jurisprudencia/">Consultar o acervo geral</a></section></div>
 <section class="box"><b>Jurisprudência por assunto</b>
 <p>Estes temas reúnem decisões do acervo geral. A seleção não indica que o grupo participou dos processos.</p>
 <ul><li><a href="${BASE}/teses/fraude_inexistencia_contratacao/">Fraude e contratação não reconhecida</a></li>
 <li><a href="${BASE}/teses/validade_contratacao_digital/">Validade de contratos digitais</a></li>
 <li><a href="${BASE}/teses/prova_vinculada_a_operacao/">Provas específicas de cada operação</a></li>
 <li><a href="${BASE}/teses/vicio_consentimento_cartao_consignado/">Consentimento no cartão consignado</a></li></ul></section>
 <p><a href="${root}">← Voltar às instituições</a></p>`)
}
await writeFile(join(DIST,'radar','sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>')
}
