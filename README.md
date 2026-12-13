# Pok · Guerra dos Pilares

MOBA de navegador, 6×6, conforme [GDD 4.1](docs/GDD.md). Sem conta, ranking ou progressão persistente. Um botão **Jogar** inicia fila e draft; sem backend configurado, a autoridade roda em Web Worker com 11 bots.

Publicação do cliente: exclusivamente GitHub Pages, pelo [workflow de produção](.github/workflows/pages.yml). Estado de entrega e retomada em [PROGRESS.md](PROGRESS.md). Módulos, limitações e arte em [IMPLEMENTACAO.md](docs/IMPLEMENTACAO.md).

## Backend no LeonServidor

Todo o código fica neste repositório. Não é necessário modificar a infraestrutura do LeonServidor.

| Campo | Valor |
|---|---|
| Nome | Pok |
| Repositório | https://github.com/Leonn190/Pok.git |
| Branch | main |
| Runtime | Node.js 24 |
| Porta | 3000, respeitando `PORT` injetada |
| Instalação | `npm ci --include=dev` |
| Build de deploy | `npm run build:server` |
| Início | `npm start` |
| Banco | Nenhum |
| Ambiente | `ALLOWED_ORIGINS=https://leonn190.github.io`, `MAX_MATCHES=1`, `MAX_QUEUE=12` |
| Recursos iniciais | 512 MB RAM, 0,5 CPU, 3 GB; desempenho ainda não medido |

Um listener HTTP em `0.0.0.0:$PORT`; saúde em `/` e `/healthz`; WebSocket em `/ws`. TLS/WSS termina no publicador do LeonServidor. O processo não exige diretório gravável nem arquivos gráficos. Não iniciar o frontend neste ambiente.

Após o usuário publicar um hostname real do backend, alterar `public/config/online.json` para `{"url":"wss://HOST_REAL/ws"}` e republicar o Pages. Atualmente `{"url":null}`: sem endereço inventado e sem dependência do LeonServidor para jogar com bots. A origem permitida não contém `/Pok/`.

## Conteúdo e arte

`npm run content:import` extrai as fichas do GDD. `npm run assets:import` prepara somente os recursos selecionados, com revisões fixas em `tools/data/pmd-sources.json`. Precisa das dependências de desenvolvimento e de acesso às fontes na primeira importação. Assets preparados já acompanham o repositório; nada é baixado de terceiros durante a partida.

Manifesto: `public/assets/manifest.json`. Créditos e permissões: `public/assets/CREDITS.md`, também acessíveis no jogo. Recursos sem disponibilidade/permissão estabelecida usam fallback original explícito. Projeto de fã não comercial, sem endosso dos titulares.

## Controles

WASD move; mouse mira; M1/M2/Shift/E atacam; P abre loja e árvores; C abre exército; B retorna; TAB mostra placar; ESC fecha/cancela; Alt+clique abre pings. Preferências e teclas são configuráveis.

## Validação

Revisão estática apenas. Não foram executados build local, testes, lint, servidor, navegador, playtest ou carga. O workflow Pages realiza somente o build real de publicação do cliente. Backend, balanceamento e desempenho precisam de validação posterior no ambiente autorizado.
