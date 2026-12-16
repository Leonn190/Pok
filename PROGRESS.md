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
- c2eb31e — hostname final do Quick Tunnel no Pages; workflow 49150120760 concluído com sucesso
- d02db86 — opacidade estável entre Idle/Walk; workflow 49150270357 concluído com sucesso
- c53bd4e — retratos dos heróis visíveis e glifos de objetivos no minimapa; workflow 49151333473 concluído com sucesso

## Estado operacional final
- Projeto Pok rodando no backend commit 90190176859f49240ea3d283c3cf1fbb50aff043.
- Quick Tunnel real após redeploy: https://glory-domains-ceramic-wise.trycloudflare.com; HTTP 200 e WSS helloAck novamente conferidos.
- online.json atualizado para o mesmo host. Não redeployar apenas por mudança deste JSON/documentação: recriaria o Quick Tunnel e mudaria a URL de novo.
- Painel segue 127.0.0.1:9090; sem outro serviço publicado, banco, autostart ou auto-update.
- Escape físico interrompeu Computer Use no encerramento; nenhuma nova ação de interface depois disso. Sem confirmação visual final do Pages conectado ou ensaio de dois clientes.

## Próximo passo exato
Nenhum bloqueio de instalação, push, backend, WSS ou Pages restante. Cliente publicado c53bd4eed38f85754c4f035b6e3d39ee4470378f, workflow https://github.com/Leonn190/Pok/actions/runs/49151333473 (success). Backend 9019017 contém exatamente o mesmo núcleo/servidor/protocolo/conteúdo/dependências da main; os commits posteriores são do cliente/configuração/documentação.

A próxima verificação de interface exige retomar Computer Use após a interrupção por Escape: confirmar indicação online no Pages, observar dois clientes na mesma fila e fazer playtest de gelo/lama/evolução. Não executar nova instalação, suite de testes, carga ou redeploy apenas por documentação. Se o Quick Tunnel mudar, seguir docs/LEONSERVIDOR-POK.md.

## Franquia
Última consulta: 29% restantes na janela de cinco horas. Parar e salvar se chegar a 4%; não consumir crédito de reset.

- Seis biomas inspecionados pelo WorldRenderer real em página temporária local; cenário ajustado após observação. Não foi playtest de gelo/lama. Sem arte conceitual apresentada como screenshot.

## Evidências de encerramento
- Pages /Pok/: HTTP 200. /Pok/config/online.json: HTTP 200 com wss://glory-domains-ceramic-wise.trycloudflare.com/ws. Panorama publicado: HTTP 200 image/png.
- Preview Vite encerrado. Nenhum build local do cliente, suíte automatizada, carga, banco ou acesso à rede doméstica.
- Ajustes finais de opacidade/retratos do minimapa receberam validação de tipos/build no workflow; sem nova inspeção visual após o Escape.

- Encerramento: instalação/deploy/Pages concluídos; registro final enviado por commit de documentação com [skip ci], evitando um novo build sem mudança de produto. Working tree deve ficar limpa.


## Etapa Fogo — alterações locais em 16/12/2026

Implementado no checkout Pok, sem commit/push/deploy. Registro operacional anterior descreve a versão publicada, não estas alterações locais.

- Catálogo substituído por cinco especiais de fogo; removidos kits, definições nativas, árvores e maestria do código ativo e do gerador. Perfis Pokémon preservados; pool agora tem cinco IDs globais.
- Básico independente em M1; especiais M2/Shift/Q/E, input com press/hold/release/cancel, sequência e bloqueio de release após CC. Cancelamento por Escape, foco, morte e painéis; timeout autoritativo existente mantido.
- Progressão por quatro fases de quatro pontos, estágios 1–4, caminho A/B permanente e melhorias lineares. Cooldown proporcional; definições comprometidas mantidas por casts/órbitas.
- Reutilizados projectile/área cone/linha/dash/impact/effects/stats. Canalizações acrescentam quantum pago, direção móvel, calor e cooldown final; `src/core/combat/orbits.ts` acrescenta estado orbital e reação ao acerto confirmado do básico.
- Integração em spawn, bots/NPCs, movimento/previsão, snapshots, validação do protocolo e HUD/loja. Animações escolhem capacidades e texturas reais; direção de ataque precede movimento; pose final sustentada.
- VFX procedurais: fogo em camadas, rastros, cone, feixe, dash, esferas, queimadura e impactos. Ícones próprios, mira local, culling, orçamento por cena e redução de detalhes. Sem novos assets/dependências.
- Balanceamento provisório centralizado; básico por categoria predominante da ficha, HVl 1/0,4, IA canaliza por até 3s. Nenhuma passiva ganhou poder: removida a condição exclusiva do antigo escudo Chesnaught; fortificação usa vínculo genérico; Infiltrator consulta executor diretamente, inclusive básico ranged. Queimadura passa a respeitar potência do status, necessária aos caminhos e à autoqueimadura.

Revisão realizada: leitura estática dos consumidores alterados, referências de catálogo/slots/progressão, protocolo, fila de impactos e snapshots. Não executados builds, compilador, suíte automatizada, benchmark, instalação, navegador/playtest ou validação online, conforme o comando. Sem alegação de desempenho ou qualidade visual observada.

Pendências de validação: inspeção visual real de VFX/animações por forma (incluindo âncoras e transições), calibração em partida e ensaio local/online com dois clientes. O acabamento procedural precisa ser avaliado visualmente antes de considerar os critérios estéticos aprovados. Compilação e execução não verificadas por restrição do pedido. Cliente e backend publicados ainda usam o protocolo anterior; mudanças locais exigem publicação conjunta futura autorizada.
