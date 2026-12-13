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
- LeonServidor dedicado instalado pós-reboot: Docker, firewall, watchdog ativos; automount/interop desligados. Um projeto Pok criado, sem banco, 512 MB/0,5 CPU/3 GB, auto-update/autostart desligados. Backend 26ad57e implantado; isolamento/HTTP privado passaram. Quick Tunnel apenas Pok publicado, /healthz 200 e WSS helloAck com Origin Pages; endpoint real em docs/LEONSERVIDOR-POK.md.

## Commits concluídos
- 6640911 — cenário e biomas
- d3f2e16 — sprites, escalas, pranchas
- 7baaae8 — movimento/câmera
- 26ad57e — telas/HUD, publicado
- 710cdd3 — correção de registro do artefato Pages; workflow 49148625051 concluído com sucesso

## Próximo passo exato
Publicar este bloco final (cenário revisado após inspeção, confirmação de arranjo, configuração WSS real e documentação); implantar o novo HEAD pelo projeto Pok, verificando o commit e o /healthz. Redeploy recria Quick Tunnel: ler o novo hostname real, atualizar online.json se mudar e publicar o cliente. Confirmar Pages com indicação online e, se viável, dois clientes na mesma fila, cancelando antes de gerar partida. Encerrar o preview local e atualizar este registro com o resultado real.

## Franquia
Última consulta: 54% restantes na janela de cinco horas. Parar e salvar se chegar a 4%; não consumir crédito de reset.

- Seis biomas inspecionados pelo WorldRenderer real em página temporária local; cenário ajustado após observação. Não foi playtest de gelo/lama. Sem arte conceitual apresentada como screenshot.
