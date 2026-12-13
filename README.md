# Pok · Guerra dos Pilares V2

MOBA de navegador 6×6, TypeScript/Phaser/Vite, conforme [GDD 4.1](docs/GDD.md). Sem conta, ranking ou progressão persistente. A autoridade compartilhada em `src/core` executa no Worker ou Node/ws.

Jogar: https://leonn190.github.io/Pok/

O frontend e todos os assets ficam no GitHub Pages. O backend Pok fica exclusivamente no LeonServidor, em container dedicado. Se não conseguir conectar em tempo limitado, o cliente mantém o modo local com 11 bots.

## Operação

Configuração atual e renovação do Quick Tunnel: [LEONSERVIDOR-POK.md](docs/LEONSERVIDOR-POK.md). O endereço temporário pode mudar ao recriar o conector; atualizar `public/config/online.json` e publicar novamente. Nenhum painel administrativo é publicado. Auto-update e início com Windows estão desligados.

Estado e próximo passo: [PROGRESS.md](PROGRESS.md). Implementação, fontes e limites: [IMPLEMENTACAO.md](docs/IMPLEMENTACAO.md). Validação realizada: [VALIDACAO-V2.md](docs/VALIDACAO-V2.md).

## Arte

67 formas: 33 animações comunitárias licenciadas e 34 interpretações originais animadas. Nenhum sprite CHUNSOFT, shiny ou mega foi usado como substituto da forma normal; não são sprites oficiais. Não há placeholders de letras/hexágonos em uso. [Créditos](public/assets/CREDITS.md), [auditoria](docs/ASSET-AUDIT.json), [escala por forma](docs/VISUAL-SCALE.json), [prancha geral](public/assets/reference/all-forms.html) e [evoluções](public/assets/reference/evolutions.html).

Cenário original: seis ambientes, paredes, vegetação funcional, plataformas e panorama; máscara lógica intacta. `npm run assets:import` executa o pipeline completo com revisões fixas/cache fora do Git. Os arquivos finais já acompanham o repositório; a partida não busca arte de terceiros.

## Comandos

- Cliente: `npm run build:client` (publicação pelo workflow Pages).
- Servidor: `npm ci --include=dev`, `npm run build:server`, `npm start`.
- Node 24; `PORT` padrão 3000; saúde `/healthz`; WebSocket `/ws`.
- `ALLOWED_ORIGINS=https://leonn190.github.io`, `MAX_MATCHES=1`, `MAX_QUEUE=12`.

WASD move; mouse mira; M1/M2/Shift/E atacam; P abre loja/árvores; C exército; B retorno; TAB placar; ESC fecha/cancela; Alt+clique abre pings. Preferências e teclas configuráveis.
