# Implementação

Especificação: [GDD.md](GDD.md). Retomada: [PROGRESS.md](../PROGRESS.md).

| Módulo | Responsabilidade |
|---|---|
| src/content | Fichas extraídas, ataques e geradores, itens e mapa |
| src/core | Regras autoritativas independentes de plataforma |
| src/session | Draft, relógio fixo, ciclo de sessão e snapshots |
| src/protocol | Contratos serializáveis e validação de comandos |
| src/client | Phaser, arte, áudio procedural, DOM e transportes |
| src/server | HTTP de saúde, WebSocket, fila e reconexão |
| tools | Extração de conteúdo e importação PMD |
| public/assets | Arte preparada, manifesto, créditos e licenças |

## Cobertura no código

Catálogo único com 58 fichas e 67 formas, 40 ataques jogáveis, 20 templates nativos, árvores de 23 nós por ataque e 285 receitas. O núcleo recebe esse catálogo e executa a mesma partida no Worker e no Node: movimento/colisão, visão, efeitos/clima, compromisso de ataques, dano/cura/escudos, passivas, níveis, inventário, mortes, captura/IV, reservas, levas, pilares e resultado.

Sessões cobrem fila, funções, draft, arranjo secreto, carga, preparação, partida, reconexão e descarte. Views filtram entidades/eventos por equipe; reservas e arranjos rivais não são enviados. O cliente usa somente snapshots, interpolação e previsão de movimento com colisão compartilhada; nenhuma recompensa é decidida na interface.

O servidor configura PORT, saúde HTTP, Origin, versões, tokens temporários, limites de mensagens/payload, heartbeat, capacidade, contrapressão e limpeza. `online.json` continua com `url:null`; não há backend público configurado. LeonServidor não foi alterado nem iniciado.

O workflow Pages contém apenas instalação e build/deploy reais do cliente. Não há jobs de teste, preview ou lint.

## Arte
SpriteCollab d05c0e2f38d89a44f27050bec6f9b40140dbfd9c; RawAsset cc5fed660939e64c0d5ea7b2379e1a656da5c701.

O manifesto registra cada forma e cada falha: 30 formas `ok`, três `fallback`, 34 `restricted`. Recursos identificados com CHUNSOFT não são redistribuídos por falta de permissão individual estabelecida; usam ícones originais. Wo-Chien e Chien-Pao não possuem sprite padrão disponível no tracker consultado. Ting-Lu usa fallback de animações não disponíveis.

Os seis biomas usam atlas original, pois RawAsset não apresentou licença geral nem permissão individual estabelecida nos metadados consultados. Os candidatos reais estão registrados no manifesto; downloads de consulta ficam somente no cache ignorado. Cenário respeita a máscara lógica fixa, com variantes por vizinhança, bases e arbustos. Sprites comunitários incluem XML original, PNGs selecionados e metadados normalizados de direção, duração em 1/60s, offsets e âncoras; aliases são resolvidos na importação. Créditos adicionais completos acompanham cada sprite.

O importador usa revisões fixas, cache por commit, quatro formas em paralelo, timeout e até duas tentativas por recurso. As 67 formas foram processadas durante a implementação. Não há CDN durante partidas. Crédito integral em `public/assets/CREDITS.md` e na tela de créditos. Áudio, ícones e terreno de fallback são originais/procedurais.

## Limites de validação

Foi feita revisão estática dos contratos e referências. Não houve build local, execução do backend, navegador, teste automatizado, lint, playtest ou carga, por instrução do usuário. O build real de publicação do cliente ainda não foi acionado. Push/publicação foram bloqueados pela revisão automática de aprovação, que exigiu autorização explícita para divulgação pública; o bloqueio e o próximo passo estão em PROGRESS.md. O build e a execução do servidor continuam por validar no LeonServidor autorizado. Não foram medidos FPS, custo de tick, banda, capacidade ou duração real das partidas. Balanceamento e interações em partida precisam de playtest posterior; presença de código não equivale a aceite funcional.
