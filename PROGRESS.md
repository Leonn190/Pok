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
- LeonServidor dedicado instalado pós-reboot: Docker, firewall, watchdog ativos; automount/interop desligados. Um projeto Pok criado, sem banco, 512 MB/0,5 CPU/3 GB, auto-update/autostart desligados. Deploy/tunnel pendentes.

## Commits concluídos
- 6640911 — cenário e biomas
- d3f2e16 — sprites, escalas, pranchas
- 7baaae8 — movimento/câmera

## Próximo passo exato
Publicar etapa de telas/HUD na main e acompanhar o workflow Pages real; implantar o mesmo commit pelo projeto Pok (5368c9070950) no painel loopback. Corrigir apenas falhas reais; verificar isolamento existente antes de publicar Quick Tunnel, obter URL real, validar /healthz e WSS com Origin Pages, atualizar public/config/online.json e republicar. Não publicar painel/outros serviços. Completar inspeção dos seis biomas e registrar limitações.

## Franquia
Última consulta: 71% restantes na janela de cinco horas. Parar e salvar se chegar a 4%; não consumir crédito de reset.
