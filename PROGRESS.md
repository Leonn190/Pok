# Progresso — Pok V2

## Estado em 13/12/2026
- Autorização explícita do pedido principal: alterações em Pok/LeonServidor, commit e push main, Pages e somente backend Pok via Tunnel/Quick Tunnel.
- Cenário original integrado (40 variantes, 160 bordas, 23 objetos, panorama), chunks 16×16, Y-sort e minimapa da máscara real. Nenhuma alteração de geometria lógica.
- 67 formas: 33 comunitárias licenciadas (30 preservadas + Articuno/Moltres/Ting-Lu), 34 interpretações originais animadas. Zero ausentes/provisórios geométricos em uso. Fontes restritas não distribuídas. Créditos e auditoria por forma preservados.
- Escala por forma fixa, mesma entre estados/direções; pranchas em public/assets/reference e valores em docs/VISUAL-SCALE.json. Cinco formas limitadas por largura: Hawlucha, Regirock, Registeel, Regieleki, Yveltal.
- Movimento e câmera pela mesma posição prevista; cálculo de terreno compartilhado, interpolação remota por cadência, oito direções, estados visuais próprios, blur e bloqueio do HUD.
- Menu panorâmico, fila, draft fullscreen, arranjo aliado, carga 6×6, resultado, preferências com abas, HUD incremental e painéis P/C/TAB.
- Inspeção manual real em navegador: menu/fila/funções/jogáveis/pilares/arranjo/arena/P/C; 1600×900 e 1024×600. Percurso curto com oito direções. Corrigidas prévia, posição de funções, retratos recortados e repetição de caminhos. Carregamento passou rapidamente; não capturado visualmente.
- Não medidos desempenho, balanceamento, capacidade ou estabilidade multiplayer. Sem suíte automatizada, carga ou build local do cliente.
- LeonServidor dedicado instalado pós-reboot: Docker, firewall, watchdog ativos; automount/interop desligados. Um projeto Pok criado, sem banco, 512 MB/0,5 CPU/3 GB, auto-update/autostart desligados. Backend 9019017 implantado; isolamento/HTTP privado passaram. Quick Tunnel apenas Pok publicado, /healthz 200 e WSS helloAck com Origin Pages; endpoint real em docs/LEONSERVIDOR-POK.md.

## Commits concluídos
- 6640911 — cenário e biomas
- d3f2e16 — sprites, escalas, pranchas
- 7baaae8 — movimento/câmera
- 26ad57e — telas/HUD, publicado
- 710cdd3 — correção de registro do artefato Pages; workflow 49148625051 concluído com sucesso
- 9019017 — integração/ajustes finais; implantado no LeonServidor, isolamento/healthcheck passaram e zero reinícios observados

## Estado operacional final
- Projeto Pok rodando no backend commit 90190176859f49240ea3d283c3cf1fbb50aff043.
- Quick Tunnel real após redeploy: https://glory-domains-ceramic-wise.trycloudflare.com; HTTP 200 e WSS helloAck novamente conferidos.
- online.json atualizado para o mesmo host. Não redeployar apenas por mudança deste JSON/documentação: recriaria o Quick Tunnel e mudaria a URL de novo.
- Painel segue 127.0.0.1:9090; sem outro serviço publicado, banco, autostart ou auto-update.
- Escape físico interrompeu Computer Use no encerramento; nenhuma nova ação de interface depois disso. Sem confirmação visual final do Pages conectado ou ensaio de dois clientes.

## Próximo passo exato
Enviar a renovação do endpoint/documentação na main e acompanhar o último workflow Pages até sucesso; conferir por HTTP que /Pok/config/online.json serve o host acima. Encerrar o preview de desenvolvimento local. Qualquer nova inspeção de interface fica para após o usuário retomar Computer Use.

## Franquia
Última consulta: 54% restantes na janela de cinco horas. Parar e salvar se chegar a 4%; não consumir crédito de reset.

- Seis biomas inspecionados pelo WorldRenderer real em página temporária local; cenário ajustado após observação. Não foi playtest de gelo/lama. Sem arte conceitual apresentada como screenshot.
