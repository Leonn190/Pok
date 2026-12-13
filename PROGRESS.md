# Progresso — Pok V1

## Concluído no código
- GDD 4.1 copiado; stack TypeScript/Phaser/Vite e backend Node 24/ws configurada.
- Catálogo extraído: 58 fichas, 67 formas; 40 ataques jogáveis, templates nativos, árvores e 285 receitas geradas.
- Núcleo compartilhado: mapa, colisão, visão, combate, efeitos, progressão, inventário, captura, levas, pilares, IA e resultado.
- Autoridade de draft/partida, Worker, fila online, protocolo, reconexão e health HTTP escritos.
- Interface de menu/draft/arena/HUD/loja/exército/placar/resultado escrita.
- Importação PMD executada com manifesto, animações direcionais, retratos, créditos e revisões. Arte oficial/sem permissão definida e espécies ausentes têm fallback original explícito.
- Lockfile real gerado; dependências corrigidas na resolução, sem avisos de vulnerabilidade.
- Workflow de publicação real Pages preparado, ainda não acionado.

## Em andamento / falta
- Revisão estática e correções de integração, regras e UI. Código ainda não considerado entrega validada.
- Tornar bootstrap do importador reproduzível a partir de checkout limpo com revisões fixas.
- Finalizar README e docs/IMPLEMENTACAO.md com limitações reais.
- Commit final, push e publicação real pelo GitHub Pages; verificar resultado do workflow.
- Não executar builds/testes locais, navegador, servidor, lint ou sondagens de rede.

## Próximo passo exato
Corrigir inicialização do Phaser (evento create antes de preparar assets), revisar combate simultâneo/projeção de visão e fechar contratos de UI. Depois finalizar importador e documentação, fazer push e acionar somente o workflow de publicação final.

## Estado operacional
- Backend público não informado: public/config/online.json permanece com url:null.
- LeonServidor não foi alterado nem iniciado.
- Nenhum build, teste ou playtest local executado. A publicação ainda não ocorreu.
- Commit inicial: 1d6f0ba. Consultas da franquia disponíveis; última leitura: 82% restantes na janela de cinco horas.
