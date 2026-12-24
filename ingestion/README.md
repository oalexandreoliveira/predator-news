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
