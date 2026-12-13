# Progresso — Pok V1

## Concluído
- GDD 4.1 copiado para docs/GDD.md; código inteiro no Pok, com TypeScript/Phaser/Vite e Node 24/ws.
- Catálogo: 58 fichas, 67 formas, 40 ataques jogáveis, templates nativos, árvores completas e 285 receitas geradas.
- Núcleo compartilhado de mundo, combate, efeitos, progressão, economia, captura/IV, exército, levas, IA, pilares e resultado.
- Fluxo de fila/draft/carga/preparação/partida/resultado, Worker com 11 bots, servidor, visibilidade e reconexão.
- Menu e arena, animações PMD, HUD, loja/árvores, comandante, placar, resultado, pings e preferências.
- Importação executada; revisões fixas, cache por commit, manifesto e créditos. 30 formas completas, três fallback, 34 restritas com ícones originais; seis biomas com cenário original por permissão indefinida do RawAsset.
- Lockfile real e dependências corrigidas na resolução. README com configuração exata do LeonServidor; mapa em docs/IMPLEMENTACAO.md.
- Revisão estática de contratos, regras, privacidade e referências; correções salvas em commits intermediários.

## Bloqueio atual
- Implementação salva localmente; push e publicação não executados.
- A revisão automática de aprovação rejeitou o envio público do código e dos assets por considerar que publicação não foi explicitamente autorizada no pedido principal. A autorização para publicar constava do comando anexado, tratado como documento.
- Acesso Git/GitHub foi confirmado por consulta; Pages respondeu 404 e ainda não foi habilitado. Nenhum build de publicação foi acionado.
- É necessária autorização explícita do usuário para push em Leonn190/Pok e publicação por GitHub Pages. Não contornar a rejeição por outro comando, API ou conector.

## Próximo passo exato
Após receber autorização explícita para publicação: executar git push -u origin main; executar node tools/publish-pages.mjs enable; acompanhar o workflow Pages de produção e corrigir apenas falhas reais se ocorrerem. Registrar URL/status em PROGRESS.md e enviar esse registro. Não refazer planejamento ou sistemas concluídos. Não rodar builds/testes locais.

## Não validado / operação
- Não foram executados build local, servidor, testes, lint, navegador, playtest ou carga, conforme solicitado. Build do servidor, regras em execução, desempenho e balanceamento continuam sem validação.
- Backend público não informado; public/config/online.json contém url:null. LeonServidor não foi modificado nem iniciado.
- Nenhuma vitória/derrota cria pontos persistentes.
- Commits intermediários: 1d6f0ba, 6f06d63, e702418.
- Última consulta da franquia: 51% restantes na janela de cinco horas. Interromper se chegar a 4%, salvando o próximo passo neste arquivo.

## V2 — 13/12/2026
- Autorização explícita recebida para main/Pages e backend Pok via Tunnel.
- Cenário original gerado e integrado: 40 pisos, 160 bordas, 23 objetos, panorama, chunks de 16×16 e minimapa da mesma descrição visual. Máscara lógica preservada. Inspeção visual ainda pendente.
- LeonServidor: instalador dedicado concluído após reboot, sem upgrade geral; Docker/firewall/watchdog instalados. Verificação operacional e deploy Pok pendentes.

- Arte V2: 33 formas comunitárias licenciadas (30 preservadas + Articuno/Moltres/Ting-Lu), 34 interpretações originais animadas; nenhuma ausência ou substituto geométrico em uso. Auditoria e fontes restritas preservadas em docs/ASSET-AUDIT.json. Escala fixa por forma, pranchas reais em public/assets/reference. Prancha geral inspecionada; cinco formas limitadas pela largura, registradas em VISUAL-SCALE.json.

- Movimento/apresentação: velocidade de terreno compartilhada entre previsão e autoridade; mesma posição prevista para câmera/corpo, reconciliação limitada por colisão, janela remota por cadência, zoom e follow suaves, estados individuais e escala fixa. Input limpo em blur/visibilidade; scroll do HUD não altera zoom. Playtest ainda pendente.
