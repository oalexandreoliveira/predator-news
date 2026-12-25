# Ingestão jurisprudencial

Área operacional privada do pipeline Predator Intelligence. Nada neste diretório é fonte jurídica canônica ou deve ser copiado para `dist/`.

- `config/` e `schemas/` são versionados.
- `fixtures/` contém somente dados sintéticos.
- `state/`, `cache/` e `batches/` são efêmeros e ignorados pelo Git, exceto `.gitkeep`.
- O orçamento de exemplo é deliberadamente inoperante. Uma operação onerosa falha enquanto limite, hard stop ou custo não forem configurados.
- Não há adaptador JusRatio neste incremento.

Validação: `npm run validate:ingestion` e `node --test --test-concurrency=1`.

## Publicidade e sigilo: controle antes de qualquer commit público

- Triagem, identificadores de candidatas, textos brutos e relatórios de acesso ficam exclusivamente em área privada não versionada. Não usar este repositório público como fila de revisão, nem gravar candidatas em issues, PRs, artefatos ou logs públicos.
- Antes de versionar uma ficha ou relatório, confirmar o inteiro teor acessível sem credenciais no portal oficial e a publicidade do processo. Resultado de busca, número CNJ ou link de validação não bastam. Bloqueio, segredo, dúvida ou fonte inacessível impedem qualquer registro identificável público; manter somente contagem agregada, sem metadados.
- A aprovação humana de conteúdo não substitui a verificação de publicidade. Reconfirmar no momento da publicação e, ao constatar restrição superveniente, retirar a ficha e sanear referências e histórico, sem divulgar o identificador em mensagens ou relatórios.
- A coleta DataJud descarta nível de sigilo desconhecido ou diferente de zero. A coleta TJDFT descarta restrição expressa, mantendo a exigência de fonte oficial pública e inteiro teor; sinais ausentes não equivalem a verificação individual da publicidade. Fontes e rotas não verificadas devem permanecer fora do repositório público.

## Revisão de teses e fundamentos

`npm run ingest:official` analisa a ementa e, se disponível, o inteiro teor do mesmo acórdão público do TJDFT durante o enriquecimento. A rotina compara os sinais com os vínculos existentes. A cada `npm run build`, a análise volta a percorrer as fichas ativas de todos os tribunais. Execute `npm run analyze:catalog` para reproduzir a revisão do acervo sem rede, credenciais ou certificado.

A fila local está em `ingestion/review-queue/catalogo-acervo.json`. O arquivo `catalogo-tjdft.json` separa a análise com texto da coleta. Ambos são temporários, ignorados pelo Git e externos ao site. No GitHub Actions só ficam os totais e rótulos agregados. A fila detalhada do executor é descartada ao final da execução.

- Confira `proposedTheses` e `proposedGrounds` no campo indicado e no voto vencedor. A presença de um termo pode decorrer de um pedido, de uma negativa ou de precedente citado.
- Confira `candidates` para assuntos sem verbete e `recurring` para a frequência por ficha. A lista de sinais é limitada. Em toda ficha com `verifyCurrent`, procure também teses e razões decisivas ausentes do vocabulário.
- Registre o resultado de cada tese separadamente. Confira se a prova pertence à operação e se o fundamento sustenta aquela conclusão. Exija aprovação humana antes de promover propostas. A análise não escreve em `data/` nem substitui classificações revisadas.
- Ao incluir verbetes, atualize as regras em `src/ingestion/classification/catalog-review.mjs`, os vínculos e os testes. Valide com `npm run check:release` antes de publicar.

## Leitura do resultado e trava de coerência

- `src/ingestion/classification/outcome.mjs` lê o cabeçalho e o dispositivo da ementa. A alegação da parte não conta como decisão. Sinais ausentes ou contraditórios ficam como `nao_informado`.
- `npm run validate:data` falha quando a tese contraria o resultado em repetição, dano moral, conversão ou vício de consentimento.
- Só fichas com status `ativo` entram no site. As demais permanecem na base para decisão editorial.
- `ingestion/config/catalogo-descartes.json` guarda, por ficha, os vínculos já examinados e recusados.
