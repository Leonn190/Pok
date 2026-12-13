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

Revisão estática em andamento. Não houve execução do jogo, build ou testes locais. Pendências correntes estão em PROGRESS.md; não interpretar presença de módulos como aceite funcional.

## Arte
SpriteCollab d05c0e2f38d89a44f27050bec6f9b40140dbfd9c; RawAsset cc5fed660939e64c0d5ea7b2379e1a656da5c701.

O manifesto registra cada forma e cada falha. Recursos identificados com CHUNSOFT não são redistribuídos por falta de permissão individual estabelecida; usam ícones originais. Wo-Chien e Chien-Pao não possuem sprite padrão disponível no tracker consultado. Ting-Lu usa fallback de animações não disponíveis. Os seis biomas usam atlas original, pois RawAsset não apresentou licença geral nem permissão individual estabelecida nos metadados consultados. Não há CDN durante partidas. Crédito integral em public/assets/CREDITS.md e na tela de créditos.
