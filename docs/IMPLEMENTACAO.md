# Implementação V2

Referência de regras: [GDD.md](GDD.md). Estado operacional: [LEONSERVIDOR-POK.md](LEONSERVIDOR-POK.md). Retomada: [PROGRESS.md](../PROGRESS.md).

## Módulos de apresentação

| Arquivo | Responsabilidade |
|---|---|
| `client/render/world.ts` | Descrição determinística visual, chunks 16×16, cenário, Y-sort/culling, copas, minimapa base |
| `client/render/sprites.ts` | Estados individuais, direções, escala fixa, sombra, barras, nível, dano/evolução/morte |
| `client/render/camera.ts` | Follow da posição apresentada, offset/deadzone, zoom, viewport comum |
| `client/input/prediction.ts` | Reconciliação, sweep compartilhado, previsão local, massas e limpeza |
| `core/world/kinematics.ts` | Mesma velocidade de terreno/inércia usada pela autoridade e previsão |
| `client/ui/screens.ts` | Menu, função, galeria/prévia, pilares/serpentina, arranjo, carga 6×6 |
| `client/ui/dom.ts` | Atualização incremental que preserva controles/foco/scroll |
| `client/ui/app.ts` | Fluxo autoritativo, HUD, loja/árvores/receitas, exército, placar, resultado |
| `client/ui/preferences.ts`, `tooltips.ts` | Abas, rebinding, preferências e tooltip de 350ms |
| `client/styles/v2.css` | Apresentação desktop e compactação até 1024×600 |

`src/content/map.ts` e a máscara 180×100 não foram alterados. Catálogo, tempos, atributos, receitas, IA, regras físicas, captura e objetivos continuam no núcleo. A extração de uma função pura de velocidade não muda fatores de gelo/lama/água. As extensões de PhaseView apenas expõem os prazos já existentes e a confirmação do arranjo aliado; ambos transportes usam a mesma autoridade. `mass` e estado de movimento forçado foram adicionados à view das entidades já autorizadas para apresentação/previsão.

## Arte e proveniência

- 33 formas comunitárias licenciadas: 30 preservadas e alternativas de Articuno (`0144/0003`), Moltres (`0146/0003`) e Ting-Lu (`1003/0001`, submissão Temp da forma normal).
- 34 interpretações originais: Munchlax, Snorlax, Mewtwo, Regirock, Regice, Registeel, Regigigas, Wo-Chien, Chien-Pao, Zapdos, Latios, Latias, Rayquaza, Palkia, Dialga, Giratina Altered, Groudon, Kyogre, Entei, Suicune, Raikou, Heatran, Sandshrew, Cacnea, Trapinch, Shroomish, Hoothoot, Ursaring, Metagross, Snorunt, Swinub, Magnemite, Krabby e Wingull.
- Ausentes: 0. Provisórios geométricos em uso: 0. Arte original é simplificada e não é arte oficial PMD. Não se afirma ter obtido autorização dos titulares da marca sobre o projeto.
- A restrição das fontes antigas não foi apagada: `restrictedSource` no manifesto e candidatos/decisões em [ASSET-AUDIT.json](ASSET-AUDIT.json). Recolorações, shiny, mega, regionais e formas incompatíveis foram rejeitadas. Nenhum pixel CHUNSOFT foi copiado/traçado nos desenhos originais.
- SpriteCollab fixo em `d05c0e2f38d89a44f27050bec6f9b40140dbfd9c`; créditos, logs por fonte e licença acompanham os arquivos. CC BY-NC 4.0 e a permissão não comercial do README cobrem as contribuições comunitárias selecionadas, sem conceder direitos de marca.
- RawAsset fixo em `cc5fed660939e64c0d5ea7b2379e1a656da5c701`; sem permissão individual dos tiles estabelecida. Nenhum desses tiles foi publicado. Cenário original CC0: 40 variantes de piso, 160 máscaras de transição, 23 objetos, vegetação funcional de tile e panorama.

Cada forma recebe escala uniforme `min(H/refH,W/refW)` uma vez, por mediana de bounds alfa de Idle/Walk frontal/diagonal, sem padding e sem frames de ataque. Os metadados dos pés permanecem por frame. Formas limitadas pela largura: Hawlucha, Regirock, Registeel, Regieleki e Yveltal, com alturas reais em [VISUAL-SCALE.json](VISUAL-SCALE.json). Pranchas gerais/evoluções foram geradas de frames reais à mesma escala; Phantump aparece claramente menor que Trevenant. Retratos sem fonte própria usam recorte do corpo permitido/original.

Idle possui fase por entidade; Walk usa deslocamento realizado, Cast início/commit; Hurt é flash durante cast; Death usa fade/Hurt quando não há animação própria. Shoot/Charge ausentes caem em Idle/Walk sem mudar escala. As interpretações originais têm apresentação de oito direções e poses simples, sem o detalhamento de uma animação PMD comercial. Não houve redesign de ícones ou VFX individuais de ataques/itens nem reformulação de áudio.

## Telas e informação

Canvas da arena fica oculto fora da preparação/partida. Menu possui panorama e composição de corpo inteiro; fila tem 12 slots sem antecipar bots. Draft é fullscreen, seis slots por time, prévia local antes de confirmar e serpentina de 14 escolhas. Prazos de herói/pilar são distintos; arranjo mostra somente as sete posições aliadas. Carregamento tem dois lados de seis, indicador indeterminado e estado real de prontidão. Resultado não cria recompensa persistente.

HUD é montado por fase e atualizado em lugar. Placar de objetivos credita o time que derrubou o pilar rival. Minimapa usa a máscara/descrição do cenário com fog e apenas entidades da view filtrada; não há câmera livre. Loja contém inventário 4+2, receitas existentes, prévia de fusão, árvores e ações do protocolo original. Exército tem grade de exatamente 20 posições e filas Top/Mid/Bot; controles de mutação aparecem só ao comandante. P/C são exclusivos. TAB fecha ao soltar/perder foco. Preferências divididas por controles, vídeo/HUD, áudio e acessibilidade; FPS oculto por padrão.

## Limites

A validação foi curta, visual e operacional; detalhes em [VALIDACAO-V2.md](VALIDACAO-V2.md). Não houve suíte automatizada, carga, medição de estabilidade/capacidade, balanceamento, cobertura exaustiva dos 40 ataques, todas as interações físicas ou evolução em partida. O carregamento passou rápido demais para inspeção dedicada. Não declarar esses pontos medidos por causa de um build bem-sucedido. O limite de 1 partida/12 pessoas é configuração inicial, não capacidade aferida.
