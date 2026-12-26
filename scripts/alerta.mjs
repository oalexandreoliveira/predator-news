import {mkdir,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
const alerts=[
["falsa-central","Falsa central bancária","O banco ligou pedindo um Pix de segurança?","Desligue. Procure o banco pelo aplicativo oficial ou pelo número do cartão.","A pessoa cita uma compra suspeita e pede que você transfira o saldo para uma conta “segura” ou compartilhe a tela. Mesmo que saiba seu nome, interrompa a ligação.","Se compartilhou a tela ou instalou um aplicativo, interrompa a conexão do aparelho. Em outro dispositivo seguro, peça o bloqueio dos acessos e conteste as transações.","Número que ligou, horário, nome do aplicativo e alertas de movimentação.","Polícia Civil de Santa Catarina","ligação senha acesso remoto celular","https://pc.sc.gov.br/?p=33183"],
["falso-familiar","Falso familiar","Um parente mudou de número e precisa de dinheiro?","Ligue para o contato antigo antes de transferir. A foto do perfil pode ser copiada.","A mensagem chega com uma foto conhecida, pede para salvar um número novo e traz uma conta urgente em nome de outra pessoa.","Avise seu banco imediatamente se pagou. Fale com o familiar por outro canal e alerte os demais contatos sem expor dados bancários.","Conversa completa, número novo, chave informada e comprovante.","Governo Digital e CERT.br","whatsapp filho mãe amigo número novo","https://www.gov.br/governodigital/pt-br/privacidade-e-seguranca/centro-de-excelencia-em-privacidade-e-seguranca/cert.br/fascilucos/fasciculo-golpes-evite-fraudes-digital-govbr.pdf/%40%40download/file#page=12"],
["falso-advogado","Falso advogado","Pediram um Pix para liberar dinheiro de um processo?","Confirme com seu advogado pelo contato que você já usava antes da mensagem.","A mensagem pode trazer seu nome, um número de processo e uma foto do advogado. Esses dados não confirmam quem está escrevendo.","Se pagou, avise o banco imediatamente. Informe o escritório verdadeiro e registre a ocorrência.","Número usado, mensagens, documento recebido, dados do favorecido e comprovante.","Conselho Federal da OAB","alvará indenização taxa custas justiça whatsapp","https://www.oab.org.br/noticia/63063/oab-lanca-campanha-nacional-e-plataforma-de-verificacao-contra-golpe-do-falso-advogado?argumentoPesquisa=golpe"],
["falsa-prova-de-vida","Falsa prova de vida","Ameaçaram bloquear sua aposentadoria hoje?","Não envie selfie ou documento por mensagem. Confira a situação pelo Meu INSS ou pelo 135.","Alguém diz que seu benefício será suspenso se você não mostrar o rosto em uma chamada ou enviar uma foto do documento imediatamente.","Se entregou dados, confira acessos e empréstimos no Meu INSS. Se informou senha, troque-a pelo canal oficial em aparelho seguro. Conteste operações desconhecidas no banco.","Telefone do contato, horário, mensagens e extratos com eventuais lançamentos novos.","INSS","biometria benefício pensão aposentado selfie","https://www.gov.br/inss/pt-br/assuntos/noticias/inss-alerta-aposentados-sao-vitimas-de-golpe-envolvendo-falsa-prova-de-vida"],
["falso-emprestimo","Falso empréstimo","Querem um depósito antes de liberar o crédito?","Não pague a taxa antecipada. Confira a proposta diretamente com a instituição.","O suposto agente diz que o crédito foi aprovado, mas exige um Pix de cadastro, imposto ou seguro antes de depositar o empréstimo.","Não faça um segundo pagamento para “desbloquear” o primeiro. Comunique o banco que enviou o dinheiro e avise a instituição cujo nome foi usado.","Proposta, anúncio, mensagens com a exigência de pagamento e recibos de cada transferência.","Banco Central","consignado depósito taxa crédito seguro","https://www.bcb.gov.br/detalhenoticia/15352/nota"],
["falsa-devolucao-pix","Falsa devolução de Pix","Alguém pediu que você devolva um Pix para outra chave?","Confira o extrato. Se recebeu por engano, use Devolver na transação original.","A pessoa envia uma imagem de comprovante e insiste em receber em outra conta. A imagem pode ser falsa, e até um crédito real exige conferir a origem.","Se já enviou um novo Pix e suspeita de fraude, conteste essa saída no banco. Identifique separadamente o crédito recebido e o pagamento enviado.","Extrato, comprovantes das duas operações, se houver, e mensagens com a chave solicitada.","Banco Central","comprovante falso transferência engano estorno","https://bcb.gov.br/meubc/faqs/p/vitima-fez-um-pix-e-caiu-em-um-golpe"],
["boleto-falso","Boleto falso","O nome de quem vai receber o boleto mudou?","Pause o pagamento e confirme o beneficiário pelo canal oficial do credor.","Um boleto chega por e-mail ou mensagem com aparência familiar. Na confirmação do banco, o beneficiário é diferente do esperado. A divergência merece conferência.","Se pagou por boleto, comunique o banco imediatamente e pergunte se ainda é possível impedir o repasse. Avise o credor. Se o comprovante indicar Pix, conteste o Pix.","Arquivo original, mensagem de envio, linha digitável e comprovante com o beneficiário.","Banco Central","fatura código de barras segunda via qr code","https://www.bcb.gov.br/meubc/faqs/p/vitima-pagou-um-boleto-e-caiu-em-um-golpe"],
["falso-motoboy","Falso motoboy","Mandaram alguém buscar seu cartão em casa?","Não entregue o cartão, mesmo cortado. Desligue e procure o banco por um canal oficial.","Após uma ligação sobre clonagem, o suposto atendente pede a senha e anuncia que um funcionário vai recolher o cartão para análise.","Se entregou o cartão, bloqueie-o imediatamente pelo aplicativo ou pelo telefone oficial do banco. Confira compras e saques e conteste os que não reconhece.","Registro da chamada, horário da coleta, alertas do aplicativo e fatura.","Banco Central","cartão clonado clonaram clonagem entrega entregador motoqueiro moto buscar recolher senha coleta","https://bcb.gov.br/meubc/faqs/p/vitima-caiu-no-golpe-do-falso-entregador-motoboy"]
]
const css=`@font-face{font-family:News;src:url('BASE/assets/editorial/newsreader.woff2') format('woff2');font-display:swap}
*{box-sizing:border-box}body{margin:auto;width:min(1080px,92%);color:#201e19;background:#faf8f2;font:18px/1.55 system-ui,sans-serif}
header,nav,footer{display:flex;gap:16px;align-items:center;flex-wrap:wrap;justify-content:space-between}
header{padding:16px 0;border-bottom:4px double}a{color:#972d19;text-underline-offset:4px}
h1,h2{font:650 38px/1.08 News,Georgia,serif;color:inherit;letter-spacing:-.03em;text-decoration:none}
h1{font-size:clamp(42px,5.5vw,70px);margin:12px 0 20px}h2{font-size:31px;margin:26px 0 12px}
main{margin:34px 0}small{font:bold 14px system-ui;letter-spacing:.08em;text-transform:uppercase;color:#a02c16}
p{max-width:810px}.tip{font-size:22px;color:#922511;font-weight:600}
aside{background:#eee9dd;border-left:4px solid #a02c16;padding:18px;margin:20px 0}
.grid,.layout{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:20px 0}.layout{grid-template-columns:1.45fr 1fr;gap:5%;align-items:start}
.item,.share{background:#fffef9;border:1px solid #cecac0;border-top:3px solid #a32b17;padding:22px;min-width:0}
.item{color:inherit;text-decoration:none}.item:hover{background:#efeade}.item h2,.share h2{margin:10px 0}.item b{color:#992912}
input,select,textarea,button,.wa{font:inherit;width:100%;padding:12px;margin:6px 0;border:1px solid #aba595;background:white;border-radius:4px;color:inherit}
textarea{font-size:16px;resize:vertical}button,.wa{display:block;text-align:center;cursor:pointer;color:#962912;border-color:#962912;text-decoration:none}
.wa{background:#1f513f;color:white;border-color:#1f513f}button:hover{background:#faece4}canvas{display:block;width:100%;max-width:310px;margin:16px auto}
footer{border-top:1px solid #cecac0;padding:20px 0;font-size:15px}.fine{font-size:15px}
[hidden]{display:none!important}@media(max-width:800px){.grid,.layout{grid-template-columns:1fr;gap:16px}nav{font-size:15px}main{margin:24px auto}.share{padding:16px}}
@media print{.share,nav{display:none}.layout{display:block}}`
function sharing(){
 const $=id=>document.getElementById(id)
 const message=$('caption').value
 $('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(message);$('feedback').textContent='Legenda copiada.'}
  catch{$('caption').focus();$('caption').select();$('feedback').textContent='Selecione Copiar no seu dispositivo.'}
 }
 const c=$('card'),ctx=c.getContext('2d')
 function draw(){
  const tall=$('size').value==='1920'
  c.width=1080;c.height=tall?1920:1350
  const top=tall?245:0
  ctx.fillStyle='#faf8ef';ctx.fillRect(0,0,c.width,c.height)
  ctx.translate(0,top)
  const red='#a02c16',ink='#1e201c'
  function type(value,y,font,color){
   ctx.fillStyle=color;ctx.font=font;ctx.fillText(value,78,y,920)
  }
  function wrap(value,y,size,family,limit,color){
   let lines=[]
   do {
    ctx.font='bold '+size+'px '+family
    lines=['']
    for(const word of value.split(' ')){
     const last=lines.length-1,next=(lines[last]+' '+word).trim()
     if(ctx.measureText(next).width>918)lines.push(word)
     else lines[last]=next
    }
    if(lines.length<=limit)break
    size-=2
   }while(size>24)
   ctx.fillStyle=color
   lines.forEach((s,i)=>ctx.fillText(s,78,y+i*size*1.12))
  }
  type('Litigante',113,'bold 78px Georgia,serif',ink)
  ctx.fillStyle=red;ctx.fillRect(738,54,260,74)
  ctx.fillStyle='white';ctx.font='bold 36px sans-serif';ctx.fillText('ALERTA',795,104)
  ctx.fillStyle=ink;ctx.fillRect(78,156,920,4)
  type($('tag').textContent.toUpperCase(),254,'bold 37px sans-serif',red)
  wrap($('question').textContent,398,88,'Georgia,serif',4,ink)
  ctx.fillStyle=red;ctx.fillRect(78,786,125,10)
  wrap($('advice').textContent,890,53,'sans-serif',5,red)
  ctx.fillStyle=ink;ctx.fillRect(78,1190,920,2)
  type('Fonte · '+$('source').textContent,1246,'32px sans-serif',ink)
  type('Veja o que fazer em '+c.dataset.site,1302,'bold 28px sans-serif',red)
 }
 $('size').onchange=draw
 draw()
 $('download').onclick=()=>{
  const link=document.createElement('a')
  link.href=c.toDataURL('image/png')
  link.download='Litigante-'+c.dataset.slug+'-'+c.height+'.png'
  link.click()
 }
}
export async function buildAlerta({BASE,SITE_URL,DIST,brand,brandStyle,escapeHtml:esc}){
 const root=BASE+'/alerta/'
 const urls=[]
 async function page(slug,title,desc,body){
  const url=SITE_URL+'/alerta/'+(slug?slug+'/':'')
  urls.push(url)
  const dir=join(DIST,'alerta',slug)
  await mkdir(dir,{recursive:true})
  const schema={'@context':'https://schema.org','@type':slug?'Article':'CollectionPage',name:title,headline:title,url,description:desc,inLanguage:'pt-BR',author:{'@type':'Person',name:'Alexandre Oliveira'}}
  await writeFile(join(dir,'index.html'),`<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | Litigante Alerta</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><link rel="icon" href="${BASE}/favicon.svg">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE_URL}/assets/editorial/capa.webp">
<script type="application/ld+json">${JSON.stringify(schema)}</script><style>${css.replace('BASE',BASE)}</style>${brandStyle}</head>
<body><header>${brand}<nav><a href="${root}">Alertas</a><a href="${BASE}/pix/">Ajuda com Pix</a><a href="${BASE}/provas/">Organizar provas</a></nav></header>
<main>${body}</main><footer>Alexandre Oliveira · Advogado · OAB/MA 32.892<span>Revisado em 26/12/2026</span><a href="${BASE}/explica/">Litigante Explica ↗</a></footer></body></html>`)
 }
 const urgent=`<aside><b>Enviou dinheiro ou perdeu acesso à conta?</b> Fale agora com o banco por um canal oficial em aparelho seguro. Peça o bloqueio dos acessos comprometidos e conteste as operações. Se foi Pix, solicite a análise pelo MED sem esperar pelo boletim de ocorrência. <a href="${BASE}/pix/">Ver passos para o Pix ↗</a></aside>`
 await page('','Como reconhecer um golpe','Encontre sinais de fraude e orientações para agir e alertar outras pessoas.',`
 <small>Litigante Alerta</small><h1>Como reconhecer um golpe</h1>${urgent}
 <label for="q"><b>O que chamou sua atenção?</b></label><input type="search" id="q" placeholder="Ex.: WhatsApp, cartão, aposentadoria">
 <div id="count" aria-live="polite"></div>
 <div class="grid">${alerts.map(([slug,tag,q,tip,,,,,keys])=>`<a class="item" href="${root}${slug}/" data-keys="${keys}"><small>${tag}</small><h2>${q}</h2><p>${tip}</p><b>Ver orientações e compartilhar ↗</b></a>`).join('')}</div>
 <script>
 const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')
 // Palavras de ligação e genéricas não eliminam resultados.
 const ignore=new Set('a o e as os um uma de do da dos das em no na nos nas me meu minha meus minhas que com por para pra foi golpe fraude'.split(' '))
 function filter(){
  const terms=clean(document.querySelector('#q').value).split(/[^a-z0-9]+/).filter(t=>t&&!ignore.has(t))
  let n=0
  for(const item of document.querySelectorAll('.item')){
   const text=clean(item.textContent+' '+item.dataset.keys)
   item.hidden=!terms.every(t=>text.includes(t))
   if(!item.hidden)n++
  }
  document.querySelector('#count').textContent=n?'Alertas encontrados: '+n:'Nenhum resultado. Tente uma palavra ou apague a busca.'
 }
 document.querySelector('#q').oninput=filter;filter()
 </script>`)
 for(const [slug,tag,q,tip,story,after,proof,source,keys,href] of alerts){
  const message=[q,tip,'Litigante Alerta · '+SITE_URL+'/alerta/'+slug+'/'].join('\n\n')
  await page(slug,tag+' · Como agir',tip,`<div class="layout"><article>
  <small id="tag">${tag}</small><h1 id="question">${q}</h1><p class="tip" id="advice">${tip}</p>
  <h2>Se já aconteceu</h2><p>${after}</p>${urgent}
  <h2>Como reconhecer</h2><p>${story}</p>
  ${slug==='falso-advogado'?'<h2>Como confirmar com a OAB</h2><p>No <a href="https://confirmadv.oab.org.br/">ConfirmADV</a>, informe o número da OAB, o estado e o e-mail do advogado. Ele recebe o pedido e tem 5 minutos para confirmar. Use os dados que você já tinha, não os da mensagem suspeita. Se a confirmação não chegar, não pague e ligue para o contato antigo.</p>':''}
  <h2>O que guardar</h2><p>${proof}</p>
  <p>Preserve os originais e os protocolos de atendimento. Registre a ocorrência na Polícia Civil. <a href="${BASE}/provas/">Montar uma linha do tempo</a>.</p>
  <p>Fonte · <a id="source" href="${esc(href)}">${source}</a></p>
  <a href="${root}">← Todos os alertas</a></article>
  <section class="share"><small>Para compartilhar</small><h2>Avise quem precisa</h2>
  <a class="wa" target="_blank" rel="noopener noreferrer" href="https://wa.me/?text=${encodeURIComponent(message)}">Compartilhar pelo WhatsApp ↗</a>
  <p class="fine">O WhatsApp abre com o texto e o link. Você escolhe o destinatário e confirma o envio.</p>
  <label for="size">Formato da imagem</label><select id="size"><option value="1350">Feed · 1080 × 1350</option><option value="1920">Stories · 1080 × 1920</option></select>
  <canvas id="card" data-slug="${slug}" data-site="${(SITE_URL+root.slice(BASE.length)).replace('https://','')}" role="img" aria-label="${esc(q+' '+tip)}"></canvas>
  <button id="download">Baixar cartão em PNG</button>
  <label for="caption">Legenda sugerida</label><textarea id="caption" rows="6" readonly>${esc(message)}</textarea>
  <button id="copy">Copiar legenda</button><div role="status" id="feedback"></div>
  </section></div><script>(${sharing.toString()})()</script>`)
 }
 await writeFile(join(DIST,'alerta','sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(url=>'<url><loc>'+url+'</loc></url>').join('')+'</urlset>')
}
