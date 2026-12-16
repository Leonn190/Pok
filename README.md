# Pok · Guerra dos Pilares V2

MOBA de navegador 6×6, TypeScript/Phaser/Vite, conforme [GDD 4.1](docs/GDD.md). Sem conta, ranking ou progressão persistente. A autoridade compartilhada em `src/core` executa no Worker ou Node/ws.

Jogar: https://leonn190.github.io/Pok/

O frontend e todos os assets ficam no GitHub Pages. O backend Pok fica exclusivamente no LeonServidor, em container dedicado. Se não conseguir conectar em tempo limitado, o cliente mantém o modo local com 11 bots.

## Operação

Configuração atual e renovação do Quick Tunnel: [LEONSERVIDOR-POK.md](docs/LEONSERVIDOR-POK.md). O endereço temporário pode mudar ao recriar o conector; atualizar `public/config/online.json` e publicar novamente. Nenhum painel administrativo é publicado. Auto-update e início com Windows estão desligados.

Estado e próximo passo: [PROGRESS.md](PROGRESS.md). Implementação, fontes e limites: [IMPLEMENTACAO.md](docs/IMPLEMENTACAO.md). Validação realizada: [VALIDACAO-V2.md](docs/VALIDACAO-V2.md).

## Arte

65 das 67 formas do jogo usam sprites e animações PMD importados do SpriteCollab. Wo-Chien e Chien-Pao ainda não têm sprites de corpo na fonte baixada e mantêm a arte anterior; nenhum desenho novo é gerado. Os arquivos finais ficam em `public/assets/pokemon/<espécie>/`, com metadados de duração, direção, pontos de apoio e créditos originais. [Créditos](public/assets/CREDITS.md), [auditoria](docs/ASSET-AUDIT.json) e [prancha geral](public/assets/reference/all-forms.html).

`npm run assets:import` baixa o ZIP master, extrai todas as formas principais em `sprites/` e instala as espécies usadas pelo jogo. O arquivo completo e suas subformas ficam no cache ignorado pelo Git; apenas os recursos usados acompanham o jogo. O pipeline não executa o gerador de desenhos de Pokémon. O cenário continua usando a arte existente. A partida carrega os arquivos locais, sem buscar sprites de terceiros.

Para repetir apenas a instalação após o download: `node tools/import-pmd.mjs --archive && node tools/normalize-visuals.mjs`. Para conferir arquivos e animações: `node tools/verify-pmd.mjs`.


## Comandos

- Cliente: `npm run build:client` (publicação pelo workflow Pages).
- Servidor: `npm ci --include=dev`, `npm run build:server`, `npm start`.
- Node 24; `PORT` padrão 3000; saúde `/healthz`; WebSocket `/ws`.
- `ALLOWED_ORIGINS=https://leonn190.github.io`, `MAX_MATCHES=1`, `MAX_QUEUE=12`.

WASD move; mouse mira; M1 básico; M2/Shift/Q/E especiais; P abre loja/ataques; C exército; B retorno; TAB placar; ESC fecha/cancela; Alt+clique abre pings. Preferências e teclas configuráveis.
