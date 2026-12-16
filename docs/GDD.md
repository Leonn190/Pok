# MOBA Pokémon — Game Design Document (GDD)

**GDD 4.1 · 12/12/2026 — especificação de implementação da primeira versão pública (V1)**  
**Escopo** — Partidas 6 × 6 em mapa fixo, com draft defensivo, captura de lendários e fusão universal de itens.  
**Estado:** pronto para orientar a implementação no repositório Pok. Nenhum código do jogo ou deploy foi executado nesta revisão. Valores são iniciais e não calibrados em partidas reais.  
**Nome de trabalho:** Pokémon — Guerra dos Pilares (uso interno).

> Fonte única de verdade da V1. Preserva o conteúdo e regras de combate do GDD 3.0, salvo as alterações expressas nesta edição. As seções 18, 19 e 30 fixam a arquitetura e a operação; 32 fixa fila, draft e recuperação; 33 fixa a importação de arte. Nos demais casos a ficha específica (22–28) prevalece sobre defaults gerais. Não é necessário reescrever este documento nem fazer outro planejamento antes de programar.

**Leitura eficiente para implementação:** leia primeiro 18, 19, 30, 32 e 33. Depois consulte apenas as seções de mecânicas do módulo em que estiver trabalhando. As árvores de ataques e os itens são algoritmos geradores; não codifique os resultados um a um. As fases da seção 19 são ordem de construção, não autorização para cortar conteúdo da V1.

**Resumo da V1:** site público hospedado exclusivamente no GitHub Pages, independente do servidor; um botão Jogar; fila pública sem conta; 12 lugares (6×6), bots completam; draft curto com repetição de jogáveis permitida; os 14 pilares continuam exclusivos; partida completa, inclusive local no navegador com 11 bots. Nada de ranking, pontos de vitória, contas, login, progressão permanente ou modos adicionais.

| Para consultar | Seção |
|---|---|
| Implementação, infraestrutura e entrega | 18–19, 30–31 |
| Fila pública, draft rápido e fallback | 32 |
| Importação PMD e lista de 67 formas/espécies | 33 |
| Arena, biomas e draft dos 14 pilares | 7–8 |
| 18 encontros lendários e regras de captura | 9 |
| Reserva de 20, envios de até 15 por rota e campo sem teto | 10 |
| XP constante, economia e fusões | 12–13 |
| Dez linhas jogáveis confirmadas | 17 |
| Critérios de implementação e decisões consolidadas | 19–20 |

## Sumário

1. Identidade e escopo
2. Arquitetura conceitual
3. Atributos e fórmulas
4. Ataques e habilidades passivas
5. Níveis e evolução
6. Controles, movimento e câmera
7. Arena e distribuição de jogadores
8. Pokémon pilares e vitória
9. Pokémon selvagens, captura e IV
10. Exército, comandante e levas
11. Efeitos de Pokémon, terreno e clima
12. Experiência e economia
13. Itens e loja
14. Morte, renascimento e base
15. Visão e comunicação
16. Interface e direção visual
17. Pokémon e conteúdo inicial
18. Multiplayer, IA e arquitetura técnica
19. Etapas de implementação e critérios funcionais
20. Decisões consolidadas e verificação
21. Referências aos recursos PMD
22. Física, combate e casos-limite
23. Mapa lógico, terreno e visão
24. Efeitos, clima e imunidades
25. Conteúdo jogável e árvores de ataques
26. Pilares, lendários e selvagens
27. Exército, economia e fluxo da partida
28. Catálogo completo de itens
29. Interface, arte e áudio
30. IA, rede e operação
31. Critérios de aceite e calibração
32. Fluxo fechado de partida, fila e draft
33. Pipeline de sprites e cenário PMD

---

## 1. Identidade e escopo

O jogo é um MOBA 2D de Pokémon para navegador, inicialmente destinado a computadores. Duas equipes de seis jogadores disputam uma guerra entre Pokémon em uma arena oval com três rotas e duas regiões de selva. O objetivo é derrotar os sete Pokémon pilares da equipe adversária.

Não existem torres, inibidores ou outras estruturas atacáveis. Os Pokémon pilares substituem essas funções. Os selvagens derrotados são capturados pela equipe e podem ser enviados às rotas como tropas em levas, sob administração de um comandante.

O combate é em tempo real, com movimentação WASD independente da mira do mouse. Todo Pokémon possui quatro ataques ativos e uma habilidade passiva. Os jogáveis evoluem seus ataques por árvores de escolhas e aprimoram seus atributos até o nível 20. Os itens são complementares, não o centro das builds.

| Característica | Definição |
|---|---|
| Plataforma | Navegador desktop |
| Estética | Pixel art 2D baseada nos recursos PMD |
| Partida | 6 contra 6; vagas podem ser preenchidas por bots |
| Duração desejada | 25–35 minutos |
| Mapa | Oval, horizontal, três rotas e duas selvas |
| Objetivo | Derrotar os sete pilares inimigos |
| Nível máximo dos jogáveis | 20 |
| Ataques por Pokémon | 4 |
| Habilidade passiva | 1; não possui níveis próprios |
| Tropas | Duas gratuitas por rota por leva, mais capturadas selecionadas |
| Intervalo entre levas | 20 segundos |
| Colisão entre Pokémon | Empurrão entre todos, com massa por espécie e hitbox conforme o porte |
| Clima e terreno | Sistemas de efeitos com regras próprias |
| Inventário de itens | 4 equipados e 2 de reserva |
| Modo inicial | Jogar: fila pública ou partida local automática com 11 bots |
| Multiplayer | Servidor autoritativo no LeonServidor; cliente estático independente e motor local em Worker |

### Princípios de design

- Pokémon, ataques e controladores são elementos independentes e reutilizáveis.
- O resultado da batalha deve depender principalmente de execução, decisões, posicionamento e estratégia; fraquezas elementais são relevantes, mas moderadas.
- A captura e administração do exército devem influenciar diretamente a pressão nas rotas.
- As evoluções de espécie são exclusivamente visuais; as evoluções de ataques definem a especialização mecânica.
- A lógica de combate não depende da renderização ou da disponibilidade de uma animação.
- Todos os parâmetros de balanceamento devem ser editáveis por dados, sem reescrever o motor.
- Não implementar ideias opcionais fora do escopo desta revisão.

---

## 2. Arquitetura conceitual

### 2.1 Pokémon, ataque e controlador

```mermaid
flowchart TD
    H[Controlador humano] --> CMD[Comandos]
    AI[Controlador de bot jogável] --> CMD
    N[Comportamento nativo de não jogável] --> CMD
    CMD --> P[Instância de Pokémon]
    P --> ST[Atributos e estado]
    P --> AT[Quatro instâncias de ataques]
    P --> AB[Uma habilidade passiva]
    AT --> EXEC[Executores de ataques]
    AB --> EVT[Eventos e modificadores]
    EXEC --> SIM[Motor de combate e efeitos]
    EVT --> SIM
```

| Componente | Responsabilidade |
|---|---|
| Definição de Pokémon | Espécie, tipos, atributos, crescimento, quatro ataques, passiva, sprites, hitbox, perfil de comportamento |
| Instância de Pokémon | ID, equipe, posição, direção, vida e energia atuais, nível, efeitos, ataques e estado de combate |
| Definição de ataque | Identidade reutilizável, parâmetros, regras, executores e árvore de evolução |
| Instância de ataque | Usuário, estágio escolhido, cooldown, cargas, estado de execução |
| Habilidade passiva | Gatilhos, modificadores, reações, acúmulos e cooldown interno, se houver |
| Controlador humano | Converte teclado e mouse em comandos de jogo |
| Controlador IA | Decide comandos de um Pokémon jogável controlado por bot |
| Comportamento nativo | Regras autônomas de selvagens, tropas, pilares e invocados |
| Efeito | Modificadores temporários, estados, alterações ambientais e seus ciclos de vida |
| Partida | Tempo, times, pilares, XP, economia, levas, captura e vitória |
| Comandante | Administração da reserva e seleção das tropas de cada leva; não pilota as tropas |

Uma definição de ataque não deve carregar estado mutável compartilhado entre usuários. Cada Pokémon tem sua instância independente. A definição de Flamethrower, por exemplo, pode ser compartilhada entre Charmander e Growlithe sem compartilhar cooldown, energia, escolhas ou estado.

### 2.2 Classificação dos Pokémon

Existem exatamente duas classes fundamentais:

- **Jogáveis:** controlados por um jogador humano ou por IA. Um bot jogável é considerado jogável para todas as regras de combate, independentemente do controlador.
- **Não jogáveis:** comportamento autônomo integrado à sua função; não recebem controle direto de um jogador.

Subcategorias dos não jogáveis: selvagens, tropas gratuitas, tropas capturadas, pilares e invocados (quando um ataque os criar). Todos compartilham a mesma base de atributos, quatro ataques e uma passiva. Não é necessário que o comportamento utilize todos os quatro ataques em todas as situações; podem existir ataques simples ou utilitários.

A captura gera uma unidade de tropa a partir da espécie selvagem. Ao ser enviada, ela pertence à equipe e não continua classificada como selvagem.

Não há classe de estrutura atacável. O cenário pode conter decoração e áreas de base, mas não elementos estruturais que substituam pilares em combate.

### 2.3 Eventos e regras compartilhadas

O motor deve centralizar eventos como início/comprometimento/fim de ataque, acerto, dano causado e recebido, cura, escudo, morte, captura, aplicação/expiração de efeito, mudança de nível, aprimoramento, compra, entrada/saída de terreno e mudança de clima. Passivas e ataques podem reagir a eventos de maneira configurável, evitando duplicação de lógica e ciclos infinitos de reações.

---

## 3. Atributos e fórmulas

### 3.1 Lista definitiva de atributos

São **16 atributos universais**: os 15 restantes após a remoção de dano a estruturas, com AM renomeado para AS, mais Tenacidade.

| Sigla | Nome | Unidade / regra |
|---|---|---|
| Atk | Ataque físico | Pontos |
| SpA | Ataque especial | Pontos |
| Vida | Vida máxima | Pontos |
| Def | Defesa física | Pontos |
| SpD | Defesa especial | Pontos |
| Vel | Velocidade de movimento | Unidades de mundo/s |
| HVl | Velocidade de ataque | Pontos de aceleração de ataques |
| Vamp | Vampirismo | Percentual de dano convertido em cura; sem teto geral |
| Per | Perfuração | Pontos absolutos de defesa ignorada; não é percentual; sem teto geral |
| Reg | Regeneração de vida | Pontos de vida/s |
| Ene | Energia máxima | Pontos |
| ERe | Regeneração de energia | Pontos de energia/s |
| Amp | Amplificação | Percentual de aumento geral de dano |
| Dur | Durabilidade | Percentual de redução geral de dano recebido; teto de 90% |
| AS | Aumento de dano a selvagens | Percentual de dano adicional contra Pokémon selvagens |
| Ten | Tenacidade | Resistência aos efeitos prejudiciais; percentual |

**AS substitui AM.** Não existe mais o antigo AS de dano a estruturas. Nesta consolidação, AS se aplica apenas a Pokémon classificados como selvagens, e não a tropas capturadas, gratuitas, invocadas, pilares ou jogadores. Essa é a regra definitiva desta versão.

Vida atual, energia atual, XP, ouro, nível, posição e cooldowns são estados, não atributos universais adicionais. IV é exclusivo das unidades selvagens capturadas.

Valores percentuais são armazenados internamente em frações decimais (20% = 0,20). Per, Def, SpD e HVl são armazenados em pontos. Manter precisão nos cálculos e arredondar apenas na apresentação.

### 3.2 Dano bruto

Para cada instância de dano:

```text
D_bruto = max(0, B + a × Atk + b × SpA + termos_especiais)
```

- `B`: dano fixo do ataque.
- `a`, `b`: escalonamentos definidos pelo ataque.
- `termos_especiais`: coeficientes opcionais sobre vida máxima, atual ou perdida do usuário ou do alvo, quando explicitamente definidos.

| Exemplo ilustrativo | Dano bruto |
|---|---|
| Scratch | 20 + 1,00 × Atk |
| Ember | 35 + 0,80 × SpA |
| Dragon Claw | 50 + 1,30 × Atk |
| Aura Sphere | 40 + 0,30 × Atk + 0,90 × SpA |
| Explosion | 300 + 1,50 × Atk |
| Sonic Boom | 100 fixo |

A categoria de dano é independente do escalonamento. Um dano especial pode utilizar Atk, por exemplo. Um ataque pode gerar múltiplas instâncias de dano com categorias, tipos e momentos de execução distintos.

### 3.3 Defesa e perfuração por pontos

Para dano físico, usar Def do alvo. Para dano especial, usar SpD.

```text
D_efetiva = max(0, Defesa_do_alvo − Per_do_atacante)
M_defesa = 100 / (100 + D_efetiva)
Redução_defesa = D_efetiva / (100 + D_efetiva)
```

Per ignora pontos diretamente, nunca uma porcentagem. Não possui teto universal; perfuração excedente não transforma defesa em vulnerabilidade nem gera dano adicional por si só.

| Defesa original | Per | Defesa efetiva | Dano após defesa (bruto 100) |
|---:|---:|---:|---:|
| 100 | 0 | 100 | 50,00 |
| 100 | 20 | 80 | 55,56 |
| 100 | 40 | 60 | 62,50 |
| 100 | 70 | 30 | 76,92 |
| 100 | 100 | 0 | 100,00 |
| 100 | 150 | 0 | 100,00 |

Sem Per, 25 de defesa reduz 20% do dano; 50 reduz 33,33%; 100 reduz 50%; 200 reduz 66,67%; 300 reduz 75%; 400 reduz 80%.

### 3.4 Amplificação, Durabilidade e AS

```text
M_amp = 1 + Amp_do_atacante
M_dur = 1 − Dur_do_alvo
M_AS  = 1 + AS_do_atacante, se o alvo for selvagem
M_AS  = 1, caso contrário
```

Esses multiplicadores são independentes. Dur possui teto de 90% (não de 60%). A vulnerabilidade pode reduzir Dur abaixo de zero até o limite inicial indicado na seção de limites. A amplificação pode ser negativa em razão de efeitos de fraqueza.

Exemplo: 20% de Amp e 30% de AS resultam em `1,20 × 1,30 = 1,56` contra um selvagem, antes das demais reduções.

### 3.5 Fraquezas e resistências

Utilizar os 18 tipos Pokémon e a tabela tradicional de interações como referência, com multiplicadores próprios deste MOBA. A relação é entre o tipo do ataque e os tipos do alvo, não simplesmente entre os tipos das duas espécies.

| Interação | Multiplicador |
|---|---:|
| Fraqueza dupla | 1,40 |
| Fraqueza simples | 1,20 |
| Neutro | 1,00 |
| Resistência simples | 1/1,20 ≈ 0,8333 |
| Resistência dupla | 1/1,40 ≈ 0,7143 |
| Imunidade tradicional | Resistência forte, sem dano zero |

Para cada tipo defensor, obter o fator simples: fraqueza 1,20; neutro 1; resistência 1/1,20; imunidade 1/1,40. Para um Pokémon de dois tipos, multiplicar os fatores individuais e limitar o resultado ao intervalo `[1/1,40; 1,40]`. Uma fraqueza e uma resistência simples se anulam. Uma imunidade tradicional pode ser parcialmente compensada pelo outro tipo segundo essa regra.

Não existe bônus STAB universal. Ataques de tipos próprios já são balanceados individualmente. O limite de +40% refere-se à efetividade elemental comparada ao dano neutro, não a todos os multiplicadores combinados. Entre os dois extremos da efetividade, a razão é 1,96; essa consequência foi indicada antes da aprovação das fórmulas.

### 3.5.1 Matriz elemental explícita

Cada linha lista os tipos defensores aos quais o tipo do ataque é forte (+20%), resistido (÷1,20) ou tradicionalmente imune (÷1,40). Tipos não listados são neutros. Contra dois tipos, multiplicar e limitar conforme seção 3.5. Não aplicar multiplicadores oficiais de 0, 2 ou 4 diretamente. Esta tabela fixa a regra, sem consulta externa durante a partida.

| Ataque | Forte | Resistido | Imunidade tradicional |
|---|---|---|---|
| Normal | — | Pedra, Aço | Fantasma |
| Fogo | Grama, Gelo, Inseto, Aço | Fogo, Água, Pedra, Dragão | — |
| Água | Fogo, Terra, Pedra | Água, Grama, Dragão | — |
| Elétrico | Água, Voador | Elétrico, Grama, Dragão | Terra |
| Grama | Água, Terra, Pedra | Fogo, Grama, Veneno, Voador, Inseto, Dragão, Aço | — |
| Gelo | Grama, Terra, Voador, Dragão | Fogo, Água, Gelo, Aço | — |
| Lutador | Normal, Gelo, Pedra, Sombrio, Aço | Veneno, Voador, Psíquico, Inseto, Fada | Fantasma |
| Veneno | Grama, Fada | Veneno, Terra, Pedra, Fantasma | Aço |
| Terra | Fogo, Elétrico, Veneno, Pedra, Aço | Grama, Inseto | Voador |
| Voador | Grama, Lutador, Inseto | Elétrico, Pedra, Aço | — |
| Psíquico | Lutador, Veneno | Psíquico, Aço | Sombrio |
| Inseto | Grama, Psíquico, Sombrio | Fogo, Lutador, Veneno, Voador, Fantasma, Aço, Fada | — |
| Pedra | Fogo, Gelo, Voador, Inseto | Lutador, Terra, Aço | — |
| Fantasma | Psíquico, Fantasma | Sombrio | Normal |
| Dragão | Dragão | Aço | Fada |
| Sombrio | Psíquico, Fantasma | Lutador, Sombrio, Fada | — |
| Aço | Gelo, Pedra, Fada | Fogo, Água, Elétrico, Aço | — |
| Fada | Lutador, Dragão, Sombrio | Fogo, Veneno, Aço | — |

### 3.6 Fórmula completa de dano

```text
D_físico = D_bruto × M_tipo × M_amp × M_AS × M_defesa_física
           × M_dur × M_clima × M_terreno × M_contexto

D_especial = D_bruto × M_tipo × M_amp × M_AS × M_defesa_especial
             × M_dur × M_clima × M_terreno × M_contexto

D_verdadeiro = D_bruto × M_amp × M_AS × M_dur
               × M_clima_aplicável × M_terreno_aplicável × M_contexto
```

`M_contexto` representa modificadores explícitos de uma regra ou ataque, como a proteção de um pilar sem tropas atacantes próximas. Não deve repetir modificadores já incorporados aos atributos. Multiplicadores inexistentes valem 1.

| Dano | Def/SpD e Per | Tipos | Dur | Amp | AS (selvagem) |
|---|---|---|---|---|---|
| Físico | Def após Per | Sim | Sim | Sim | Sim |
| Especial | SpD após Per | Sim | Sim | Sim | Sim |
| Verdadeiro | Ignora ambas | Não | **Sim** | Sim | Sim |

**Dano verdadeiro não ignora Dur.** Ignora apenas Def, SpD, Per e efetividade elemental. Modificadores ambientais de tipo não se aplicam automaticamente a dano verdadeiro sem tipo; modificadores gerais explicitamente aplicáveis continuam válidos.

Exemplo: ataque de 130 de dano bruto, alvo neutro, 60 de Def, 20 de Per, 10% de Amp e 10% de Dur:

```text
D_efetiva = 60 − 20 = 40
D_físico = 130 × 1,10 × 100/140 × 0,90 ≈ 91,93
D_verdadeiro = 130 × 1,10 × 0,90 = 128,70
```

Aplicação ao alvo, em ordem:

1. Verificar alvo válido, equipe, regras do ataque e invulnerabilidade.
2. Calcular dano bruto e os modificadores aplicáveis.
3. Aplicar defesa efetiva, Dur e demais modificadores previstos na fórmula.
4. Aplicar absorção por escudos compatíveis.
5. Descontar da vida o dano não absorvido, limitado à vida restante.
6. Emitir eventos de dano, vampirismo, reação e morte, sem conceder recompensas em duplicidade.

Não há mínimo universal obrigatório de 1 de dano. Escudos e invulnerabilidade podem impedir perda de vida.

### 3.7 HVl — aceleração de ataques

```text
CD_final = CD_base / (1 + k × HVl/100)
```

`k` é a sensibilidade individual do ataque ao HVl. Exemplos: `1` para ataque repetível, `0,5` para ataque menos sensível, `0` para um ataque que não deve ser acelerado.

| HVl (k = 1) | Cooldown base 10 s | Cooldown base 1 s |
|---:|---:|---:|
| 0 | 10,00 s | 1,00 s |
| 25 | 8,00 s | 0,80 s |
| 50 | 6,67 s | 0,67 s |
| 100 | 5,00 s | 0,50 s |
| 150 | 4,00 s | 0,40 s |
| 200 | 3,33 s | 0,33 s |

HVl reduz o intervalo dos ataques, não necessariamente o tempo de preparação, duração, animação ou recuperação. Esses parâmetros são independentes e podem ter sensibilidade específica quando definida pelo golpe. Não permitir ciclos de execução infinitos no mesmo passo da simulação; CD mínimo 0,15 s.

### 3.8 Vamp — vampirismo

```text
Cura_vamp = dano_que_retirou_vida × Vamp × K_vamp
```

O Vamp **não tem teto geral**. Pode ultrapassar 100% se os modificadores permitirem. A cura efetiva não excede a vida que falta ao usuário. Dano absorvido por escudos e dano excedente após a morte não geram cura.

| Origem | Coeficiente de eficiência |
|---|---:|
| Alvo único | 1,00 |
| Área | 1/3 por alvo |
| Dano periódico | 1/3 |
| Contra selvagem | 1,00 do coeficiente normal |
| Contra pilar | 0,50 do coeficiente normal |
| Dano refletido | 0 |

Para dano simultaneamente periódico e em área, usar apenas o menor dos dois coeficientes gerais (1/3), e multiplicar pelo coeficiente do alvo, se aplicável. A ferida grave reduz a cura recebida, inclusive por Vamp. Ataques podem definir sua eficiência de vampirismo quando necessário.

### 3.9 Regeneração, energia e custo de ataques

```text
Vida_atual(t + dt) = min(Vida_max, Vida_atual(t) + Reg × dt)
Ene_atual(t + dt)  = min(Ene_max, Ene_atual(t) + ERe × dt)
```

Aplicar somente a entidades vivas, respeitando regras especiais de pilares e modificadores de cura. Reg e ERe são contínuos, medidos por segundo de simulação.

Ataques verificam energia suficiente no comprometimento. Podem ter custo fixo, por segundo, percentual da energia máxima/atual ou nenhum custo, conforme configuração. Mouse 1 é normalmente gratuito ou muito barato. A definição de um ataque pode prever exceções.

### 3.10 Cura e escudos

```text
Cura_bruta = B + a × Atk + b × SpA + c × Vida_max
Cura_efetiva = min(Vida_faltante, max(0, Cura_bruta × M_cura_recebida))
Escudo_bruto = max(0, B + a × Atk + b × SpA + c × Vida_max)
```

O ataque define se Vida_max é do usuário ou do alvo. Amp não aumenta cura automaticamente. Def, SpD, tipos e Dur não reduzem curas. Escudos absorvem dano após as reduções defensivas; possuem duração, categoria e regra de acúmulo configuráveis.

### 3.11 Crescimento de atributos

```text
A_base(L) = A_nível_1 + G × (L − 1)
A_final   = (A_base + soma_bônus_fixos) × (1 + soma_bônus_percentuais)
```

Os bônus percentuais da segunda fórmula são modificadores relativos, diferentes dos atributos que já são percentuais. Para Vamp, Per (pontos), AS, Dur e similares, respeitar suas unidades: pontos de Per somam diretamente; bônus de 5% de Vamp somam 5 pontos percentuais de Vamp. Aplicar limites após composição.

| Atributo ilustrativo | Nível 1 | Crescimento por nível | Nível 10 | Nível 20 |
|---|---:|---:|---:|---:|
| Vida | 600 | 65 | 1.185 | 1.835 |
| Atk | 55 | 4 | 91 | 131 |
| SpA | 30 | 2 | 48 | 68 |
| Def | 25 | 2 | 43 | 63 |
| SpD | 20 | 1,5 | 33,5 | 48,5 |
| Ene | 100 | 5 | 145 | 195 |
| Reg | 2 | 0,1 | 2,9 | 3,9 |

Vel, HVl, Vamp, Per, Amp, Dur, AS e Ten não precisam crescer por nível; cada espécie define seus crescimentos, com zero como padrão para atributos sem progressão natural.

Quando Vida_max ou Ene_max mudar por itens, nível ou efeitos, preservar a proporção atual. Se energia máxima anterior for zero, tratar a transição explicitamente sem divisão por zero. Pilares seguem também a regra especial de segmentos.

### 3.12 Tenacidade (Ten) — novo atributo

A existência de Tenacidade foi aprovada; a fórmula e o escopo abaixo são adotados nesta revisão.

```text
Ten_efetiva = clamp(Ten, 0, 0,80)
Duração_CC_final = Duração_CC_base × (1 − Ten_efetiva)
Intensidade_debilitação_final = Intensidade_base × (1 − Ten_efetiva)
```

- Ten é percentual, com teto de 80%.
- Controles incapacitantes (atordoamento, sono, congelamento, enraizamento etc.) têm duração reduzida, não intensidade.
- Debilitações graduais (lentidão, fraqueza, ferida grave, redução de atributos etc.) têm intensidade reduzida; duração preservada por padrão.
- Não reduzir intensidade e duração simultaneamente por padrão, para evitar dupla mitigação do mesmo efeito.
- Dano periódico bruto não é reduzido por Ten; segue a fórmula de dano. Buffs, curas e efeitos benéficos não são reduzidos.
- Repulsão/atração, efeitos ambientais persistentes e efeitos especiais só recebem mitigação de Ten quando a definição explicitamente permitir.
- Ten se combina com a resistência temporária a controles consecutivos por multiplicação, não soma.

Exemplo: 30% de Ten reduz um atordoamento de 2 s para 1,4 s e uma lentidão de 40% para 28% da velocidade base afetada.

### 3.13 Limites e unidades

| Atributo | Mínimo inicial | Máximo inicial |
|---|---:|---|
| Atk / SpA | 0 | Sem teto fixo |
| Vida máxima | 1 | Sem teto fixo |
| Def / SpD | 0 | Sem teto fixo |
| Vel | 0 | 300 unidades/s |
| HVl | 0 | 200 |
| Vamp | 0% | Sem teto geral |
| Per | 0 pontos | Sem teto geral |
| Reg / ERe | 0 | Sem teto fixo |
| Ene | 0 | Sem teto fixo |
| Amp | −90% | Sem teto fixo |
| Dur | −50% | **90%** |
| AS | 0% | Sem teto fixo |
| Ten | 0% | 80% |

Os limites devem estar centralizados. Modificadores de imunidade são estados explícitos, não Dur acima de 90%.

---
## 4. Ataques e habilidades passivas

### 4.1 Estrutura dos ataques

Cada Pokémon possui exatamente quatro ataques ativos e uma passiva. Mouse 1 normalmente corresponde ao ataque mais repetível, mas faz parte dos quatro ataques evolutivos; não há um quinto ataque básico universal. Nem todo ataque precisa causar dano.

Os ataques são definidos independentemente dos Pokémon e possuem propriedades organizadas em um esquema de dados. Campos não relevantes para um ataque podem ser omitidos ou receber valor padrão.

| Grupo | Propriedades possíveis |
|---|---|
| Identidade | ID, nome, descrição, tipo elemental, estágio, ícone |
| Dano | Categoria, dano base, escalonamentos, quantidade de acertos, coeficientes especiais |
| Tempo | Cooldown, sensibilidade ao HVl, preparação, execução, recuperação, duração, intervalo de ticks |
| Energia | Custo, modalidade de cobrança, regras de reembolso |
| Mira | Instantânea, direção, posição, alvo, área, carregamento, reativação |
| Geometria | Alcance, raio, largura, ângulo, hitbox, ponto de origem |
| Projétil | Velocidade, tempo de vida, bloqueio por parede, perfuração de alvos, máximo de alvos |
| Cargas | Quantidade máxima, tempo de recuperação, comportamento de uso |
| Alvos | Inimigo, aliado, usuário, selvagem, pilar, tropa, chão, categorias permitidas |
| Execução | Movimento permitido, direção fixada ou livre, possibilidade de cancelar, interrupção, coexistência com outros ataques |
| Efeitos | Buffs, debuffs, cura, escudo, deslocamento, terreno, clima, invocação |
| Apresentação | Animação, VFX, som, sinalização, indicadores de alcance |
| Progressão | Caminhos de evolução, requisitos de nível e modificadores de maestria |

O contexto de uso inclui usuário, equipe, ataque e estágio, posição de origem, posição do cursor no mundo, direção, alvo opcional, intensidade ou tempo de carregamento, instante de ativação e demais parâmetros validados pelo motor.

### 4.2 Executores reutilizáveis

O motor suporta executores genéricos para projéteis, cones, círculos, explosões, raios, investidas, zonas persistentes, ataques direcionados, curas, escudos, teletransportes, invocações, armadilhas, ataques canalizados, carregáveis, reativáveis, de múltiplas etapas e com múltiplas cargas.

Um ataque complexo pode combinar executores, efeitos e reações a eventos, com extensões específicas quando a composição genérica não for suficiente. Não criar uma classe inteira separada para cada golpe quando a definição em dados resolver o problema.

### 4.3 Regras de uso e acerto

- Sem fogo amigo. Ataques de utilidade podem afetar aliados; autodano explícito de um golpe não constitui fogo amigo. Ataques ofensivos afetam inimigos e, quando permitido, selvagens neutros. Ataques utilitários podem selecionar aliados e/ou o próprio usuário.
- Todos os Pokémon colidem por empurrão. O porte influencia a hitbox de acerto e a massa influencia o deslocamento físico.
- Projéteis podem parar no primeiro alvo, atravessar múltiplos alvos, ignorar certas categorias ou parar em paredes, conforme o ataque.
- Cada ataque controla quantas vezes pode acertar o mesmo alvo, máximo de alvos e intervalo entre acertos. Não acertar uma entidade a cada frame sem que o ataque tenha essa intenção.
- Segurar o botão, repetir automaticamente, continuar andando, fixar a direção, carregar, cancelar e combinar ataques são propriedades configuráveis por golpe.
- Receber dano não interrompe ataques automaticamente, salvo quando o ataque for vulnerável a interrupção ou o usuário sofrer um controle que a determine.
- Antes do comprometimento, um cancelamento permitido não consome energia ou cooldown. Após o comprometimento, não há reembolso por padrão.
- Cooldown começa no comprometimento, salvo ataques cujo início seja configurado para o término da execução.
- Não há atributo universal de crítico nem rolagem de crítico padrão. Ataques específicos podem ter condições de crítico, como acertar determinada área ou ângulo.
- Um duelo equilibrado inicial deve durar aproximadamente 8–15 s se ambos acertarem boa parte dos golpes. Tanques devem durar mais. Trata-se de meta de balanceamento, não regra rígida.

### 4.4 Habilidade passiva

Todo Pokémon possui uma única habilidade passiva, que não recebe pontos de aprimoramento. Pode reagir a eventos, modificar atributos, aplicar efeitos, alterar comportamento de ataques, possuir acúmulos e cooldown interno ou escalar com nível e atributos quando definido. Jogáveis, selvagens, tropas e pilares podem compartilhar definições de passiva.

---

## 5. Níveis e evolução

### 5.1 Experiência e curva de nível

O jogável inicia no nível 1 e possui quatro ataques básicos e uma passiva disponíveis. Cada subida de nível até 20 gera um ponto de progressão de ataque. A passiva não sobe de estágio.

```text
XP_para_próximo(L) = 100 + 20 × (L − 1), para 1 ≤ L < 20
XP_acumulado(L) = 100 × (L − 1) + 10 × (L − 1) × (L − 2)
```

| Nível | XP acumulado | Nível | XP acumulado |
|---:|---:|---:|---:|
| 1 | 0 | 11 | 1.900 |
| 2 | 100 | 12 | 2.200 |
| 3 | 220 | 13 | 2.520 |
| 4 | 360 | 14 | 2.860 |
| 5 | 520 | 15 | 3.220 |
| 6 | 700 | 16 | 3.600 |
| 7 | 900 | 17 | 4.000 |
| 8 | 1.120 | 18 | 4.420 |
| 9 | 1.360 | 19 | 4.860 |
| 10 | 1.620 | 20 | 5.320 |

Experiência excedente não cria novos níveis nem pontos após o 20.

### 5.2 Árvore de evolução de cada ataque

| Estágio | Nome | Escolha | Nível mínimo do Pokémon |
|---:|---|---|---:|
| 1 | Básico | Inicial | 1 |
| 2 | Avançado | A ou B | 2 |
| 3 | Variação do avançado | Duas opções por caminho anterior | 6 |
| 4 | Variação mínima | Duas opções por caminho anterior | 10 |
| 5 | Upgrade final | Aprimoramento automático do caminho, sem bifurcação | 14 |
| 6 | Maestria | Melhoria adicional de um ataque já maximizado | 18 |

```text
Básico (1)
  ├─ Avançado A
  │   ├─ Variação A1
  │   │   ├─ Refinamento A1a → upgrade final
  │   │   └─ Refinamento A1b → upgrade final
  │   └─ Variação A2 → dois refinamentos → respectivos upgrades finais
  └─ Avançado B → duas variações → quatro refinamentos → upgrades finais
```

São três bifurcações binárias por ataque, oito caminhos finais e 23 nós de definição na árvore até o estágio 5 (1 + 2 + 4 + 8 + 8). As quatro árvores independentes admitem 4.096 combinações de caminhos finais, antes da maestria.

Os níveis 2–17 concedem 16 pontos de aprimoramento, quatro por ataque para maximizar todos. Níveis 18–20 concedem três pontos de maestria. Cada ataque pode receber no máximo uma maestria; ao final, três ataques possuem maestria e um não.

Os pontos de aprimoramento não gastos podem ser guardados. Os pontos de maestria são uma categoria distinta e só podem ser usados em ataques já no estágio 5. A maestria altera um parâmetro predefinido daquele caminho, como dano, custo, alcance ou duração, sem abrir uma nova bifurcação.

- As escolhas são permanentes naquela partida.
- Os requisitos mínimos impedem maximizar um ataque cedo demais.
- Aprimoramentos devem preservar a identidade do ataque, permitir trade-offs e evitar uma opção estritamente superior em todos os contextos.
- O jogador escolhe os aprimoramentos por indicadores no HUD, sem pausar a partida.
- Aprimorar um ataque não reseta seu cooldown. Preservar a proporção restante: `CD_restante_novo = CD_novo × clamp(CD_restante_antigo / CD_antigo, 0, 1)`; tratar cooldown zero explicitamente.
- Execuções já comprometidas devem terminar com os parâmetros da versão usada, sem alterações retroativas causadas por aprimoramentos.

### 5.3 Evolução de espécie

Evoluções físicas são exclusivamente visuais, independentes da evolução de ataques. O crescimento de atributos acontece normalmente por nível, sem bônus automático por evoluir.

- Linhas de três estágios: níveis 6 e 12.
- Linhas de dois estágios: nível 9.
- Espécies sem evolução: não possuem penalidade por isso.
- Níveis de evolução podem ser configurados por espécie.
- Atualizar sprite, nome, retrato e animações sem alterar automaticamente a hitbox, a build, cooldowns, passiva ou atributos.
- Preservar os tipos de combate, a massa e o porte lógico da linha durante a evolução visual. O ganho normal de nível continua independente da troca de aparência.

Não implementar escolhas de evoluções alternativas nesta versão, pois faziam parte das ideias opcionais.

---

## 6. Controles, movimento e câmera

| Entrada | Função |
|---|---|
| W / A / S / D | Mover em 360°; normalizar diagonais |
| Mouse | Mira pela posição do cursor no mundo |
| Mouse 1 | Ataque 1 |
| Mouse 2 | Ataque 2 |
| Shift | Ataque 3 |
| E | Ataque 4 |
| P | Loja e painel detalhado |
| B | Retorno à base |
| TAB | Placar |
| ESC | Cancelar ataque, quando permitido; fechar interfaces conforme contexto |
| C | Painel lateral do comandante |
| Scroll | Zoom dentro de limites comuns a todos |

- Movimentação contínua, não restrita aos quadrados do mapa.
- Sprites PMD com oito direções, escolhidas a partir da direção de movimento ou de ataque conforme estado.
- Mira independente do deslocamento. Não obrigar o jogador a andar na direção da mira.
- Câmera acompanha suavemente o Pokémon e pode se deslocar ligeiramente na direção do cursor.
- Paredes e tiles sólidos bloqueiam movimento. Aliados, inimigos, selvagens, tropas e pilares colidem entre si. O empurrão também respeita paredes.
- Cada espécie tem massa configurável. Em contato, a unidade de maior massa desloca a de menor massa com mais facilidade. O tamanho lógico determina a hitbox de combate. Animações não alteram esse tamanho. Massa é uma propriedade física separada dos 16 atributos.
- Atacar andando ou parado depende da configuração de cada ataque.
- Suprimir o menu de contexto do navegador durante a partida para permitir Mouse 2.
- Interfaces abertas não pausam a simulação; cliques na UI não devem disparar ataques no mundo.

---

## 7. Arena e distribuição de jogadores

O mapa é fixo, oval e horizontal. As bases ficam à esquerda e à direita, com acesso simétrico aos objetivos. O Mid é a rota mais curta e mais larga. As laterais contornam as duas selvas.

| Região, de cima para baixo | Bioma e função |
|---|---|
| Top | Neve e gelo, com área de encontro lendário |
| Selva superior | Deserto entre Top e Mid |
| Mid | Ambiente metálico com arena central ampla e ponto fixo de surgimento de selvagens fortes e lendários |
| Selva inferior | Floresta com uma região de floresta assombrada |
| Bot | Praia e água, com área de encontro lendário |

O bioma de cada rota define suas tropas gratuitas. Espécies podem ter pequenas imunidades de terreno, configuradas individualmente. O centro continua oferecendo selvagens fortes entre eventos lendários.

```text
                       TOP — rota superior
               ┌───────────────────────────────┐
               │        SELVA SUPERIOR         │
 BASE AZUL ────┼──────────── MID ───────────────┼──── BASE VERMELHA
               │        SELVA INFERIOR         │
               └───────────────────────────────┘
                       BOT — rota inferior
```

| Função/posição | Jogadores por equipe |
|---|---:|
| Top | 1 |
| Mid | 2 |
| Bot | 1 |
| Selva superior | 1 |
| Selva inferior | 1 |
| Total | 6 |

Um dos dois jogadores da selva acumula a função de comandante. O outro é caçador tradicional. Não existe sétimo jogador dedicado exclusivamente ao exército. A função é atribuída antes da partida e pode ser trocada com um bot durante a breve etapa de funções (seção 32), mas não limita a circulação pela arena.

A arena é montada com tiles do PMD, com propriedades separadas de aparência, passabilidade e efeitos de terreno. A escala inicial deve permitir que um Pokémon de Vel padrão atravesse a rota central de base a base em aproximadamente 40 s. As dimensões e a construção lógica estão na seção 23; o acabamento artístico não altera a geometria.

As três rotas têm conexões navegáveis com as selvas, obstáculos, arbustos e zonas climáticas. As tropas fazem desvios locais, respeitam colisões e usam as conexões para migrar após a conquista de uma rota.

---

## 8. Pokémon pilares e vitória

### 8.1 Organização

Cada equipe possui sete pilares ao longo da partida: dois por rota e um último na base. No início aparecem somente os três primeiros pilares, um por rota. O segundo pilar de uma rota surge exclusivamente depois que o primeiro dessa rota for derrotado. O sétimo pilar aparece somente depois da derrota dos seis anteriores da equipe.

### 8.1.1 Draft e distribuição secreta

1. Cada equipe define um comandante na etapa de funções. Os comandantes escolhem primeiro seus próprios personagens, com os tempos e automações da seção 32.
2. Os dois comandantes dividem os 14 pilares em draft serpentina. Enquanto isso, os outros dez jogadores escolhem seus personagens.
3. A e B representam a primeira e a segunda equipe a escolher. A sequência é **A · BB · AA · BB · AA · BB · AA · B**. Cada escolha retira a espécie da lista comum. Cada equipe termina com sete pilares distintos.
4. Cada comandante distribui secretamente seus sete pilares entre Top 1 e 2, Mid 1 e 2, Bot 1 e 2 e base. Qualquer espécie ocupa qualquer posição. O adversário descobre cada correspondência ao encontrar aquele pilar pela visão da equipe.

| Grupo | Espécies | Total |
|---|---|---:|
| Regis | Regirock, Regice, Registeel, Regieleki, Regidrago, Regigigas | 6 |
| Tapus | Tapu Koko, Tapu Lele, Tapu Bulu, Tapu Fini | 4 |
| Tesouros da Ruína | Wo-Chien, Chien-Pao, Ting-Lu, Chi-Yu | 4 |

A posição aplica multiplicadores de atributos configuráveis. Para a vida, aplicar o ajuste da posição uma única vez na referência antes de calcular os três segmentos. **Pilares nunca são capturáveis.**
Todos os pilares possuem quatro ataques, uma passiva e os atributos universais. A aparição de um novo pilar é acompanhada de animação; o segundo surge em sua própria posição após aproximadamente 5 s. Não renascem após derrota.

O pilar tem território limitado: pode lutar, movimentar-se e perseguir inimigos dentro de sua área, retornando quando eles escapam. Não abandona permanentemente sua posição estratégica.

Jogadores podem atacar pilares sem tropas, mas o pilar recebe 50% menos dano quando nenhuma tropa inimiga estiver próxima dele. Esse modificador é uma regra de contexto, independente de Dur e da categoria de dano. O raio é de 220 unidades entre centros. AS não concede bônus contra pilares, conforme a seção 3.1.

Pilares respeitam fraquezas e resistências elementais e podem possuir Tenacidade elevada ou resistências específicas a efeitos de controle.

### 8.2 Vida triplicada e três barreiras de progresso

**Regra aprovada:** cada pilar tem o triplo da vida de referência de um Pokémon comum e três segmentos de vida. Quando perde um segmento inteiro, nunca pode regenerar esse segmento. A regeneração só pode recuperar o segmento atual ainda não destruído.

A referência `H_ref` é a Vida base no nível 1 da ficha do pilar, multiplicada pelo fator de posição da seção 26.

```text
Vida_max_pilar = 3 × H_ref
Segmentos: [0,H_ref], [H_ref,2H_ref], [2H_ref,3H_ref]
Teto_de_regeneração_inicial = 3 × H_ref

Após qualquer perda de vida, se o pilar estiver vivo:
  teto = min(teto_anterior, H_ref × ceil(Vida_atual / H_ref))

Após 10 s sem sofrer dano:
  Vida_atual = min(teto, Vida_atual + Reg_pilar × dt)
```

O teto é monotonicamente não crescente; é atualizado quando a vida atinge ou cruza uma fronteira. Uma perda grande de vida pode destruir mais de um segmento de uma vez. Não se deve impor invulnerabilidade artificial nas transições. Se Vida_atual chega a zero, o pilar morre permanentemente e nenhuma regeneração é possível.

Exemplo para `H_ref = 1.000`:

| Estado | Vida atual | Teto de regeneração |
|---|---:|---:|
| Pilar intacto | 3.000 | 3.000 |
| Dano parcial no primeiro segmento | 2.400 | 3.000 |
| Primeiro segmento destruído | 2.000 | 2.000 |
| Dano adicional | 1.400 | 2.000 |
| Segundo segmento destruído | 1.000 | 1.000 |
| Dano no último segmento | 350 | 1.000 |
| Derrota | 0 | Não regenera |

A regeneração é pequena e só ocorre após o intervalo sem ataque. Não existe recuperação instantânea por sair do território. Outras formas de cura não podem reabrir segmentos já destruídos. O HUD do pilar mostra os três segmentos, as barreiras vencidas e o progresso permanente. Essas barreiras representam segmentos de vida, não escudos extras.

A taxa de regeneração base é 0,6% de H_ref/s (passiva Vigor acrescenta 2 Vida/s, respeitando o teto). A seção 26 fixa a referência de cada pilar.

### 8.3 Vitória e rotas conquistadas

Quando os dois pilares inimigos de uma rota caem, as tropas aliadas dessa rota tentam migrar para a rota mais próxima com pilares inimigos restantes. Após a conquista das três rotas, o alvo passa a ser o pilar da base adversária. A derrota desse sétimo pilar encerra a partida ao fim do tick de impactos simultâneos; empate técnico se ambos finais caírem no mesmo tick.

Não existem torres, estruturas atacáveis, respawn de pilares, vitória por pontuação ou outras condições alternativas de vitória nesta versão.

---

## 9. Pokémon selvagens, captura e IV

### 9.1 Eventos lendários

Cada região sorteia sem reposição entre seus seis candidatos exclusivos. Os lendários do Mid são consideravelmente mais fortes que os das laterais. A presença de um lendário vivo não adia a chegada de outro. Ambos permanecem disponíveis para combate; posições adicionais seguem a seção 23.

| Região | Lista exclusiva | Minutos de entrada |
|---|---|---|
| Top | Articuno, Moltres, Zapdos, Latios, Latias, Xerneas | 04, 12, 20, 28, 36, 44 |
| Mid | Rayquaza, Palkia, Dialga, Giratina, Groudon, Kyogre | 08, 16, 24, 32, 40, 48 |
| Bot | Entei, Suicune, Raikou, Volcanion, Heatran, Yveltal | 04, 12, 20, 28, 36, 44 |

No minuto 4 surgem dois lendários, um em cada lateral. No minuto 8 surge um no centro. A alternância continua enquanto a partida durar. Cada espécie aparece no máximo uma vez, mesmo se morrer ou for capturada. Esgotadas as listas, os eventos terminam.

A equipe do último golpe ganha a captura se houver vaga. Cada lendário ocupa uma vaga e pode ficar na reserva indefinidamente. Ao ser enviado, segue as regras de tropa. O relógio de ressurgimento dos selvagens comuns não se aplica aos lendários.

### 9.2 Selvagens no mapa

- Inicialmente, 16–20 pontos de surgimento distribuídos pela arena, principalmente nas regiões de selva, com espécies, dificuldades e quantidades configuráveis.
- Todos os selvagens utilizam **o mesmo comportamento universal**: ficam parados na posição de surgimento e atacam um inimigo quando ele chega muito perto. Não patrulham, perseguem, fogem ou possuem perfis de agressividade diferentes.
- Espécies podem possuir ataques, atributos e passivas diferentes; o algoritmo básico de comportamento é o mesmo. Um selvagem seleciona alvos ao alcance definido e para de atacar quando não há alvos elegíveis próximos.
- Selvagens comuns ressurgem entre 45 e 120 s após a derrota, conforme espécie e dificuldade.
- Ficam mais fortes em função do tempo da partida, e não do nível do jogador que os derrota. O nível é registrado na captura; a curva temporal é definida na seção 26.

### 9.3 Captura

A derrota de um selvagem por uma equipe produz automaticamente uma captura para essa equipe, sem Pokébola, probabilidade de sucesso, botão adicional ou minigame. O último golpe determina a equipe capturadora. XP e ouro seguem as regras de compartilhamento.

A unidade capturada entra na reserva coletiva, administrada pelo comandante, independentemente de quem a capturou. A captura preserva espécie e nível de captura. O IV da tropa é sorteado em função do responsável pelo último golpe, conforme sua função. A unidade enviada inicia com vida e energia completas.

Com 20 vagas ocupadas, a equipe perde automaticamente a nova captura, inclusive se for lendária. As unidades já guardadas permanecem intactas. Ouro e XP da derrota continuam valendo. Para abrir vaga, o comandante pode liberar uma unidade ou aguardar o despacho efetivo de uma leva.

### 9.4 IV

IV é um valor único de 0 a 100 por selvagem capturado. Não existe IV para jogadores, pilares ou tropas gratuitas. Não usar os IVs oficiais de seis atributos dos jogos tradicionais.

```text
M_IV = 0,85 + 0,003 × IV
Atributo_com_IV = Atributo_base_no_nível_de_captura × M_IV
```

Aplicar a Vida, Atk, SpA, Def e SpD da unidade capturada. Não aplicar diretamente a Vel, Reg, Ene, ERe, HVl, Vamp, Per, Amp, Dur, AS ou Ten. IV fica fixo durante a existência da unidade. A tropa não recebe os aprimoramentos de jogador de forma interativa; seus ataques são configurados por espécie e nível.

| IV | Multiplicador |
|---:|---:|
| 0 | 85% |
| 25 | 92,5% |
| 50 | 100% |
| 75 | 107,5% |
| 100 | 115% |
| Origem da captura | Faixa inicial de IV | Média se uniforme | Multiplicador médio |
|---|---|---:|---:|
| Jogador comum | 30–75 | 52,5 | 100,75% |
| Comandante | 60–100 | 80 | 109% |

Sorteio uniforme inteiro dentro da faixa, inicialmente. O benefício de comandante depende de quem realizou a captura (ou do dono do invocado) e não de quem despachou a unidade. Tropa/pilar utiliza faixa comum. O sorteio deve ser feito no servidor, não pelo cliente.

---

## 10. Exército, comandante e levas

### 10.1 Função do comandante

Um dos seis jogadores da equipe é designado comandante. Ele também controla seu próprio Pokémon jogável e ocupa uma das duas selvas. Recebe menos XP de selvagens e captura unidades com IV superior. Não recebe penalidade em ouro nem em XP de outras fontes.

| Regra | Jogador comum | Comandante |
|---|---:|---:|
| XP de selvagens | 100% | 70% |
| Ouro de selvagens | 100% | 100% |
| IV mínimo/máximo | 30–75 | 60–100 |
| Gerencia o exército | Não | Sim |

O comandante pode gerir a reserva e a seleção da próxima leva mesmo quando seu Pokémon está morto. Se desconectar, um bot assume tanto seu Pokémon jogável quanto o gerenciamento do exército.

### 10.2 Levas a cada 20 segundos

**Regra aprovada que substitui os envios individuais e o antigo intervalo de 30 segundos:** a cada 20 s surge uma nova leva simultânea em cada uma das três rotas de cada equipe.

Cada leva contém:

- Exatamente dois Pokémon gratuitos fracos por rota.
- Mais os Pokémon capturados previamente escolhidos pelo comandante para aquela rota, respeitando os limites do exército.

As duas tropas gratuitas de cada rota pertencem ao bioma local e são iguais para as duas equipes. Não consomem reserva, não possuem IV e independem do comandante. São seis gratuitas por equipe em cada leva.

O comandante abre C, consulta sua reserva, seleciona uma ou várias unidades e atribui cada uma a Top, Mid ou Bot. As unidades ficam na fila da próxima leva, não surgem imediatamente. A interface informa o tempo restante até a leva e permite rever seleções antes do fechamento.

```text
Tempo inicial: primeira leva em t = 20 s
Levas seguintes: t = 40 s, 60 s, 80 s, ...

Em cada leva, para cada equipe:
  1. Travar a seleção válida naquele instante.
  2. Gerar duas tropas gratuitas em cada rota.
  3. Gerar até 15 capturadas por rota conforme a seleção, sem consultar o total em campo.
  4. Remover da reserva somente unidades efetivamente geradas.
  5. Atualizar fila, contadores, HUD e horário da próxima leva.
```

As unidades da mesma leva tentam surgir juntas em posições espaçadas para acomodar as hitboxes; entradas bloqueadas aguardam vaga conforme seção 27. A colisão vale desde a entrada em campo.

### 10.3 Limites e seleção

- Reserva: até 20 Pokémon capturados por equipe, incluindo os selecionados mas ainda não enviados.
- Cada capturada ocupa uma vaga, inclusive lendários. Não há limite de tropas em campo por equipe ou rota.
- Selecionar uma unidade não a remove da reserva antes da leva. Uma unidade não pode ser atribuída a duas rotas.
- A fila aceita até 15 capturadas por rota por leva. O máximo em uma rota é 17 novas unidades contando as duas gratuitas. Com a reserva cheia, uma distribuição válida é 15 no Mid e 5 no Top, além das seis gratuitas. A 16ª seleção na mesma rota deve ser recusada sem consumir a unidade.
- O comandante escolhe somente a rota de envio. Após o despacho, a migração é automática conforme a seção 8.3. Tropas não evoluem nem recebem comandos de postura.
- O comandante pode habilitar envio automático, que distribui unidades de acordo com a pressão das rotas e respeita as mesmas restrições.

### 10.4 Comportamento das tropas em campo

Tropas surgem na base aliada e marcham pela rota atribuída. Uma vez despachadas, são autônomas, não controláveis diretamente.

Prioridade geral de combate:

1. Tropas inimigas que atacam a formação.
2. Outros inimigos próximos.
3. Pilar inimigo ao alcance.
4. Continuar a marcha pela rota.

Perfis por espécie podem modificar prioridades, alcances e decisões de ataque. Tropas só perseguem inimigos dentro de uma distância limitada de sua rota e depois retornam a ela. Elas podem atacar jogadores, tropas e pilares, respeitando regras de mira, visão e equipes.

Tropas derrotadas desaparecem permanentemente, concedem XP e ouro e não são recapturáveis. Não retornam à reserva automaticamente.

### 10.5 Painel de comando

O painel C mostra reserva (ex. 8/20), campo em número absoluto, filas por rota (ex. Mid 12/15), relógio, retratos, espécies, níveis, IV e perfis. Permite seleção múltipla, desfazer a seleção antes da leva, liberar unidades e alternar envio automático. Avisar quando a reserva estiver cheia. O painel não pausa a simulação.

A interface dos demais jogadores pode mostrar a situação do exército, mas não permite realizar despachos. Todas as operações de reserva são validadas pelo servidor.

---
## 11. Efeitos de Pokémon, terreno e clima

### 11.1 Motor geral de efeitos

Três domínios de efeitos: Pokémon, terreno (tiles) e clima (grandes zonas). Compartilham um modelo de identificação, origem, duração, intensidade, prioridade, aplicação, remoção, atualização e políticas de acúmulo, mas cada domínio possui suas próprias regras.

Cada efeito deve definir alvo/domínio, parâmetros, intervalo de ticks quando aplicável, duração, condições de aplicação e término, interação com Ten, imunidades e regras de acúmulo. Políticas suportadas: acumular intensidade, acumular duração, renovar duração, manter o mais forte ou manter instâncias independentes por origem. Não permitir acúmulos ilimitados não intencionais.

### 11.2 Efeitos em Pokémon

| Efeito | Funcionamento inicial |
|---|---|
| Queimadura | Dano periódico |
| Envenenamento | Dano periódico, com possível acúmulo |
| Sangramento | Dano periódico físico |
| Lentidão | Redução de Vel |
| Paralisia | Redução de Vel e HVl |
| Atordoamento | Impede movimentação e ataques |
| Enraizamento | Impede movimento; permite ataques compatíveis |
| Silenciamento | Impede utilização de ataques |
| Sono | Impede ações; pode terminar ao receber dano |
| Congelamento | Impede ações |
| Medo | Força afastamento |
| Provocação | Força comportamento definido pelo efeito |
| Confusão | Prejudica controle ou mira |
| Vulnerabilidade | Reduz Dur |
| Fraqueza | Reduz Amp |
| Ferida grave | Reduz cura recebida |
| Escudo | Absorve dano compatível |
| Aceleração | Aumenta Vel |
| Fortificação | Aumenta Def/SpD ou defesa especificada |
| Invulnerabilidade | Impede dano |
| Invisibilidade | Impede detecção normal |
| Repulsão | Desloca para longe |
| Atração | Desloca em direção à origem |

Nem todos precisam estar presentes nos primeiros Pokémon, mas o motor deve suportar sua implementação. Deslocamentos respeitam paredes, salvo regra explícita do ataque. Efeitos podem ser resistidos por Ten, conforme a política da seção 3.12.

Para evitar sequências infinitas de controle, um Pokémon que sofre um controle incapacitante recebe resistência temporária a controles consecutivos. Durante uma janela móvel de 6 s desde a última aplicação de controle incapacitante, o segundo tem 70% da duração já modificada por Ten; o terceiro e seguintes, 40%. Reiniciar a sequência após a janela; controles simultâneos seguem a seção 24. A regra é centralizada e não cria atributo permanente adicional.

### 11.3 Efeitos de terreno

Cada tile possui um tipo visual e metadados lógicos. Um terreno não precisa ter uma penalidade para ser tratado como efeito. Arbusto e lama são exemplos de efeitos do próprio tile.

| Terreno inicial | Regra |
|---|---|
| Grama | Movimento normal |
| Arbusto | Ocultação de unidades |
| Lama | −20% Vel |
| Água rasa | −10% Vel |
| Areia | Movimento normal |
| Gelo | Baixa aderência |
| Lava | 12 de dano verdadeiro/s |
| Terreno rochoso | Movimento normal |
| Parede | Intransponível; bloqueia visão quando configurada |

Um Pokémon pode possuir imunidade ou resistência específica a terrenos por passiva ou propriedade da espécie. Ser voador não permite atravessar paredes automaticamente.

Ataques podem aplicar efeitos temporários a tiles/áreas: por exemplo, criar lama, congelar água ou incendiar grama, quando a definição do ataque determinar. Ao expirar, restaurar o efeito anterior/base. Efeitos simultâneos no mesmo tile devem ter ordem e prioridade determinísticas. Não implementar um sistema geral de reações em cadeia entre superfícies ou ataques nesta versão: isso pertencia às ideias opcionais.

### 11.4 Clima

Clima é uma região ampla da arena, distinta do efeito local de terreno. Pode haver várias zonas com climas diferentes coexistindo em posições diferentes. Cada posição possui no máximo um clima efetivo de cada vez; regiões sobrepostas são resolvidas por prioridade e desempate determinístico.

| Clima | Efeito inicial |
|---|---|
| Normal | Nenhum |
| Chuva | +10% dano de Água, −10% dano de Fogo |
| Sol intenso | +10% dano de Fogo, −10% dano de Água |
| Nevasca | +10% dano de Gelo |
| Tempestade elétrica | +10% dano Elétrico |
| Tempestade de areia | Visão reduzida e dano periódico a espécies vulneráveis |
| Névoa | Visão reduzida |

Entrar na zona aplica suas regras; sair remove os efeitos dependentes da zona. Climas inicialmente fixos ou modificados por ataques/objetivos explicitamente configurados. Não há mudanças aleatórias naturais nesta versão. A inclusão de objetivos especiais para controle de clima não faz parte do conteúdo inicial aprovado.

`M_clima` e `M_terreno` entram na fórmula de dano quando modificam dano diretamente. Se modificarem atributos como Vel, Amp ou Dur, aplicar o modificador uma única vez, durante o cálculo do atributo. Os bônus ambientais são separados da efetividade elemental. Para ataques que cruzam zonas climáticas, a zona de referência (usuário no comprometimento ou alvo no impacto) deve ser explicitada na definição; padrão: clima do usuário no comprometimento.

---

## 12. Experiência e economia

### 12.1 Fontes e compartilhamento de experiência

XP é concedida ao derrotar Pokémon selvagens, tropas inimigas, jogadores e pilares. Não depende exclusivamente do último golpe. Jogadores aliados elegíveis próximos compartilham experiência.

```text
XP_individual = XP_base / sqrt(n)
```

`n` é o número de jogadores elegíveis, incluindo quem deu o último golpe quando elegível. O raio é 360 unidades. Incluir o responsável jogável pela eliminação mesmo fora do raio; a seção 27 define os demais casos.

| n | XP individual para XP base 100 |
|---:|---:|
| 1 | 100 |
| 2 | 70,71 |
| 3 | 57,74 |
| 4 | 50 |
| 5 | 44,72 |
| 6 | 40,82 |

O comandante recebe 70% de sua XP calculada para selvagens, e 100% para outras categorias. Recompensas de pilares são coletivas por jogador e não passam pela divisão por raiz quadrada.

### 12.2 Experiência passiva constante

Todos os jogáveis recebem XP continuamente, sem bônus por estarem abaixo da média. Valor inicial de balanceamento, **0,75 XP/s**, igual para todos. Manter frações acumuladas.

```text
XP_passiva = taxa_XP × segundos_decorridos
XP_evento = XP_individual × M_função
XP_total = min(5320, XP_anterior + XP_passiva + soma(XP_evento))
```

O multiplicador do comandante é 0,70 apenas para a parcela recebida de selvagens. Pilares concedem o valor coletivo por jogador. Em 30 minutos, o ganho passivo isolado soma 1.350 XP, dez pontos abaixo do nível 9.

### 12.3 Ouro

Cada jogador inicia com 300 de ouro e recebe ouro passivo à taxa inicial de 2/s. Ganha recompensas por derrotas de Pokémon e conquistas de pilares.

Em eliminações com participação de vários aliados, o responsável pelo último golpe recebe 70% e os 30% restantes são divididos entre os demais aliados elegíveis. Se não houver outros aliados elegíveis, recebe 100%. Recompensas de pilares são coletivas, sem divisão. Eliminações por tropas ou pilares aliados atribuem ouro em partes iguais aos jogáveis elegíveis; sem elegíveis, não há ouro ou XP de evento. A captura de selvagem continua sendo da equipe, conforme seção 27.

| Fonte | Ouro base | XP base |
|---|---:|---:|
| Ouro passivo | 2/s | — |
| Tropa gratuita | 20 | 25 |
| Tropa capturada | 30–60 | 30–60 |
| Selvagem pequeno | 40 | 60 |
| Selvagem médio | 70 | 90 |
| Selvagem grande | 120 | 150 |
| Jogador inimigo | 200 | 150 |
| Primeiro pilar de cada rota | 100 por aliado | 100 por aliado |
| Segundo pilar de cada rota | 150 por aliado | 150 por aliado |
| Pilar final | Encerra partida | Encerra partida |

Todos os valores são configurações iniciais de balanceamento. Existirá recompensa extra limitada para eliminar um jogador com sequência de eliminações ou grande vantagem econômica. A fórmula e o teto estão na seção 27.

Ouro e XP não são perdidos ao morrer. O jogo não deve conceder recompensa por morte aliada, dano a aliado ou múltiplos eventos de morte do mesmo Pokémon.

---

## 13. Itens e loja

### 13.1 Inventário e compra

Seis espaços: quatro equipados (atributos e passivas ativos), dois de reserva (nenhum efeito). Comprar, vender, fundir e trocar posição somente vivo dentro da base aliada. P abre o painel em qualquer lugar. Repetições são permitidas. Não existem ativações manuais de itens. Cada básico custa 300 G.

| ID | Básico | Bônus |
|---|---|---:|
| V | Vida | +90 Vida |
| A | Ataque | +9 Atk |
| S | Especial | +9 SpA |
| D | Defesa | +12 Def |
| R | Resistência | +12 SpD |
| M | Movimento | +5 Vel |
| H | Agilidade | +12 HVl |
| P | Perfuração | +10 Per |
| L | Vampirismo | +5 pontos percentuais Vamp |
| E | Energia | +20 Ene |

Reg e ERe deixam de ser básicos compráveis, mas permanecem atributos universais; espécies, ataques, passivas e efeitos podem concedê-los. A remoção reduz combinações e preserva a especialização em energia máxima.

### 13.2 Fusão universal até três componentes

Qualquer par de itens com soma de componentes de até **três** é fundível. Consome dois itens e cria um. Permitir repetições de básicos. Receitas canônicas são multiconjuntos ordenados pela sequência V,A,S,D,R,M,H,P,L,E; a ordem de fusão nunca altera resultado.

| Componentes | Estágio | Receita | Resultados |
|---:|---|---|---:|
| 1 | Básico | Compra | 10 |
| 2 | Avançado | 1 + 1 | 55 |
| 3 | Completo | 2 + 1 | 220 |
| Total | | | 285 |

Não existe quarto estágio: 2+2, 3+1, 3+2 e 3+3 são inválidas. Cada completo possui uma passiva exclusiva definida no catálogo da seção 28. Básicos e avançados não possuem passiva. Os bônus de cada atributo somam os básicos multiplicados pelo fator de estágio: 1,00 / 1,10 / 1,20. Sem arredondamento interno. Exemplo: V+V+M = +216 Vida e +6 Vel, além da passiva. Não há bônus por componente que não exista na receita.

### 13.3 Custos e transações

| Estágio | Custo acumulado | Taxa da operação |
|---|---:|---:|
| Básico | 300 | 300 (compra) |
| Avançado | 650 | 50 |
| Completo | 1.050 | 100 |

Venda = piso(70% do custo acumulado). Transações atômicas; falhas não consomem ouro nem itens. Compra ocupa o primeiro slot equipado vazio; depois o primeiro de reserva. Fusão ocupa o menor slot equipado consumido, se existir; senão o menor slot consumido da reserva. Venda desocupa sem compactar. Troca entre slots por arraste ou selecionar origem e destino. Atributos de equipamento são recalculados uma única vez ao final da transação; manter a proporção de Vida/Ene conforme seção 3.11.

### 13.4 Painel P

Loja, atributos, ataques, efeitos e estatísticas são abas; detalhes de cada componente, comparação de atributos e árvore de fusão visíveis. O painel informa por que uma ação está bloqueada (fora da base, morto, ouro, inventário cheio, receita impossível). A seção 29 especifica o layout e todas as interações.

---

## 14. Morte, renascimento e base

Ao morrer, o jogável perde temporariamente o controle de movimento e ataques. O tempo de renascimento usa o nível no instante da morte. Mantém XP, nível, pontos, ouro, itens e escolhas de evolução. Um contador indica o tempo para reaparecer na base com vida e energia completas.

```text
T_respawn = 5 + 1,5 × L segundos
```

| Nível | Tempo |
|---:|---:|
| 1 | 6,5 s |
| 5 | 12,5 s |
| 10 | 20 s |
| 15 | 27,5 s |
| 20 | 35 s |

O comandante morto ainda pode planejar e gerenciar as próximas levas.

Tecla B inicia canalização de retorno de 6 s. Mover-se, usar ataque ou receber dano cancela. Ao completar, transportar para o ponto aliado de retorno. Não interromper a partida de outros jogadores.

A base é uma região de terreno protegida, sem estruturas atacáveis. Possui ponto de renascimento, área de recuperação acelerada de vida/energia e acesso à compra/venda de itens. Jogadores inimigos não podem entrar na área protegida; tropas também não. O pilar final surge fora dessa proteção, em posição acessível ao inimigo. Na base, regenerar adicionalmente 12% da Vida máxima/s e 20% da Ene máxima/s. A área protegida bloqueia ataques inimigos e impede ataques de quem estiver nela contra alvos externos. Geometria na seção 23.

---

## 15. Visão e comunicação

- Névoa de guerra: o terreno é conhecido desde o início; inimigos não são exibidos fora da visão aliada.
- Jogáveis, pilares e tropas concedem visão compartilhada para sua equipe, com raio definido na seção 23.
- Paredes relevantes bloqueiam a linha de visão.
- Arbustos ocultam Pokémon dentro deles de observadores externos; inimigos no mesmo arbusto revelam seus ocupantes. Atacar a partir do arbusto revela temporariamente o atacante. A revelação dura 2 s após o comprometimento de um ataque ofensivo.
- Invisibilidade segue regras próprias de detecção e revelação, separadas da ocultação por arbusto.
- Climas como névoa e tempestade de areia podem reduzir visão.
- Pings no minimapa: atacar, recuar, pedir ajuda, defender rota ou disputar selvagem. Chat de texto não é prioritário.
- Indicadores de alcance e mira devem representar a geometria real do ataque. Suportar linhas, cones, áreas e limites de alcance, conforme modo de mira.

No multiplayer, o servidor deve determinar a visibilidade e não entregar ao cliente adversário posições/estados ocultos quando não necessários. Informações de minimapa e placar respeitam a visibilidade. A previsão local não deve revelar unidades escondidas.

---

## 16. Interface e direção visual

### 16.1 HUD

| Região | Conteúdo |
|---|---|
| Topo | Tempo de partida e progresso de pilares derrotados de cada equipe |
| Inferior esquerda | Minimap com rotas, pilares, aliados, tropas e informações visíveis |
| Inferior central | Retrato, nível, vida, energia, XP, quatro ataques, teclas, cooldowns, cargas e escolhas de aprimoramento |
| Próximo ao HUD | Passiva, efeitos, quatro itens equipados, dois de reserva e ouro |
| Inferior direita | Reserva do exército, tropas em campo, tempo para próxima leva e acesso a C quando comandante |
| Tela de loja (P) | Itens, atributos detalhados, ataques, efeitos e estatísticas |
| Placar (TAB) | Equipes, espécies, níveis, eliminações e demais informações permitidas |
| Informação ambiental | Clima atual e efeitos de terreno relevantes |

Acima de Pokémon: nível, vida, energia e pequenos ícones dos efeitos relevantes, com visibilidade de acordo com equipe e regras da partida. Mostrar IV de tropas capturadas quando relevante, principalmente no painel de comando. Pilares exibem as três barreiras de vida e o progresso permanente.

Identificação de aliados e inimigos por cor de barra de vida, círculos nos pés e contornos discretos, sem recolorir permanentemente os sprites originais. Números de dano diferenciam físico, especial, verdadeiro, cura e escudo por apresentação consistente. Evitar inundar a tela com ticks muito rápidos.

### 16.2 Estética e assets PMD

- Personagens e animações: sprites direcionais dos repositórios Pokémon Mystery Dungeon / PMDCollab.
- Terrenos: tilesets PMD; compor mapa de forma programática ou a partir de dados editáveis de tiles.
- Objetos e elementos ambientais: utilizar recursos PMD apropriados quando disponíveis.
- Efeitos dos ataques: produzidos por código, com partículas, formas, trilhas, brilho, transparência, distorções, impactos e recursos auxiliares adequados. Não depender de sprites completos de todos os golpes.
- UI moderna e legível, sobre cenário pixel art. Evitar suavização indevida dos sprites; usar filtro de vizinho mais próximo e escala consistente.
- Representação visual de cada ataque deve corresponder ao seu alcance e hitbox reais. Efeitos cosméticos não determinam se o golpe acertou.

### 16.3 Animações

Cada Pokémon tenta usar as animações fundamentais disponíveis nos assets PMD: Idle, Walk, Attack e Hurt, com oito direções. Ataques e espécies podem especificar animações próprias.

O carregador deve interpretar os metadados dos sprites efetivamente utilizados, incluindo frames, direções, offsets, duração e eventuais aliases. Não assumir que todas as espécies utilizam spritesheets idênticos. Quando uma animação específica falta, recorrer à animação padrão adequada e registrar o fallback; a simulação nunca deixa de executar por ausência de sprite ou animação.

A duração e o momento lógico de acerto são definidos no motor, não por callbacks indispensáveis da renderização. O cliente sincroniza a animação com o estado da simulação.

### 16.4 Acessibilidade e desempenho visual

Configurações para partículas, brilho, tremor de tela, números de dano e qualidade gráfica. Legibilidade em combate com doze jogadores e dezenas de tropas. Controles de zoom dentro de limites comuns. Pré-carregar somente assets necessários à partida, cachear recursos reutilizados e evitar alocação excessiva de efeitos visuais.

---

## 17. Pokémon e conteúdo inicial

### 17.1 Elenco confirmado

| Grupo | Linhas jogáveis identificadas pela forma de referência |
|---|---|
| Iniciais de Kalos | Greninja, Delphox, Chesnaught |
| Outros confirmados | Trevenant, Noivern, Hawlucha, Snorlax |
| Lendários e míticos jogáveis | Zeraora, Mewtwo, Diancie |

Há dez linhas confirmadas. Na V1, qualquer linha pode repetir dentro da mesma equipe e entre equipes, inclusive por bots; não reservar nem bloquear personagens. Os 14 pilares continuam exclusivos no draft. Sem banimentos ou trocas de personagens após a confirmação. Fluxo conforme seção 32.

Uma espécie pode ter versões jogável, selvagem e de tropa, com parâmetros próprios. A presença no elenco não a inclui automaticamente nos acampamentos ou eventos. As listas de lendários capturáveis são exclusivas da seção 9.

### 17.2 Conteúdo especificado nos anexos

Ataques e passivas podem ser compartilhados entre espécies e funções. Cada linha jogável precisa de atributos, tipos de combate, porte, massa, quatro árvores e uma passiva. As seções 25–27 fixam espécies, atributos, árvores, ataques, passivas, acampamentos e tropas.

---

## 18. Arquitetura de implementação — contrato obrigatório

### 18.1 Stack única e dependências mínimas

| Camada | Escolha | Responsabilidade |
|---|---|---|
| Linguagem | TypeScript estrito, ESM, NodeNext no servidor | Tipos comuns, contratos e simulação reutilizável |
| Cliente | Phaser 3 (linha estável 3.x), Vite, HTML/CSS/DOM simples | Mundo WebGL 2D, input, câmera, áudio e interface |
| Núcleo | TypeScript puro, sem DOM, Phaser, Node ou rede | Única implementação de todas as regras |
| Modo local | Web Worker do navegador | Executar a mesma autoridade, com 11 bots, sem travar renderização |
| Rede | WebSocket nativo no navegador, pacote `ws` no Node | Transporte confiável de mensagens filtradas por equipe |
| Servidor | Node.js 24, `node:http` + `ws` | Fila, sessões, partidas autoritativas, endpoint HTTP de saúde |
| Deploy público exclusivo | GitHub Pages + GitHub Actions | Cliente estático sempre acessível, inclusive sem LeonServidor |
| Deploy multiplayer | LeonServidor, projeto Node independente | Executar somente backend, não o painel nem o jogo gráfico |

Decisão técnica V4: substituir Colyseus por WebSocket simples para esta fila única, sem sincronização automática de estado ou framework de salas. O protocolo e os adaptadores isolam essa escolha; trocar transporte no futuro não muda regras do jogo. Sem React, Redux, Next, Express, ORM, Redis, banco, Python no runtime, ECS externo, WebRTC/UDP, microsserviços ou motor físico duplicado. Phaser **não** decide dano, colisão, posição, cooldown ou IA; não habilitar Arcade/Matter como autoridade. Usar npm, um `package.json` raiz e um lockfile; versões exatas compatíveis com Node 24. Dependências de execução: phaser (cliente), ws (servidor); desenvolvimento: typescript, vite e tipos necessários. Dependências auxiliares de importação de arte apenas se necessárias (XML/PNG), nunca runtime de jogo. Não atualizar bibliotecas por hábito.

### 18.2 Estrutura do Pok (um repositório, um código de jogo)

```text
Pok/
  README.md                     # executar/deploy, estrutura, limites e versão
  docs/GDD.md                   # esta especificação, copiar sem reescrever
  docs/IMPLEMENTACAO.md         # índice curto de módulos + estado real/pendências
  package.json / package-lock.json
  tsconfig.json / tsconfig.server.json / vite.config.ts
  index.html                    # entrada única do site
  public/
    config/online.json          # URL pública WSS ou null, sem segredos
    assets/                     # arquivos PMD selecionados e preparados, manifesto/créditos
  src/
    core/
      model.ts                  # IDs, entidades, estados, comandos internos
      math.ts                   # vetores, RNG, ticks e utilidades puras
      match.ts                  # criar partida, ordem dos sistemas e fim
      draft.ts                  # autoridade das fases, escolha, timeout
      world/                    # grid, mapa, colisão, navegação, índice espacial, visão
      combat/                   # atributos, dano/cura, ataques, efeitos e passivas
      economy/                  # XP, evolução, itens, recompensas, morte/retorno
      army/                     # captura, IV, reserva, levas, objetivos/pilares
      ai/                       # controlador jogável e comportamentos nativos
      view.ts                   # projeção de estado por jogador/equipe
    content/
      catalog.ts                # exportação única, índices por ID, contentVersion
      rules.ts                  # constantes e defaults do GDD
      pokemon/                  # jogáveis, não jogáveis, formas/sprites e kits
      attacks/                  # fichas, templates e gerador de árvores
      effects.ts / items.ts     # catálogo e geradores, sem duplicar fórmulas
      map.ts                    # geometria fixa + gerador da grade lógica
      ai.ts                     # perfis, escolhas, receitas e prioridades
    protocol/
      messages.ts               # uniões discriminadas C→S e S→C
      validate.ts               # decodificação e validação de dados não confiáveis
    session/
      authority.ts              # instância de sessão e roteamento de comandos/fases
      scheduler.ts              # relógio fixo, start/stop, catch-up limitado
    client/
      main.ts                   # bootstrap e roteador de telas
      transport/                # interface SessionTransport, local e WebSocket
      local.worker.ts           # wrapper da autoridade compartilhada
      scenes/                   # Preload, Arena (Phaser); menus em DOM
      render/                   # tiles, sprites, animador PMD, câmera, VFX, áudio
      input/                    # teclado/mouse, mira e supressão por UI
      ui/                       # menu, fila, draft, HUD, loja, comandante, placar, resultado
      styles/                   # tema, layout e componentes compartilhados
    server/
      main.ts                   # HTTP, upgrade WebSocket, configuração PORT
      queue.ts                  # fila pública e lotes
      sessions.ts               # sessão/reconexão e capacidade
      socket.ts                 # validação, limites, heartbeat e envio filtrado
  tools/                        # scripts Node de importação de arte/dados
  .github/workflows/pages.yml    # build REAL do cliente para publicação, não testes
```

Separação por domínio, não por espécie ou golpe. Criar arquivos adicionais somente quando houver responsabilidade própria. Um arquivo coeso por domínio pequeno é suficiente; evitar diretórios vazios, classes-base decorativas, barrels circulares e arquivos gigantes que misturam motor, UI e rede. Funções puras para fórmulas/consultas; poucas classes com ciclo de vida real (Match, Session, Scene), não hierarquia de Pokémon. IDs estáveis em inglês (`greninja`, `water-shuriken`, `p1`, `pillar-top-1`); texto de UI em PT-BR, siglas do GDD preservadas. Não vincular ID ao texto exibido.

### 18.3 Dependências e estado

`content` usa contratos de dados do `core`, sem importar sistemas de execução; `core` recebe o catálogo e a configuração em `createMatch`, não importa client/server. `protocol` declara comandos e DTOs serializáveis, sem importar implementação do jogo. `session` usa core + protocol e recebe um canal/relógio; client e server usam session/protocol; client gráfico não tem acesso mutável ao core. Evitar ciclos; usar `import type` quando apropriado. O Worker importa a autoridade e conteúdo, nunca Phaser. O backend não importa sprites, DOM ou arquivos de cliente.

Modelo simples orientado a dados: `PokemonDef` imutável (tipos, stats, crescimento, formas, quatro IDs de ataques, passiva, raio/massa, papel/IA); `PokemonState` (ID único, definição/variante, team, kind, dono/slot, posição/velocidade, HP/Ene, nível, efeitos, quatro AttackState, passiva, estado de morte). Entidades em `Map<EntityId, EntityState>` e coleções por categoria quando úteis; índices espaciais derivados. `PlayerState` estável guarda função, XP, ouro, inventário, pontos, KDA e vínculo ao Pokémon independentemente de conexão/morte. `TeamState` guarda pilares, reserva, seleção/pendências e visibilidade. `MatchState` guarda tick, fase, seed, contador monotônico de IDs, entidades, fila de eventos, estado de partida. Sem estado mutável global entre partidas ou entre jogadores que escolheram a mesma espécie.

`AttackDef` contém execução, alvo, geometria, categoria, tipo, coeficientes, tempo, energia, regras de movimento e efeitos. `AttackState` guarda caminho, maestria, CD/cast, charges se usados. Resolver árvore por modificadores puros (seção 25), cache por definição+caminho+maestria; cada cast guarda seu snapshot ofensivo. Os templates da seção 26 instanciam quatro slots por ficha. Uma tabela de executores para projétil, linha, cone, círculo, zona, dash, teleporte e canal; ações compostas de dano, cura, escudo, status, deslocamento, terreno/clima e invocação. Implementar somente primitivas necessárias ao catálogo atual, mantendo tipos extensíveis para as demais previstas na seção 4. Não usar interpretação arbitrária de strings, `eval`, scripts vindos da rede ou um `switch` com todos os Pokémon.

Efeitos: definição imutável e instâncias temporizadas com origem, intensidade, política de stack e expiração. Modificadores são acumulados por atributo, com unidades explícitas (pontos, fração percentual ou multiplicador relativo). Cache de atributos com marcação dirty em nível/equipamento/efeito/passiva condicional; não recompor todos os atributos de todas as entidades por frame. Passivas de espécie e item entram em registries tipados de gatilhos/regras. Eventos com `eventId`, origem, alvo, `attackInstanceId`, categoria e tags (`direct`, `periodic`, `passive`, `reflected`, `environment`); restrições da seção 28 previnem recursão. Resolver fila em ordem estável e limitar profundidade de reações anômalas; logar erro de conteúdo sem permitir loop infinito. Uma morte efetiva gera um único evento; nenhuma recompensa na UI.

Itens: gerar multiconjuntos não decrescentes de 1–3 IDs na ordem da seção 13; 285 receitas resultantes e passivas compostas por funções pequenas. Guardar `itemInstanceId` nos seis slots e `recipeId` imutável; cooldown interno por jogador/receita. Todas as transações via comandos atômicos; uma falha não altera nada. Mapas e dados: `TileGrid` compacto, flags de parede, terreno, arbusto/região, clima e navegação; geração fixa, arte separada. Não fazer pathfinding na imagem nem guardar sprites dentro de entidades lógicas.

### 18.4 Contrato do motor e ordem de tick

APIs conceituais (nomes estáveis, implementar assinaturas TypeScript equivalentes): `createMatch(config, catalog)`, `enqueueCommand(playerId, command)`, `step(match)`, `makeView(match, viewerId)`, `createSession(config, emit)`, `dispatch(session, slotId, command)`, `dispose()`. A autoridade possui a instância; apenas ela chama `step`. Bot escolhe comandos por uma projeção de informação permitida, não escreve atributos. Não jogáveis usam intenções internas, validadas pelos mesmos sistemas de combate; não têm as permissões de jogador.

Relógio fixo 30 Hz (dt=1/30), posições float, tempos convertidos uma vez para ticks com ceil quando discretos, cooldown/efeito expirando por `endTick`. RNG determinístico por partida (ex.: xorshift32 com seed não zero, streams separados para draft/spawn/IV/IA); nenhum `Math.random` ou `Date.now` no core. Não exigir determinismo bit a bit entre máquinas: servidor é autoridade e local não sincroniza outro navegador. Ordem fixa por tick:

1. Aceitar comandos válidos ordenados por recebimento/seq; efetivar mudanças de fase, desconexões e ações UI; zerar inputs expirados.
2. Expirar efeitos, cooldowns e estados; processar relógio de respawn, eventos lendários, XP/ouro passivo, levas e spawns pendentes no horário. Antes da primeira leva, inicializar acampamentos, primeiros pilares e jogadores.
3. Atualizar percepção/IA escalonada, produzir intenções e validar ataques; aplicar movimento/dashes/canais, paredes e contatos (22); reconstruir/atualizar índice espacial.
4. Comprometer casts prontos e avançar projéteis/zonas/ticks ambientais; resolver impactos em ordem determinística, escudo/dano/cura, status e reações. Projéteis lançados persistem conforme ficha; contabilizar hits uma vez. Recalcular stats dirty antes de consultar dano/ação.
5. Processar mortes confirmadas, capturas/recompensas, níveis, segmentos, agendamento de pilares e respawn; limpeza de mortos/projéteis/efeitos expirados. Verificar vitória após todos os impactos do tick, inclusive morte simultânea dos finais.
6. Atualizar visibilidade quando devido, projetar DTOs filtrados e emitir eventos. Não mandar o estado interno bruto. Renderização nunca altera tick.

Ao nascer, primeiro pilar de cada rota já ativo no t=0; segundos/final aguardam 5s após condição. Preparação antes de t=0 não processa economia, levas ou eventos. Fim congela simulação e fecha inputs; resultado emitido uma vez. Descartar `setInterval`, listeners, Worker, pools e referências da sessão ao sair. Scheduler usa relógio monotônico injetado, acumula tempo e executa no máximo 3 ticks por iteração; se sobrecarregado mantém backlog limitado a 250ms, desacelera tempo de jogo em vez de pular regras/ticks. No Worker, aba suspensa pode retardar partida local; não simular minutos de uma vez ao voltar.

### 18.5 Um contrato para dois transportes

`SessionTransport` expõe `connect`, `send(command)`, `subscribe(listener)`, `close`, estado de conexão. `OnlineTransport` usa WS; `LocalTransport` usa postMessage para o Worker. Ambos consomem as mesmas mensagens do protocolo, mesmo fluxo de draft e snapshots e a mesma interface. O Worker possui a partida local (um humano e 11 bots, mesma dificuldade Normal e regras); não é um servidor Node instalado na máquina do visitante. Não duplicar combate em Scene, HUD, Worker ou socket. UI seleciona transporte antes do draft; troca automática só antes de iniciar uma partida, como seção 32. Em partida online, queda de conexão usa reconexão, nunca cria cópia divergente da sala. Em local, resultado não é enviado ao servidor.

Cliente renderiza por snapshot com interpolação e prevê apenas movimento próprio (não vida, dano, ouro, inventário ou resultados); correções autoritativas. Previsão pode reutilizar colisão pura contra a grade e corpos visíveis, sem entidade oculta. HUD deriva da view e de estado efêmero de interação (aba, hover, item selecionado). Eventos audiovisuais por ID, descartados se já vistos. `client/ui` não importa sistemas de simulação. Não criar tela de admin ou ferramentas de trapaça para a V1 pública.

### 18.6 IA e extensibilidade

Bots Normal em toda partida V1, com FSM e parâmetros da seção 30.2. Um controlador jogável (humano/bot) produz `InputIntent` e ações de inventário/árvore/exército; trocar controlador não troca entidade, espécie ou recursos. Não jogáveis compartilham atributos, efeitos, ataques e consultas, mas usam comportamentos de selvagem ancorado, tropa em rota, pilar territorial ou invocado. Comandante bot usa o mesmo comando de despacho. Novas espécies entram por fichas e IDs, novos golpes por dados ou novo executor pequeno, novos itens pelo gerador, novos mapas por definição; nunca copiar motor. Futuro suporte a contas, salas privadas, ranked, mapas, outros modos ou mais servidores deve acrescentar adaptadores/catálogos, não antecipar abstrações sem uso nesta versão.

## 19. Ordem de implementação — V1 inteira

Executar em sequência dentro do Pok; a primeira fase não é a entrega final. Sem construir um plano paralelo, sem refatorações especulativas, sem parar após uma demo. A primeira entrega deve conseguir jogar do botão Jogar à vitória/derrota e recomeçar, com os sistemas da seção 31 e todo catálogo.

| Ordem | Implementar | Fonte de regras / dependência |
|---|---|---|
| 1 | Estrutura, scripts, contratos, catálogo, geradores de item e árvore, mapa lógico, autoridade, transportes e fluxo de fila/draft | 18, 30, 32, 3, 23, 25–28 |
| 2 | Núcleo de mundo, física, visão, movimento, relógio, entidades e combate genérico; integrar primeiro Greninja e um não jogável como referência de estrutura, sem criar outro motor | 2–6, 11, 15, 22–24 |
| 3 | Carregar as dez linhas e os kits completos, progressão, passivas, efeitos, economia, inventário, XP, morte e retorno | 3–5, 12–14, 25, 27–28 |
| 4 | Pilares, selvagens, eventos lendários, captura, reserva, IV, levas, IA de todos os papéis, vitória | 7–10, 26–27, 30.1–2 |
| 5 | Importar arte PMD (pode iniciar o script antes, em paralelo lógico), construir mapa visual e animação direcional; Phaser + HUD, loja, comandante, placar, menus e resultado | 16, 21, 29, 33 |
| 6 | Completar integração do Worker e servidor WS, visibilidade filtrada, reconexão, segurança mínima e deploy estático; documentar campos do LeonServidor | 18, 30, 32 |
| 7 | Revisão estática das referências e escopo, documentação sucinta, assets e lockfile; publicar o frontend final pelo workflow Pages | 31, 33 |

As APIs podem ser implementadas à medida que cada domínio amadurece, mas o estado e a autoridade devem nascer separados da UI. Não criar stubs que aparentam funcionar, golpes sem efeito ou menus que não levam à partida. Se houver impedimento de rede/arte, usar fallback explícito previsto, registrar o que falta e manter demais sistemas completos. Critérios da seção 31 servem para revisão e playtest posterior, não ordem de rodar testes. Não executar build local, servidor local, suíte automatizada, testes de carga, navegador/headless ou sondagens do PC. Os únicos builds permitidos são os de deploy real: GitHub Actions para publicação final do site e LeonServidor quando o backend for disponibilizado pelo usuário.

## 20. Decisões consolidadas e verificação

Esta revisão preserva as regras previamente aprovadas, resolve as ambiguidades com padrões iniciais e corrige a fusão para três básicos. Reg/ERe foram retirados apenas da loja. Os anexos contêm as decisões novas, inclusive números e conteúdo derivados de regras explícitas. Nenhuma mudança de balanceamento é considerada comprovada por playtest. A V4 atualiza o fluxo público, a arquitetura e a entrega; não muda as fórmulas ou o elenco da V3.

Pontos a verificar na implementação: permissões e cobertura de assets, desempenho sob carga, infraestrutura real e equilíbrio de todos os kits. Essas verificações não bloqueiam a especificação inicial; não são alegações de que os recursos estejam licenciados ou a infraestrutura contratada.

---

## 21. Referências aos recursos PMD

Repositórios indicados para a implementação visual:

- [PMDCollab / SpriteCollab](https://github.com/PMDCollab/SpriteCollab) — sprites direcionais, animações e metadados de Pokémon.
- [PMD Sprite Repository](https://sprites.pmdcollab.org/) — consulta e visualização dos sprites.
- [PMDCollab / RawAsset](https://github.com/PMDCollab/RawAsset) — recursos de cenário, tilesets e outros assets, incluindo as pastas TileDtef, Tile, BG, Object, Particle, Beam, Item e Icon conforme indicação anterior.

Essas referências foram adotadas com base nas decisões e links já discutidos. Este GDD não representa uma auditoria técnica atual dos repositórios. Antes de importar os arquivos, confirmar caminhos, branches, metadados, cobertura por espécie, atribuição e permissões específicas. Recursos publicamente disponíveis não implicam autorização para qualquer forma de redistribuição ou exploração comercial, especialmente quando envolvem propriedades intelectuais de Pokémon. Preservar créditos e registros de origem.

---

## 22. Especificação física e de combate

### 22.1 Unidades, colisão e referências

- Mundo em unidades lógicas (u); tile 32 u; um sprite nominal de 32 px ocupa 32 u antes de aplicar escala visual. Vel padrão 125 u/s; deslocamento normalizado, sem aceleração fora do gelo. Vetor de movimento zero quando nenhuma tecla pressionada. Direção visual de ataque prevalece durante preparação/execução; depois direção de movimento, depois última direção válida. 8 setores de 45°.
- Porte P/M/G/XL: raios físicos 11/16/23/32 u; massas padrão 0,7/1/2/4. Hitbox de dano circular com mesmo raio salvo ficha explícita. Evoluções visuais mantêm o círculo da linha, redimensionam o sprite para altura-alvo 30/40/52/64 u e alinham os pés ao centro lógico; não usar dimensões dos frames para colisão.
- A cada tick, integrar velocidade e deslocamentos, resolver paredes por varredura de círculo, depois contatos de Pokémon em três iterações estáveis por ID. Sobreposição `d = r1+r2-dist`; cada entidade móvel recebe correção `d × invM/(invM1+invM2)`, com `invM=1/massa`. Se centros coincidirem, direção determinística pelo ID. Limitar correção a 12 u/tick; redistribuir correção bloqueada por parede ao outro corpo, se viável. Nunca teleportar através de parede. Corpo imóvel usa invM=0. Se ambos imóveis, não deslocar. Aliados e inimigos seguem a mesma regra.
- Selvagens ancorados: não podem ser empurrados, atraídos, teletransportados ou lançados; não são imunes a dano/status comuns. Pilares invM=0 contra empurrão e imunes a deslocamento forçado, mas podem andar dentro do território por IA. Tropas e jogadores são deslocáveis. Deslocamento explícito usa distância do golpe × `min(1, sqrt(1/massa))`, não Ten, salvo ficha.
- Investida percorre segmento em velocidade constante, para antes de parede ou corpo bloqueador (se configurado); teleporte valida destino livre, procurando ponto livre mais próximo até 32 u, senão falha sem custo no pré-comprometimento. Não cruzar limite da arena nem entrar em base inimiga. Atordoamento durante investida interrompe deslocamento; teleporte instantâneo já comprometido não volta atrás.
- Congestionamento: reservar posições de nascimento espaçadas, buscar vaga em anéis de 16 u até 256 u, manter unidade em fila de entrada sem perder reserva se ainda não nasceu; tentar a cada tick e atribuir à leva original. Tropas seguem faixa lateral determinada pelo ID, evitam corpos próximos com direção tangencial, replanejam após 1 s travadas. Não existe teto de unidades em campo. Corpos mortos deixam de colidir no tick da morte.
- Gelo: aproximação exponencial da velocidade desejada com constante 0,35 s; sem entrada, desacelerar com mesma constante. Ao sair do gelo volta ao controle normal; não acumular velocidade acima de Vel.

### 22.2 Orçamento inicial de atributos

| Atributo | Referência nível 1 | Crescimento por nível | Faixa típica L20 sem itens |
|---|---:|---:|---:|
| Atk | 50 | 4 | 95–155 |
| SpA | 50 | 4 | 95–155 |
| Vida | 620 | 65 | 1450–2350 |
| Def | 25 | 2 | 45–100 |
| SpD | 25 | 2 | 45–100 |
| Vel | 125 | 0 | 105–145 |
| HVl | 0 | 0 | 0–25 |
| Vamp | 0% | 0 | 0–8% |
| Per | 0 | 0 | 0–15 |
| Reg | 2 | 0,10 | 3–7/s |
| Ene | 100 | 5 | 175–240 |
| ERe | 5 | 0,10 | 5–10/s |
| Amp | 0% | 0 | 0–8% |
| Dur | 0% | 0 | 0–12% |
| AS | 0% | 0 | 0–15% |
| Ten | 0% | 0 | 0–20% |

Faixas são metas, não limites. Os limites da seção 3 são aplicados após modificadores. Bônus relativos de mesma família somam antes da multiplicação; debuffs relativos também somam, com piso zero no fator. Atributos percentuais recebem pontos percentuais explicitamente. Per excedente não gera dano adicional. HVl máximo 200; CD mínimo de qualquer ataque ativo 0,15 s. Sem crítico aleatório. Para efeitos que mudam a Vida/Ene máxima de uma entidade viva, manter proporção, sem emitir evento de cura/dano; nunca ressuscitar com mudança de atributo. Pilares têm H_ref fixo e não recebem modificadores de Vida máxima.

### 22.3 Máquina de estados de ataque

`pronto → preparação → comprometido/execução → recuperação → pronto` (cooldown independente, impede novo compromisso). Entrada mantém no máximo um comando de ataque em buffer por 150 ms; o último comando válido substitui o anterior. M1 segurado repete quando pronto; os outros exigem nova pressão salvo ficha. Não executar dois ataques ativos do mesmo usuário simultaneamente, salvo efeitos já lançados. Uma canalização impede outros ataques; movimento segue ficha. Antes de compromisso, ESC ou CC incapacitante cancela gratuitamente. No compromisso, validar alvo, energia, recarga, status e alcance; consumir energia e iniciar CD. Se alvo pontual não estiver no alcance, limitar posição ao alcance máximo (não teletransportar cursor); alvo selecionado inválido cancela antes de compromisso. Silêncio bloqueia os quatro ataques; enraizamento bloqueia apenas locomoção e golpes de deslocamento. Após compromisso, cancelamento/interrupção não devolve custo; projéteis, zonas e invocações já criados persistem pelo tempo original mesmo após morte, salvo ficha.

Dados de ataque: posição de origem, tipo, atributos ofensivos (Atk, SpA, Amp, Per, AS, Vamp), estágio e clima são fotografados no compromisso; defesa, Dur, Vida atual, escudo e status do alvo são consultados no impacto. Escalonamento por Vida do usuário usa snapshot; por Vida do alvo usa impacto. Modificadores de ataque que dependem de distância usam geometria real. Dano por acerto é calculado em ponto flutuante; HUD arredonda. Projéteis verificam segmentos contínuos contra círculos e paredes, ordenam por primeiro tempo de interseção e ID. Parede vence empate; projétil normal para no primeiro inimigo elegível, atravessa aliados. Ataques de área consideram círculo do alvo tocando área; cones usam interseção geométrica, sem exigir centro inteiro dentro. Não acertar unidades escondidas com ataques direcionados sem visão; ataques de área/projéteis não direcionados podem acertá-las.

### 22.4 Ordem de simulação por tick

1. Ordenar entradas por tick, ID do usuário e sequência; validar presença, função e propriedade. Aplicar expirações, relógio de cooldown, regeneração e XP/ouro passivo (inclusive mortos para XP/ouro).
2. Resolver movimento, colisão, visão, transições de terreno; consumir comandos de ataque, início de preparação e compromissos; atualizar projéteis e zonas.
3. Gerar intenções de dano/cura/status em fila estável por instante de impacto, ID de origem e sequência. Acertos ofensivos já gerados no mesmo instante continuam mesmo se o atacante morrer naquele instante. Processar dano na ordem estável, escudos antes da Vida, morte única ao zerar Vida. Cura posterior não ressuscita. Dano excedente não gera Vamp. Dois golpes fatais simultâneos podem matar os dois jogadores. Duas mortes de pilares finais no mesmo tick resultam empate técnico (exceção de simultaneidade; não é condição alternativa de vitória).
4. Reações: eventos de acerto → dano efetivo → vampirismo/cura → passivas defensivas e ofensivas → morte/recompensa/captura. Passivas são ordenadas por espécie, slots 1–4 e ID de efeito; efeitos desencadeados por reações não podem reativar a mesma cadeia. Profundidade máxima 4, dano refletido não reflete nem ativa Vamp. Invocação herda equipe e atribuição de seu criador, não inventário; cap por ataque, padrão 2 simultâneas por usuário, substituir a mais antiga.
5. Processar mortes e captura antes de levas no mesmo tick, depois surgimentos, reaparecimentos e vitória. Ao encerrar, congelar simulação e recompensas; nenhum novo evento de jogo.

Escudos: físico, especial ou universal, verdadeiro só é absorvido pelo universal. Primeiro consumir o específico compatível, depois universal, ordenando por expiração mais próxima e ID. Escudos da mesma origem renovam duração e mantêm maior saldo; origens diferentes acumulam até 50% da Vida máxima (exceto pilar: 20% H_ref). Cura externa de pilar respeita teto permanente. Invulnerabilidade não absorve recursos. Redução geral de cura se aplica a Vamp e Reg. Morte remove efeitos temporários, escudos e controles, exceto acúmulo permanente expressamente descrito; todos os CDs continuam correndo enquanto morto.

## 23. Mapa lógico, terreno e visão

### 23.1 Geometria inicial fixa

Arena 180×100 tiles (5.760×3.200 u); coordenadas a seguir em tiles, centro do tile `(x+0,5;y+0,5)`. Origem superior esquerda. Espelhar horizontalmente por `x'=179−x`. Área jogável: elipse centrada em (89,5;49,5), raios (88;48), mais corredores de base dentro dela. Fora é parede. A base azul é disco de raio 6 em (12,49); vermelha espelhada. Spawn/retorno no centro. Área protegida é disco de raio 5; loja e cura usam raio 6, proteção somente raio 5. Os corredores das rotas partem de (18,49) / (161,49), sem atravessar base protegida. O último pilar azul em (22,49), vermelho espelhado, é acessível pelo exterior. A distância centro a centro das bases é 155 tiles (4.960 u), aproximadamente 40 s à Vel 125 sem obstáculos.

| Rota | Polilinha central (esquerda → direita) | Largura total |
|---|---|---:|
| Top | (18,49),(28,28),(48,15),(70,9),(109,9),(131,15),(151,28),(161,49) | 7 tiles |
| Mid | (18,49),(55,49),(72,49),(107,49),(124,49),(161,49) | 9 tiles; arena central elíptica 12×9 de raio |
| Bot | (18,49),(28,70),(48,83),(70,89),(109,89),(131,83),(151,70),(161,49) | 7 tiles |

Pilares azuis, em ordem de confronto do inimigo (1 mais distante da base): Top1 (59,12), Top2 (36,23), Mid1 (63,49), Mid2 (40,49), Bot1 (59,86), Bot2 (36,75), Final (22,49). Vermelhos espelhados. Lendários em (89,9), (89,49), (89,89), com bolsões circulares de raio 5 tiles, sem paredes. Ao nascer outro lendário da mesma região, usar primeiro deslocamentos de 3 tiles para leste/oeste, depois norte/sul e diagonais; se ocupados, expandir anéis de 3 tiles e escolher primeiro ponto jogável livre no bioma da rota, em ordem de ângulo crescente. Cada selvagem permanece ancorado no ponto em que nasceu. Não mover um lendário anterior. As regiões são simétricas horizontalmente; Top e Bot são intencionalmente diferentes.

Selvas: todas as áreas internas da elipse fora de corredores e bases, y<49 deserto e y>49 floresta; floresta assombrada é faixa central x=76–103, y=64–77. Trilhas livres de largura 4 tiles conectam, em cada lado, (40,49) a (40,21) e (40,77), (63,49) a (63,11) e (63,87), (72,49) a (89,9) e (89,89); espelhar. Conectar acampamentos à trilha mais próxima por segmento de largura 3 tiles. Áreas de acampamento: disco livre raio 3 tiles. Decorar o restante com obstáculos retangulares espelhados: (32–36,33–38), (49–53,28–34), (57–61,36–40), (75–79,22–29) e seus reflexos vertical/horizontal. Remover obstáculos de corredores, acampamentos, área de pilar (raio 5 tiles) e base. Ordem de geração: limite externo > base e corredores/acampamentos > obstáculos > terreno visual. Nenhuma parede pode cortar corredor. Arbustos em discos de raio 2 tiles nos pontos (34,42),(53,39),(67,32),(74,58),(55,64),(38,59) e espelhos horizontais; excluir paredes e bases. Os detalhes artísticos devem respeitar esta máscara lógica.

### 23.2 Terreno e visão

Top: gelo nas faixas laterais da rota a partir de x=35 até 144, neve visual sem penalidade no centro. Bot: água rasa nas faixas laterais e praia no centro. Mid: metal visual, sem efeito. Selva superior areia; inferior grama, manchas de lama nos discos de raio 2 em (49,65),(66,73) e espelhos; rocha nos arredores dos obstáculos. Lava não ocorre naturalmente, pode ser criada por ataques. Terrenos de efeito usam centro do corpo; paredes usam círculo físico. Imunidades por ficha: tipos Gelo ignoram deslizamento; Água ignora água rasa; Voador ignora lama/água rasa (não parede); Fogo ignora lava; Terra/Pedra/Aço ignoram dano de tempestade de areia. Sem outras imunidades automáticas.

Visão em u: jogável 360, pilar 340, tropa 220, invocado 160, base 250. Selvagens neutros não revelam para equipes. Linha de visão bloqueada por parede (raio de visão não atravessa), amostrar segmento no grid; recalcular 10 Hz e no teleporte. Arbustos: regiões conexas; dentro, unidades revelam outras do mesmo arbusto, fora não vê ocupante salvo ataque ofensivo comprometido nos últimos 2 s ou distância <=24 u. Invisibilidade não é arbusto: detectável a <=40 u ou por revelação explícita; dano sem visão não a cancela automaticamente. Atacar quebra invisibilidade, salvo ficha. Projéteis e efeitos podem ser visíveis mesmo se origem oculta; não revelar ID do usuário oculto ao cliente adversário. Minimap mostra terreno, aliados e inimigos visíveis, última posição de pilar descoberto (ícone apagado sem Vida atual), eventos lendários globais sem Vida fora de visão. Tropas resumidas por densidade quando zoom pequeno. Jogadores mortos compartilham visão aliada, nunca visão adversária.

## 24. Catálogo de efeitos e clima

Todos os valores abaixo são defaults de efeitos; a ficha de ataque pode definir intensidade/duração próprias e indicar categoria. Por origem = mesmo usuário e ataque/efeito. Tick periódico começa após o intervalo, não na aplicação, último tick ocorre se coincidir exatamente com expiração. Dano periódico segue a fórmula de dano; não pode ativar passivas de acerto por padrão.

| Efeito | Default | Acúmulo e regra |
|---|---|---|
| Queimadura | 8 + 0,10 SpA de dano especial Fogo/s, 3 s | maior DPS, renovar duração |
| Envenenamento | 6 + 0,08 SpA de dano especial Veneno/s, 4 s | até 3 pilhas por alvo; renovar pilha mais antiga no teto |
| Sangramento | 8 + 0,12 Atk de dano físico Normal/s, 3 s | até 3 pilhas independentes |
| Lentidão | −25% Vel, 2 s | maior intensidade; limite total −80% fora de imobilização |
| Paralisia | −20% Vel e −20 pontos HVl, 3 s | maior intensidade |
| Atordoamento | 0,8 s | bloqueia movimento/ataques e cancela preparação |
| Enraizamento | 1,2 s | bloqueia movimento e deslocamentos voluntários |
| Silenciamento | 1,2 s | bloqueia os quatro ataques, não movimento |
| Sono | 2 s | qualquer dano efetivo encerra após aplicar; não quebra por tick periódico |
| Congelamento | 1 s | bloqueia ações; sem quebra automática por Fogo |
| Medo | 0,8 s | mover afastando-se da origem a 75% Vel; sem ataques |
| Provocação | 1 s | mover para origem; tentar M1 se estiver ao alcance |
| Confusão | 1,5 s | direção da mira desviada 30° no sentido definido por RNG do servidor na aplicação; movimento normal |
| Vulnerabilidade | −10 pp Dur, 3 s | maior intensidade |
| Fraqueza | −15 pp Amp, 3 s | maior intensidade |
| Ferida grave | −30% cura recebida, 4 s | maior intensidade |
| Escudo | 80 + 0,4 SpA, 3 s | universal; seção 22 |
| Aceleração | +20% Vel, 2 s | maior intensidade |
| Fortificação | +20 Def/SpD, 3 s | maior intensidade |
| Invulnerabilidade | 0,5 s | impede dano; CC ainda aplicável salvo ficha |
| Invisibilidade | 2 s | não acumula; regras da visão |
| Repulsão | 48 u em 0,15 s | respeita massa e paredes |
| Atração | 48 u em 0,15 s | respeita massa e paredes |

CC incapacitante: atordoamento, enraizamento, silêncio, sono, congelamento, medo e provocação. Ten reduz duração desses efeitos; reduz intensidade de lentidão, paralisia, confusão, vulnerabilidade, fraqueza e ferida grave. Não reduz dano periódico, escudos, invisibilidade e terreno permanente. Reaplicar CC do mesmo tipo estende até o maior término, nunca soma durações; ainda conta na janela de resistência. CC diferentes coexistem, prioridade de movimento: congelamento/sono/atordoamento > medo > provocação > raiz > movimento normal; raiz também impede movimento forçado por medo/provocação (não repulsão). Janela móvel de 6 s, fatores 1/0,70/0,40. Sem duração mínima artificial; expiração arredondada para cima ao tick. Purificação remove debuffs temporários (não dano já sofrido, clima/terreno, nem memória de CC); se um ataque indicar purificação seletiva, somente as categorias indicadas. Nenhum botão universal de purificação.

Climas iniciais: Top nevasca, Mid normal, Bot chuva, deserto tempestade de areia, floresta normal, floresta assombrada névoa. A zona das bases é normal e protegida. Tempestade de areia: −20% visão, 2 de dano verdadeiro ambiental/s a não imunes (não gera XP/Vamp); névoa −30% visão. Sol intenso e tempestade elétrica surgem por ataques/passivas que os criem; demais efeitos conforme seção 11. Prioridade: base > clima temporário (mais recente, depois ID) > clima fixo. Terrenos temporários substituem efeito lógico por célula (mais recente vence), expiração restaura o anterior; paredes nunca viram piso. Lava 12 dano verdadeiro/s; lama −20% Vel, água −10% Vel. Não há reação elemental em cadeia automática.

## 25. Pokémon jogáveis — fichas e árvores completas por regras

### 25.1 Fichas de atributos

A forma de referência identifica a linha; iniciar na primeira forma quando houver evolução. Cada célula `base/crescimento` determina os valores nos níveis 1–20. Campos em percentuais são pontos percentuais. Os atributos omitidos na tabela complementar têm base e crescimento zero. Tipos de combate ficam fixos para a linha. Os valores são decisões de design inicial, não dados dos jogos oficiais.

| Linha / tipos | Porte/massa | Vida | Atk | SpA | Def | SpD | Vel | Reg | Ene | ERe | Função |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Froakie→Frogadier→Greninja / Água, Sombrio | M/0,9 | 550/56 | 58/4,4 | 45/3,6 | 18/1,7 | 20/1,7 | 140/0 | 2/0,08 | 100/5 | 5,5/0,1 | assassino móvel |
| Fennekin→Braixen→Delphox / Fogo, Psíquico | M/0,9 | 520/53 | 30/2 | 72/5 | 16/1,5 | 27/2 | 124/0 | 1,8/0,08 | 125/6 | 6/0,15 | mago de área |
| Chespin→Quilladin→Chesnaught / Grama, Lutador | G/2,2 | 760/78 | 55/4 | 25/2 | 42/3 | 30/2,5 | 112/0 | 3/0,15 | 100/4 | 5/0,1 | tanque protetor |
| Phantump→Trevenant / Fantasma, Grama | G/2 | 700/75 | 51/3,8 | 55/4 | 34/2,6 | 35/2,6 | 115/0 | 3,5/0,16 | 110/5 | 5/0,1 | controle/sustentação |
| Noibat→Noivern / Voador, Dragão | M/1,1 | 570/57 | 39/3 | 65/4,8 | 20/1,7 | 23/1,9 | 138/0 | 2/0,1 | 115/5 | 6/0,1 | artilharia móvel |
| Hawlucha / Lutador, Voador | M/1,1 | 625/66 | 66/4,7 | 28/2 | 27/2 | 21/1,8 | 136/0 | 2,5/0,1 | 100/5 | 5,5/0,1 | duelista |
| Munchlax→Snorlax / Normal | XL/4 | 850/82 | 53/4 | 24/2 | 39/3 | 43/3 | 105/0 | 4/0,16 | 100/4 | 4,5/0,1 | tanque pesado |
| Zeraora / Elétrico | M/1 | 565/58 | 65/4,7 | 35/2,8 | 20/1,8 | 18/1,7 | 145/0 | 2/0,08 | 105/5 | 6/0,1 | assassino físico |
| Mewtwo / Psíquico | M/1,2 | 590/60 | 38/3 | 75/5 | 23/1,9 | 28/2,1 | 125/0 | 2/0,1 | 130/6 | 6/0,15 | controle/explosão |
| Diancie / Pedra, Fada | M/1,5 | 650/70 | 35/2,5 | 58/4,2 | 38/2,8 | 42/3 | 116/0 | 2,8/0,12 | 120/5 | 6/0,12 | suporte defensivo |
| Linha | HVl | Vamp | Per | Amp | Dur | AS | Ten |
|---|---:|---:|---:|---:|---:|---:|---:|
| Greninja | 8/0,5 | 0/0 | 3/0,3 | 0/0 | 0/0 | 5/0,3 | 0/0 |
| Delphox | 0/0 | 0/0 | 2/0,3 | 2/0,2 | 0/0 | 0/0 | 0/0 |
| Chesnaught | 0/0 | 0/0 | 0/0 | 0/0 | 4/0,2 | 0/0 | 8/0,3 |
| Trevenant | 0/0 | 4/0,1 | 0/0 | 0/0 | 2/0,2 | 8/0,2 | 5/0,3 |
| Noivern | 0/0 | 0/0 | 3/0,2 | 0/0 | 0/0 | 0/0 | 0/0 |
| Hawlucha | 10/0,5 | 2/0,15 | 3/0,3 | 0/0 | 0/0 | 5/0,2 | 5/0,2 |
| Snorlax | 0/0 | 0/0 | 0/0 | 0/0 | 5/0,25 | 0/0 | 12/0,35 |
| Zeraora | 10/0,6 | 0/0 | 5/0,3 | 0/0 | 0/0 | 10/0,25 | 0/0 |
| Mewtwo | 0/0 | 0/0 | 3/0,3 | 2/0,2 | 0/0 | 0/0 | 0/0 |
| Diancie | 0/0 | 0/0 | 0/0 | 0/0 | 3/0,2 | 0/0 | 8/0,3 |

### 25.2 Passivas (uma por linha, sem evolução)

| Linha | Passiva | Regra |
|---|---|---|
| Greninja | Torrent | Ao cruzar para <=30% Vida por dano, +15 pp Amp por 4 s; CD 18 s. |
| Delphox | Blaze | Ao acertar três vezes com ataques ativos distintos em 6 s, próximo ataque especial em até 5 s recebe +15% dano bruto; CD 10 s. |
| Chesnaught | Bulletproof | Projéteis diretos inimigos causam 15% menos dano após multiplicadores; não vale explosão/área. |
| Trevenant | Harvest | A cada 12 s, o primeiro dano que retira Vida de inimigo cura 6% da própria Vida máxima; sujeito à ferida grave. |
| Noivern | Infiltrator | Projéteis próprios passam por escudo e absorção em 15% do dano final; restante resolve normalmente. Não ignora invulnerabilidade. |
| Hawlucha | Unburden | Depois de acertar dois ataques diferentes em 3 s no mesmo inimigo, +20% Vel e +20 HVl por 2 s; CD 7 s. |
| Snorlax | Thick Fat | Dano de ataques Fogo ou Gelo recebido ×0,85 após tipo; sem redução de clima/lava. |
| Zeraora | Volt Absorb | Primeiro golpe Elétrico inimigo em 12 s reduz seu dano em 50% e restaura 12 Ene, sem cura. |
| Mewtwo | Pressure | Primeiro ataque ativo de inimigo que o acerta em cada 5 s por origem cobra +5 Ene do inimigo, até a disponível; não duplica por alvo/tick. |
| Diancie | Clear Body | Reduções de Def/SpD recebidas têm metade da magnitude após Ten; ao conceder escudo ativo a aliado, recebe 25% do escudo por 3 s, CD 5 s. |

### 25.3 Fichas dos 40 ataques iniciais

Notação de dano: F= físico (coeficiente Atk); S= especial (coeficiente SpA); U= utilidade (sem dano); cada fórmula é `B + k × atributo`. Curas/escudos explicitam coeficiente. R é alcance do centro/origem, raio é raio de área, cone tem ângulo total, linha tem largura total. Projéteis padrão 400 u/s, duração R/velocidade; detêm em parede, não perseguem, um acerto por alvo. Todos os ataques M1 têm custo 0 e repetição ao segurar; M2/Shift/E requerem novo clique. Cooldown no compromisso. Tempos em segundos; preparação/recuperação são 0,10/0,12 M1; 0,20/0,20 M2; 0,15/0,20 Shift; 0,35/0,30 E, salvo indicado. Movimento em 70% Vel durante preparação dos ataques de dano, livre na recuperação; preparação de utilidades também 70%; investidas substituem movimento na execução. Mira no cursor, sem travar em alvo automaticamente. Linha e cone são instantâneos após preparação, bloqueados por parede; áreas centradas em ponto exigem linha de visão da origem ao centro (não atravessam parede na aplicação). Áreas próprias são centradas no usuário no momento de execução. Efeitos são aplicados uma vez por alvo ao acertar. Ataques de área sem deslocamento acertam todos os elegíveis; as fichas seguintes prevalecem sobre defaults. Cada árvore usa uma classe de evolução O (ofensiva direta), C (controle), M (mobilidade), S (suporte), Z (zona) definida em 25.4.

| Linha | Slot / ataque / tipo | Categoria; fórmula | Geometria e efeito | CD / Ene | Árvore |
|---|---|---|---|---|---|---|
| Greninja | M1 Water Shuriken / Água | F; 12+0,65 Atk | Projétil R210, largura 14, v520 | 0,75 / 0 | O |
| Greninja | M2 Night Slash / Sombrio | F; 35+1,0 Atk | Cone R95, 100°, sangramento 2 s | 5 / 14 | C |
| Greninja | Shift Quick Attack / Normal | F; 18+0,6 Atk | Investida 120 u em 0,20 s, largura 32, atravessa inimigos | 7 / 15 | M |
| Greninja | E Hydro Pump / Água | S; 70+1,15 SpA | Linha R300 largura 46, repulsão 40 u | 12 / 27 | C |
| Delphox | M1 Ember / Fogo | S; 14+0,65 SpA | Projétil R230, largura 16 | 0,95 / 0 | O |
| Delphox | M2 Psybeam / Psíquico | S; 45+0,9 SpA | Linha R255 largura 32, confusão 1 s | 6 / 15 | C |
| Delphox | Shift Fire Spin / Fogo | S; 12+0,26 SpA por tick | Área R220 raio 58, 3 s, tick 0,75 s, lentidão 15% por 1 s | 9 / 21 | Z |
| Delphox | E Mystical Fire / Fogo | S; 75+1,15 SpA | Projétil R300 explode raio 72, fraqueza 12 pp por 3 s | 14 / 30 | C |
| Chesnaught | M1 Vine Whip / Grama | F; 16+0,7 Atk | Cone R85, 85° | 0,90 / 0 | O |
| Chesnaught | M2 Hammer Arm / Lutador | F; 42+1,0 Atk | Cone R90, 100°, lentidão 30% por 2 s | 5,5 / 13 | C |
| Chesnaught | Shift Spiky Shield / Grama | U; escudo 100+0,10 Vida máxima | Usuário e aliados em raio 60, 3 s; aliados recebem 60% | 10 / 22 | S |
| Chesnaught | E Seed Bomb / Grama | F; 65+1,05 Atk | Área R190 raio 75, enraizar 1,2 s | 13 / 27 | C |
| Trevenant | M1 Shadow Claw / Fantasma | F; 15+0,7 Atk | Cone R82, 100° | 0,90 / 0 | O |
| Trevenant | M2 Horn Leech / Grama | F; 35+0,95 Atk | Linha R115 largura 40; cura 35% dano efetivo de 1º alvo, além de Vamp | 6 / 15 | O |
| Trevenant | Shift Will-O-Wisp / Fogo | S; 10+0,3 SpA | Projétil R190 largura 18, queimadura 3 s, fraqueza 10 pp/3 s | 8 / 18 | C |
| Trevenant | E Forest Curse / Grama | S; 14+0,28 SpA por tick | Área R170 raio 88, 4 s, tick 1 s, lentidão 25%/1,2 s | 14 / 30 | Z |
| Noivern | M1 Air Cutter / Voador | S; 13+0,65 SpA | Projétil R230 largura 22 | 0,85 / 0 | O |
| Noivern | M2 Dragon Pulse / Dragão | S; 45+1,0 SpA | Linha R285 largura 30 | 5,5 / 16 | O |
| Noivern | Shift Acrobatics / Voador | U | Investida 155 u em 0,23 s; +20% Vel por 1 s | 8 / 16 | M |
| Noivern | E Boomburst / Normal | S; 70+1,15 SpA | Círculo próprio raio 115, repulsão 48 u | 13 / 29 | C |
| Hawlucha | M1 Karate Chop / Lutador | F; 12+0,70 Atk | Cone R75, 85° | 0,75 / 0 | O |
| Hawlucha | M2 Flying Press / Lutador | F; 40+0,95 Atk | Investida 100 u em 0,2 s; parar no primeiro inimigo, impacto raio 40 | 5,5 / 15 | M |
| Hawlucha | Shift Aerial Ace / Voador | F; 24+0,7 Atk | Investida 115 u em 0,2 s, atravessa inimigos largura 28 | 7 / 14 | M |
| Hawlucha | E High Jump Kick / Lutador | F; 80+1,25 Atk | Linha R125 largura 34, atordoar 0,8 s; se errar, perde 5% Vida atual sem morrer | 13 / 24 | C |
| Snorlax | M1 Tackle / Normal | F; 20+0,7 Atk | Cone R90, 100° | 1,0 / 0 | O |
| Snorlax | M2 Body Slam / Normal | F; 40+0,85 Atk+0,03 Vida máxima | Área própria raio 82, lentidão 30% por 2 s | 6 / 15 | C |
| Snorlax | Shift Rest / Psíquico | U; cura 12% Vida máxima | Canal 2 s, imóvel, cura ao concluir; dano inimigo cancela sem reembolso | 12 / 22 | S |
| Snorlax | E Heavy Slam / Aço | F; 65+0,95 Atk+0,04 Vida máxima | Investida 95 u em 0,25 s; área raio 68 no final, atordoar 0,9 s | 14 / 28 | M |
| Zeraora | M1 Spark / Elétrico | F; 12+0,68 Atk | Cone R78, 80° | 0,68 / 0 | O |
| Zeraora | M2 Plasma Fists / Elétrico | F; 45+0,95 Atk | Cone R105, 100°, paralisia 2 s | 5 / 15 | C |
| Zeraora | Shift Volt Switch / Elétrico | F; 22+0,6 Atk | Investida 140 u, 0,22 s; atravessa inimigos largura 32 | 7 / 17 | M |
| Zeraora | E Discharge / Elétrico | F; 65+1,15 Atk | Área própria raio 105, lentidão 30% por 2 s | 12 / 28 | C |
| Mewtwo | M1 Confusion / Psíquico | S; 14+0,65 SpA | Projétil R220 largura 18 | 0,9 / 0 | O |
| Mewtwo | M2 Psystrike / Psíquico | S; 45+1,0 SpA | Linha R255 largura 32, usa Def em vez de SpD; tipo permanece | 6 / 16 | O |
| Mewtwo | Shift Teleport / Psíquico | U | Teleporte R140 para posição livre, não atravessa parede | 9 / 18 | M |
| Mewtwo | E Psychic / Psíquico | S; 70+1,1 SpA | Área R230 raio 70, atrai ao centro 45 u e atordoa 0,7 s | 14 / 32 | C |
| Diancie | M1 Rock Throw / Pedra | S; 15+0,65 SpA | Projétil R195 largura 18 | 1,0 / 0 | O |
| Diancie | M2 Diamond Storm / Pedra | S; 43+0,9 SpA | Cone R150, 80°, +15 Def próprio por 3 s | 6 / 16 | O |
| Diancie | Shift Reflect / Psíquico | U; escudo físico 75+0,65 SpA | Área R180 raio 65, aliados e usuário, 4 s | 9 / 22 | S |
| Diancie | E Moonblast / Fada | S; 65+1,1 SpA | Projétil R250 explode raio 65, fraqueza 15 pp por 3 s | 13 / 28 | C |

HVl: k=1 M1, 0,5 M2, 0,35 Shift/E. Golpes sem dano não geram Vamp. Dano de áreas e zonas usa eficiência Vamp correspondente; investida de múltiplos alvos usa área. Golpes de deslocamento respeitam raiz. Rest pode ser cancelado por ESC ou qualquer controle que impeça ataques, com custo perdido. Psystrike é exceção explícita à defesa padrão, não vira dano físico. Não existem cargas iniciais. Uma habilidade pode reutilizar seus dados em outras espécies sem compartilhar instância.

### 25.4 Árvore de cada ataque: 23 nós definidos sem decisões de programador

Cada árvore é uma composição fechada de três escolhas e dois upgrades. Todos os multiplicadores são sobre a ficha original, compostos multiplicativamente entre estágios; reduzir CD/energia não altera dano. Os parâmetros de alcance incluem R e raio/largura/ângulo salvo especificado. Energia arredonda apenas na UI; custo zero permanece zero. Valores de efeito temporário são multiplicados na duração e não magnitude, salvo especificação. Aplicar modificadores ao ataque mesmo se o mesmo ataque for compartilhado. O estágio 2 escolhe A/B conforme a classe abaixo; estágio 3 escolhe 1/2, estágio 4 escolhe a/b, estágio 5 automático. Cada caminho é identificado `slot-A1a`, etc. Isso define os 40×23 nós e 320 maestrias por regras, sem precisar inventar casos individuais na programação. Nomes de UI: nome original + os sufixos acumulados, exemplo Water Shuriken · Penetrante / Preciso / Eficiente.

| Classe | A — primeira especialização | B — segunda especialização |
|---|---|---|
| O | Penetrante: dano bruto ×1,18, CD ×1,12; projétil atravessa 1 alvo adicional com 65% dano no segundo (se não projétil, geometria ×1,10) | Rápido: CD ×0,80, dano ×0,93, preparação ×0,85 |
| C | Incisivo: dano ×1,18, duração CC/debuff ×0,80 | Dominante: duração de CC/debuff ×1,25, geometria ×1,12, dano ×0,90 |
| M | Agressivo: dano existente ×1,22; sem dano, +20 pp Amp próprio por 1,5 s após conclusão; distância ×0,90 | Distante: distância ×1,25, dano existente ×0,85; CD ×1,10 |
| S | Potente: cura/escudo ×1,25, CD ×1,12 | Disponível: CD ×0,80, cura/escudo ×0,90; preparação/canal ×0,90 |
| Z | Persistente: duração ×1,35, dano/tick ×0,90, CD ×1,10 | Extenso: raio ×1,30, dano/tick ×0,90, duração ×0,90 |

Para cada classe e caminho A/B, aplicar a escolha abaixo. Cada etapa oferece troca mecânica, não bônus obrigatório superior em todos os cenários.

| Classe | Estágio 3: 1 — Precisão | Estágio 3: 2 — Alcance |
|---|---|---|
| O | dano ×1,15, largura/ângulo/raio ×0,85 (sem geometria ajustável, R ×0,85) | R ×1,25, dano ×0,92 |
| C | duração CC ×1,15, R ×0,90; se só debuff, duração do debuff | R ×1,20, raio/largura/ângulo ×1,10, duração de efeitos ×0,90 |
| M | CD ×0,85, distância ×0,95 | distância ×1,15, CD ×1,08 |
| S | cura/escudo ×1,15, energia ×1,20; Rest mantém alvo próprio | custo ×0,70, cura/escudo ×0,95 |
| Z | dano/tick ×1,15, raio ×0,90 | R ×1,25, raio ×1,10, dano/tick ×0,92 |
| Estágio | Escolha | Regra |
|---|---|---|
| 4 | a — Eficiente | Energia ×0,75 e preparação ×0,80; se M1 gratuito, CD ×0,90 em vez de desconto. |
| 4 | b — Intenso | Dano bruto ou cura/escudo ×1,12, CD ×1,08; se utilidade de deslocamento sem dano, distância ×1,10 e CD ×1,08. |
| 5 | Final automático | Dano/cura/escudo ×1,10; se não houver, distância ×1,08; CD ×0,95. |
| 6 | Maestria | Caminho a: CD ×0,90. Caminho b: dano/cura/escudo ×1,12; se deslocamento sem dano, distância ×1,12. |

Regras de composição adicionais: CD mínimo 0,15 s; ângulo máximo 180°, geometria nunca negativa; duração de zonas e ticks mantém intervalo original, número de ticks = piso(duração/intervalo), mínimo 1. Investida: modificar distância, mas conservar velocidade (duração derivada), impacto de área não aumenta automaticamente; ataques com salto/teleporte validam geometria nova. Escudos e curas percentuais multiplicam o total, não a Vida máxima. Autodano de Hawlucha não escala. Passiva de espécie não evolui. Reações adicionais descritas no estágio 2 não contam como novos ataques ativos. Aprimoramento durante combate é permitido, exceto no próprio ataque durante preparação/execução (pode escolher quando terminar); não muda instâncias já comprometidas. Cargas futuras: preservar número consumido, limitar ao novo máximo; progresso de recarga preserva proporção. Os pontos normais e de maestria são independentes. A UI mostra as duas escolhas e diferenças-chave; todos os valores após composição e caminho futuro ficam no tooltip/painel P. Bot usa perfis da seção 30.

**Exemplo completo:** Water Shuriken A1a: estágio 2 multiplica dano 1,18/CD 1,12 e atravessa 1 alvo; estágio 3 dano 1,15/largura 0,85; estágio 4 gratuito CD 0,90 e preparação 0,80; estágio 5 dano 1,10/CD 0,95; maestria CD 0,90. O motor gera cada nó de todos os caminhos por esse mesmo algoritmo; nenhuma escolha é sorteada. Os nomes das evoluções e efeitos são determinísticos. O conteúdo inicial não pretende ter 920 mecânicas artesanalmente diferentes, e sim 920 posições de árvore definidas e reproduzíveis.

## 26. Pilares, lendários e selvagens — catálogo inicial

### 26.1 Motor reutilizável para não jogáveis

Cada ficha abaixo possui quatro ataques ativos e uma passiva. Os códigos representam golpes parametrizados; o tipo é o tipo indicado na ficha (se dois, usar o primeiro nos slots 1 e 3, o segundo nos slots 2 e 4), salvo indicação. Escolhem entre ataques pela IA, sem árvores interativas. Dano F usa Atk, S usa SpA. Para cada slot, usar a categoria F se Atk>=SpA, senão S, salvo ataques utilitários. Preparação 0,18/0,35/0,25/0,45 s respectivamente; recuperação 0,20 s, movimento 70% durante preparação. Energia 0/12/16/24 e HVl k=0,8/0,5/0,3/0,3. Projéteis 350 u/s. Ataques sem alvo válido não são comprometidos.

| ID | Nome e execução | Dano bruto / efeito | CD |
|---|---|---|---:|
| J | Jab: cone R80, 85° | 12+0,65 atributo | 1,15 |
| Q | Projétil elemental R190 largura 20 | 15+0,6 atributo | 1,5 |
| H | Golpe pesado: cone R105, 95° | 35+0,9 atributo; lentidão 20%/2s | 6 |
| B | Raio: linha R240 largura 30 | 45+0,9 atributo | 7 |
| P | Pulso: área própria raio 105 | 40+0,8 atributo; repulsão 32u | 8 |
| Z | Zona: área R180 raio 65 por 3s | 10+0,23 atributo/tick, 1s; lentidão 20%/1s | 10 |
| F | Fortificar: próprio | +20 Def/SpD por 4s | 10 |
| S | Escudo: próprio | 70+0,5 SpA, universal 4s | 10 |
| C | Curar: próprio ou aliado mais ferido R100 (inclui próprio) | 50+0,5 SpA; não ressuscita | 12 |
| R | Raiz: área R155 raio 52 | 25+0,55 atributo; enraizamento 1s | 9 |
| T | Choque: projétil R180 largura 22 | 30+0,75 atributo; paralisia 2s | 8 |
| A | Arrasto: cone R125, 70° | 30+0,75 atributo; atração 40u | 9 |
| X | Explosão: área R200 raio 80 | 70+1,1 atributo; queimadura se Fogo, senão lentidão 25%/2s | 15 |
| N | Onda: linha R250 largura 42 | 65+1,0 atributo; repulsão 40u | 14 |
| K | Impacto: área própria raio 90 | 55+0,95 atributo; atordoamento 0,7s | 12 |
| V | Velocidade: próprio | +25% Vel/3s (ancorados recebem +20 HVl em vez de Vel) | 8 |
| W | Clima: área R120 raio 135, 8s | cria clima por tipo: Fogo sol, Água chuva, Gelo nevasca, Elétrico tempestade elétrica, Terra/Pedra areia, Fantasma névoa, outros normal | 20 |
| E | Drenar: cone R95, 90° | 35+0,7 atributo; cura 30% dano efetivo total | 8 |
| I | Míssil em área: projétil R230, explosão raio 55 | 45+0,85 atributo | 9 |
| G | Guarda: próprio e aliados R90 | escudo 50+0,35 SpA por 3s | 12 |

Passivas de referência para não jogáveis (uma por ficha; nomes reutilizáveis): **Armadura** +10 Def; **Mente** +10 SpD; **Colosso** +5 pp Dur; **Frenesi** +15 HVl abaixo de 50% Vida; **Dreno** +8 pp Vamp; **Vigor** +2 Reg; **Reserva** +3 ERe; **Predador** +10 pp AS; **Foco** +5 pp Amp; **Guardião** primeiro dano que cruza 40% Vida concede escudo de 6% Vida máxima por 3s, CD 18s; **Ritmo** +10 HVl; **Ágil** +8 Vel (não movimenta ancorados); **Aura** aliados em 95u ganham +8 Def/SpD, não acumula com outra Aura; **Tenaz** +15 pp Ten; **Reação** ao sofrer dano direto, próximo acerto ativo em 4s causa +12% dano bruto, CD 8s. Passivas fixas aplicam após atributos base e IV. Guardião de pilar usa H_ref em vez de Vida triplicada. Aura não beneficia seu portador. Todas as espécies seguem imunidades da seção 23.

### 26.2 Os 14 pilares

Base de referência no nível 1, não evolui com tempo. Atributos não listados: Vel 80, HVl 0, Vamp 0, Per 0, Reg conforme regra de segmentos, Ene 160, ERe 10, Amp 0, Dur 0, AS 0, Ten 45%. Porte XL, massa 5, raio 32. Posição multiplica Vida de referência, Atk, SpA, Def, SpD por fatores distintos: posição 1 = 1,0 todos; posição 2 = Vida 1,35, ofensivos 1,25, defensivos 1,15; final = Vida 1,75, ofensivos 1,45, defensivos 1,25. Nunca multiplicar três vezes a Vida de referência duas vezes. Passivas depois de posição.

| Pilar / tipos | H_ref base | Atk | SpA | Def | SpD | 4 golpes (1/2/3/4) | Passiva |
|---|---:|---:|---:|---:|---:|---|---|
| Regirock / Pedra | 960 | 68 | 40 | 72 | 42 | J H F K | Armadura |
| Regice / Gelo | 850 | 40 | 72 | 42 | 75 | Q B Z X | Mente |
| Registeel / Aço | 930 | 55 | 55 | 65 | 65 | J H S P | Colosso |
| Regieleki / Elétrico | 730 | 62 | 65 | 32 | 35 | Q T V N | Ritmo |
| Regidrago / Dragão | 1080 | 60 | 65 | 38 | 38 | Q B P X | Guardião |
| Regigigas / Normal | 1050 | 80 | 32 | 58 | 55 | J H F K | Reação |
| Tapu Koko / Elétrico,Fada | 800 | 68 | 52 | 42 | 45 | J T W N | Foco |
| Tapu Lele / Psíquico,Fada | 780 | 35 | 82 | 35 | 60 | Q B R X | Mente |
| Tapu Bulu / Grama,Fada | 1000 | 74 | 38 | 62 | 46 | J E G K | Aura |
| Tapu Fini / Água,Fada | 890 | 40 | 65 | 48 | 65 | Q S C Z | Guardião |
| Wo-Chien / Sombrio,Grama | 1020 | 43 | 57 | 65 | 62 | Q R E Z | Vigor |
| Chien-Pao / Sombrio,Gelo | 780 | 82 | 32 | 42 | 34 | J H V K | Frenesi |
| Ting-Lu / Sombrio,Terra | 1150 | 68 | 32 | 66 | 60 | J P F N | Tenaz |
| Chi-Yu / Sombrio,Fogo | 740 | 30 | 88 | 33 | 58 | Q B W X | Foco |

Território: raio 130 u do ponto inicial, perseguição até limite, ataque em qualquer posição do território, volta ao centro sem alvo por 2s. Alvos: tropa inimiga a<=180 u primeiro, depois jogável que tenha atacado o pilar nos últimos 3s, depois mais próximo. Sem atacar neutros por padrão. Nunca cruzar base protegida. Escudo externo limitado conforme seção 22; cura limitada por segmento; pilar ancorado a deslocamento forçado. A proteção de 50% desaparece se tropa gratuita ou capturada inimiga viva estiver a<=220 u (invocado não conta). Segundo pilar e final surgem 5s após condição, aviso global, círculo de nascimento. Ao surgir, deslocar entidades móveis sobrepostas pela menor correção livre até 80u, sem dano; invulnerável apenas durante animação de 1s. Ao cair, recompensas e contagem uma única vez. Jogáveis podem repetir em qualquer equipe, mas os pilares continuam exclusivos no draft.

### 26.3 Lendários de evento

Valores base abaixo são no nível 1. Nível no nascimento = min(20, 1+floor(minuto/2)). Atributos de Vida/Atk/SpA/Def/SpD recebem crescimento percentual linear sobre base: Vida +5% por nível acima de 1, ofensivos +4%, defensivos +3%. Vel de tropa 110 u/s (G) ou 100 (XL), Reg 2, Ene 160+3(L−1), ERe 8, Ten 25%, demais zero. Forma selvagem ancorada, forma de tropa mantém espécie e nível capturado, multiplica Vida por 0,70 e ofensivos por 0,85 antes de IV (defensivos intactos), evitando que uma captura equivalha a dois pilares. Lendário selvagem possui raio de agressão 235 u, pode usar golpes conforme alcance, sem perseguir; não regenera segmentos. Lendários do Mid têm base substancialmente superior e porte XL (massa 4, raio 32); laterais porte G (massa 2, raio 23).

| Região / espécie / tipos | Vida | Atk | SpA | Def | SpD | Golpes | Passiva |
|---|---:|---:|---:|---:|---:|---|---|
| Top Articuno / Gelo,Voador | 1450 | 50 | 75 | 48 | 65 | Q Z W N | Mente |
| Top Moltres / Fogo,Voador | 1400 | 65 | 80 | 45 | 50 | Q I W X | Foco |
| Top Zapdos / Elétrico,Voador | 1420 | 62 | 78 | 48 | 52 | Q T V N | Ritmo |
| Top Latios / Dragão,Psíquico | 1360 | 48 | 85 | 40 | 58 | Q B V X | Foco |
| Top Latias / Dragão,Psíquico | 1510 | 42 | 73 | 45 | 68 | Q B S G | Guardião |
| Top Xerneas / Fada | 1650 | 55 | 78 | 50 | 65 | Q G C X | Aura |
| Mid Rayquaza / Dragão,Voador | 2500 | 108 | 92 | 68 | 65 | J B P N | Frenesi |
| Mid Palkia / Água,Dragão | 2450 | 85 | 112 | 65 | 72 | Q B I X | Foco |
| Mid Dialga / Aço,Dragão | 2700 | 85 | 100 | 90 | 70 | Q T F N | Armadura |
| Mid Giratina / Fantasma,Dragão | 2950 | 90 | 90 | 80 | 80 | J A Z X | Colosso |
| Mid Groudon / Terra | 2800 | 115 | 65 | 95 | 60 | J P W K | Tenaz |
| Mid Kyogre / Água | 2600 | 65 | 115 | 60 | 95 | Q B W N | Mente |
| Bot Entei / Fogo | 1580 | 78 | 57 | 55 | 43 | J H W X | Frenesi |
| Bot Suicune / Água | 1600 | 45 | 72 | 62 | 65 | Q B C N | Vigor |
| Bot Raikou / Elétrico | 1380 | 50 | 82 | 42 | 53 | Q T V N | Ritmo |
| Bot Volcanion / Fogo,Água | 1550 | 66 | 78 | 60 | 48 | Q I Z X | Colosso |
| Bot Heatran / Fogo,Aço | 1680 | 55 | 74 | 70 | 60 | Q I F X | Armadura |
| Bot Yveltal / Sombrio,Voador | 1550 | 72 | 76 | 55 | 53 | Q E A N | Dreno |

Eventos: cronograma da seção 9 permanece. Avisar todos 15s antes do evento (local, não espécie); no spawn revelar espécie no minimapa, som e mensagem global; captura global informa equipe e espécie, IV somente equipe dona. Recompensas: lateral 240 G/260 XP; Mid 400 G/420 XP, multiplicadas por `1+0,025×(nível−1)` antes de compartilhar. Sem respawn; jogo continua normalmente após minuto 48, sem novo evento lendário. Se várias espécies coexistirem, cada uma tem entidade, Vida e último golpe independentes.

### 26.4 Acampamentos e tropas gratuitas

18 pontos comuns (8 espelhados por lado + 2 centrais). Tabelas usam coordenadas de tile; duplicar os oito primeiros horizontalmente. Os dois centrais são únicos. Cada ponto tem um Pokémon, respawn individual após morte. Não se movem; agressão = menor distância até centro de alvo vivo elegível, empate por ID. Podem atacar jogáveis, tropas ou invocados das duas equipes. A IA não busca alvo fora de raio. Fora de combate por 8s, regeneram 4% Vida máxima/s, sem reset instantâneo. Não restaurar Vida se houver inimigo elegível dentro do raio. Lendários regeneram 1,5%/s após 10s. Nível comum no nascimento = min(20, 1+floor(minuto/2)), mesmo crescimento percentual de lendários. Capturada comum mantém 100% de Vida e ofensivos antes do IV, demais atributos preservados.

| Ponto (lado azul ou central) | Espécie/tipos | Dificuldade | Vida/Atk/SpA/Def/SpD base | Porte | Golpes | Passiva |
|---|---|---|---|---|---|---|
| (34,35) | Sandshrew / Terra | P | 320/36/18/25/18 | P | J H F V | Armadura |
| (52,24) | Cacnea / Grama | P | 310/33/30/18/18 | P | J Q R E | Predador |
| (62,35) | Trapinch / Terra | M | 470/51/22/30/22 | M | J H A K | Reação |
| (76,18) | Krookodile / Terra,Sombrio | G | 720/67/32/42/32 | G | J H P K | Frenesi |
| (34,64) | Shroomish / Grama | P | 320/25/34/20/23 | P | Q R Z C | Vigor |
| (52,75) | Hoothoot / Normal,Voador | P | 300/24/35/18/25 | P | Q B V T | Ágil |
| (62,64) | Pumpkaboo / Fantasma,Grama | M | 490/34/50/28/35 | M | Q R E Z | Dreno |
| (76,79) | Ursaring / Normal | G | 740/70/28/42/36 | G | J H F K | Colosso |
| (89,42) | Metagross / Aço,Psíquico | G | 880/72/57/60/48 | G | J B F K | Armadura |
| (90,57) | Hydreigon / Sombrio,Dragão | G | 820/53/77/42/46 | G | Q B I X | Foco |

P/M/G dificuldade: respawn 45/75/120s; aggro 130/165/195u; ouro/XP 40/60,70/90,120/150. Reg 1,5/2/3; Ene 80/100/130 +3 por nível; ERe 5/6/7; Vel de tropa 125/115/105; massa por porte; Ten 0/5/10%; demais atributos zero. Recompensas de comuns e de tropas capturadas aumentam `1+0,025×(L−1)` sobre base. A forma capturada usa mesmo kit e passiva, com IA de tropa. Espécies jogáveis não são automaticamente incluídas nos acampamentos.

Tropas gratuitas: exatamente um de cada espécie da rota, por equipe a cada 20s. Nível = min(20,1+floor(minuto/2)); base e crescimento conforme comuns. Porte P, massa 0,7, Vel 110, Reg 0,5, Ene 60+2(L−1), ERe 4, demais 0. Não possuem IV.

| Rota | Espécie/tipo | Vida/Atk/SpA/Def/SpD | Golpes | Passiva |
|---|---|---|---|---|
| Top | Snorunt / Gelo | 165/20/24/10/10 | Q J T V | Mente |
| Top | Swinub / Gelo,Terra | 190/28/12/12/8 | J H F P | Armadura |
| Mid | Magnemite / Elétrico,Aço | 160/16/28/12/10 | Q T V B | Reserva |
| Mid | Klink / Aço | 200/28/12/14/10 | J H F P | Armadura |
| Bot | Krabby / Água | 190/28/14/14/8 | J H F P | Armadura |
| Bot | Wingull / Água,Voador | 160/16/26/8/12 | Q B V T | Ágil |

Todos os golpes de tropas gratuitas têm dano bruto ×0,6, CC/debuff ×0,5 e cura/escudo ×0,5, inclusive passiva que conceda escudo. Ouro 20 XP 25 sem multiplicador de nível. IA prioriza M1 e usa demais ataques conforme recursos e oportunidades.

## 27. Exército, economia e fluxo da partida

### 27.1 Captura, fila e marcha

Último golpe válido de jogável: equipe e faixa de IV de sua função. Invocado atribui ao dono (inclusive morto ou desconectado). Tropa/pilar aliado: equipe correspondente, IV 30–75, sem crédito individual de captura; se selvagem for morto apenas por ambiente, sem captura ou recompensa. Sorteio inteiro uniforme, servidor com seed de partida. Reserva cheia perde a nova captura (inclusive lendário), sem substituir antiga. A captura entra com nível e IV fixos, vida/energia completas no despacho. Comandante libera qualquer unidade da reserva, inclusive selecionada; confirmação em dois passos para lendário. Não existe negociação, descarte automático ou retorno de tropa em campo. Capturas simultâneas resolvidas por ordem estável de morte; vagas ocupadas até nascer efetivamente. IV só afeta Vida, Atk, SpA, Def, SpD.

Fila: cada rota até 15; contagem soma <=20. Na fronteira do relógio (20,40,60...), travar a última seleção confirmada pelo servidor. Se não couber fisicamente, tentativa pendente mantém vaga e marca `em despacho`; não pode selecionar de novo. Posição inicial é junto ao início da rota, espaçamento >= soma de raios + 4u, linhas de até 5 unidades, prioridade das gratuitas e depois ordem de seleção. Não permitir spawn dentro de base protegida. Formação não tem buffs; marcha usa Vel real. Capturadas grandes ficam no centro e menores em faixas laterais. Tropas seguem polilinha; desviam obstáculos via A* no grid e retornam à rota. Perseguem até 120 u de distância perpendicular da rota e até 180 u do ponto em que iniciaram combate; desistem após 3s sem alvo. Prioridade: tropa hostil que causou dano nos últimos 3s, inimigo a alcance, pilar; desempate menor distância/ID. Não atacar neutro de propósito salvo se ele causar dano à tropa nos últimos 3s. Curadores priorizam aliado ferido a <=40% Vida, incluindo pilares, e depois marcham.

Rotas conquistadas: redirecionar tropas existentes e novas levas atribuídas para a rota restante cujo pilar ativo tenha menor distância navegável; empate Mid > Top > Bot. Usar conexões do mapa, não atravessar parede. Se todas conquistadas, marchar ao pilar final. Nenhum teto de tropas em campo. Envio automático opcional (desligado inicialmente): a cada 20s, calcular pressão por rota = (Vida efetiva inimiga em tropas visíveis + Vida restante do pilar/3 − Vida efetiva aliada em tropas)/500; adicionar 2 se pilar aliado daquela rota sob ataque e 1 se nenhum aliado jogável na região. Ordenar por maior pressão; preencher unidades não selecionadas da reserva até 15 por rota, preservando escolhas manuais. Lendários não são enviados automaticamente até reserva >=18 ou comandante bot; nesse caso priorizar Mid se ainda ativo, senão maior pressão. Comandante humano pode desativar automático imediatamente. Desconexão transfere autoridade temporária ao bot; reconexão restaura sem apagar a fila. Não há transferência voluntária de função após início.

### 27.2 Economia e progressão-alvo

XP passiva 0,75/s, ouro passivo 2/s, inclusive morto ou temporariamente desconectado. Ouro inicial 300. Para mortes não-pilar, elegível para XP: jogável vivo da equipe vencedora dentro de 360u do alvo no instante da morte, mais dono do último golpe válido independente de distância e estado vivo. Ouro: mesmos elegíveis; se último golpe jogável/dono de invocado, 70% a ele e 30% aos demais; sozinho recebe 100%; se tropa/pilar, dividir igualmente. Sem elegíveis, não distribuir. Assistência de jogador morto/fora do raio: se causou dano efetivo, CC ou cura/escudo ao aliado que causou dano no alvo nos últimos 8s, registra assistência no placar, mas só recebe recompensa se elegível por raio/último golpe. Recompensas coletivas dos pilares para todos os seis inclusive mortos, sem divisão. Comandante recebe 70% XP de qualquer selvagem inclusive lendário; ouro igual. Tropas capturadas concedem ouro/XP conforme dificuldade original: 30/30 pequeno, 45/45 médio, 60/60 grande, 90/90 lendário lateral, 150/150 Mid, com multiplicador de nível da seção 26. Não recapturáveis. Invocados não concedem ouro/XP para impedir farm, nem contam como tropas para proteção de pilar. Jogável: XP 150; ouro 200 mais recompensa extra `min(250, 35×max(0, streak−2)+0,08×max(0, ouro_total_ganho_alvo−mediana_ouro_total_dos_adversários))`; arredondar ouro apenas na exibição. Streak conta eliminações desde última morte; assistência não conta; bônus de vantagem não afeta XP. Sem ouro negativo.

| Minuto | Nível-alvo de jogador ativo (faixa, não garantia) | Ouro total ganho esperado (inclui inicial) |
|---:|---|---:|
| 0 | 1 | 300 |
| 5 | 4–6 | 1.100–1.700 |
| 10 | 7–10 | 2.000–3.000 |
| 15 | 10–13 | 3.000–4.300 |
| 20 | 13–16 | 4.000–5.700 |
| 25 | 16–19 | 5.000–7.000 |
| 30 | 18–20 | 6.000–8.400 |

Com 4 completos, custo 4.200 G; a compra depende de retorno à base. Ouro excedente pode comprar/reservar alternativas e vender/trocar; não existe item superior ou consumo para converter ouro em atributos ilimitados. Itens são complementares e devem ser recalibrados se dominarem as árvores de ataque.

### 27.3 Morte, base e partida

Respawn pela fórmula da seção 14, em centro de base; proteção da própria área de base, sem invulnerabilidade adicional ao sair. Inimigo não entra no disco protegido nem por deslocamento, ataque hostil que cruza o limite é bloqueado (explosão externa não atinge protegido); aliado dentro do disco não acerta alvo externo, nem cura aliado externo. Efeitos hostis anteriores removidos ao retornar/renascer, não simplesmente ao entrar andando; proteção impede seus ticks enquanto dentro. Regeneração extra em raio 6, mas proteção em raio 5. Retorno B exige vivo; mover, qualquer dano efetivo ou absorvido, CC incapacitante, ataque ou ESC cancela; completar 6s teleporta, remove efeitos hostis temporários e inicia cura. Não pausa cooldown. Morto pode aprimorar ataques e gerir exército, consultar loja mas não comprar/vender/fundir; câmera alterna entre aliados vivos por clique no retrato, default último ponto de morte por 2s e depois base. Pings continuam possíveis.

Fluxo de entrada, escolha de funções, draft, carregamento e preparação: exclusivamente seção 32. Não existem host, código de sala, seleção privada ou bloqueio de personagem por equipe na V1. Sem pausa, rendição ou limite de tempo. Empate por morte simultânea dos finais; falha fatal/abandono encerra sem vencedor e sem pontuação. O pós-jogo retorna ao menu.

## 28. Catálogo integral de itens e passivas

### 28.1 Sistema de composição fechado

Os 10 básicos constam da seção 13. Todos os 55 pares e 220 trios são válidos, inclusive repetições. O ID canônico é a concatenação ordenada pela ordem V,A,S,D,R,M,H,P,L,E; por exemplo VVA, nunca AVV. Nome de par = `Núcleo de [nome do primeiro] + [nome do segundo]`, nome de trio = `[nome da passiva] (ID)`; básicos mantêm o nome simples. Ícones de itens: silhueta de cristal de 1/2/3 facetas, cada faceta com cor do componente na ordem canônica; duplicatas usam o mesmo símbolo repetido, borda de bronze/prata/dourada para estágios. Ícones precisam ser legíveis sem cor: V coração, A espada, S estrela, D escudo, R escudo com estrela, M asa, H relógio, P ponta, L gota, E raio. Mostrar símbolos dentro de cada faceta.

Bônus de atributos = soma dos básicos multiplicada por fator de estágio (seção 13). A passiva de cada completo é produzida por três módulos ordenados (gatilho do primeiro, benefício do segundo, assinatura do terceiro). A ordenação garante uma única definição por multiconjunto; não há escolha de orientação, rolagem ou dependência do caminho de fusão. O gerador da seção 28.4 define **220 passivas**. São distintas pela combinação de gatilho, benefício e assinatura, não 220 scripts independentes. Esta é a decisão de produção para cumprir a exclusividade com um motor simples.

### 28.2 Gatilhos (primeiro componente)

Eventos de ataque exigem golpe ativo próprio que remova Vida de inimigo ou selvagem; dano periódico, reflexão, passiva e ambiente não contam. O CD interno começa apenas quando o benefício é aplicado, por proprietário e ID da receita. Uma cópia extra da mesma receita soma seus atributos, mas não duplica a passiva; o CD compartilhado persiste ao trocar/remover/re-equipar. Passivas diferentes podem disparar juntas, efeitos de mesma família obedecem as regras abaixo. Morte remove buffs, mas não reinicia CD. Sem disparar em base protegida. Gatilho com alvo ou aliado exige entidade elegível no momento do evento.

| ID | Gatilho | CD base |
|---|---|---:|
| V | Cruzar de >50% para <=50% Vida após dano hostil | 18 s |
| A | Terceiro acerto ativo em inimigo/selvagem em até 5 s; cada ataque conta uma vez | 12 s |
| S | Acertar pela primeira vez em 4 s após comprometer M2 ou E | 12 s |
| D | Sofrer dano físico direto que retire Vida | 14 s |
| R | Sofrer dano especial direto que retire Vida | 14 s |
| M | Percorrer 200 u por movimento voluntário acumulado desde último gatilho, sem retorno/teleporte | 14 s |
| H | Comprometer três ataques distintos em 6 s; limpar conjunto no gatilho | 12 s |
| P | Causar dano direto a inimigo com Def ou SpD >=60 | 12 s |
| L | Curar a si por Vamp em pelo menos 10 Vida efetiva num acerto | 14 s |
| E | Cruzar para <=35% Ene por compromisso de ataque | 18 s |

Contadores de acerto/movimento são mantidos somente enquanto equipado; quando CD termina, reiniciar para exigir novos eventos. Não disparar por troca de atributos/itens. S e H contam apenas compromisso válido de ataque próprio; para S, registrar compromisso e primeiro impacto correspondente; não usar acerto de M1 como substituto.

### 28.3 Benefícios (segundo componente) e assinaturas (terceiro)

| ID | Benefício base | Duração base |
|---|---|---:|
| V | Escudo universal de 5% Vida máxima | 3 s |
| A | +12% Atk relativo | 3 s |
| S | +12% SpA relativo | 3 s |
| D | +18 Def e +8 SpD | 4 s |
| R | +8 Def e +18 SpD | 4 s |
| M | +18% Vel relativo | 2,5 s |
| H | +24 HVl | 3 s |
| P | +18 Per | 3 s |
| L | +10 pp Vamp e +2 Reg | 3 s |
| E | Restaurar 12 Ene e +3 ERe | 3 s |

Assinatura modifica todos os números de benefício exceto a duração (incluindo restauração instantânea), e duração, e CD. Valores diferentes garantem que nenhuma receita com mesmo gatilho/benefício tenha assinatura idêntica. Se assinatura E, adicionalmente +2 ERe em tropas aliadas até 140 u durante duração, não acumula com outra assinatura E da equipe; isso permite item de exército acessível a qualquer jogável. Se assinatura V, escudo adicional de 15 + 1% Vida máxima a tropa aliada mais próxima em 140 u, duração da assinatura, quando existir. As demais assinaturas afetam apenas o proprietário. Trocas de benefício preservam as categorias dos atributos.

| ID | Nome da assinatura | Fator benefício | Fator duração | Fator CD |
|---|---|---:|---:|---:|
| V | Bastião | 1,00 | 1,00 | 1,00 |
| A | Impacto | 1,25 | 0,80 | 1,12 |
| S | Fulgor | 1,15 | 1,10 | 1,15 |
| D | Guarda | 0,90 | 1,35 | 1,05 |
| R | Âmbar | 0,95 | 1,20 | 0,98 |
| M | Vento | 0,85 | 0,85 | 0,75 |
| H | Ritmo | 0,90 | 1,00 | 0,85 |
| P | Lâmina | 1,35 | 0,65 | 1,20 |
| L | Pulso | 1,05 | 1,25 | 1,18 |
| E | Companhia | 0,85 | 1,15 | 1,00 |

Buffs de receitas distintas somam pontos/percentuais relativos, com os limites universais. Escudos de receitas diferentes obedecem teto e ordem da seção 22. Não reativar por efeito de outro item. Trocar de slot durante efeito remove buff daquela receita se nenhuma cópia equipada; cooldown persiste. Nenhum benefício de item passivo afeta ouro/XP diretamente. Exemplo VVA: ao cruzar 50% Vida, escudo de 6,25% Vida máxima por 2,4s, CD 20,16s. VVV: escudo de 5% por 3s, CD 18s e escudo à tropa próxima. Valores são exibidos com precisão de uma casa decimal e calculados sem arredondamento.

### 28.4 Catálogo gerado (equivalente integral às 220 linhas da V3)

Não escrever 220 objetos repetidos. Para índices `0 <= i <= j <= k < 10` na ordem `V,A,S,D,R,M,H,P,L,E`, gerar receita de trio `ids[i]+ids[j]+ids[k]`; pares usam `i<=j`, básicos `i`. Produz 10 + 55 + 220 = 285 IDs exclusivos. Para o trio, nome `gatilho[i] / benefício[j] / assinatura[k]`, fator de benefício = assinatura[k], duração = duração_base[j] × fator_duração[k], CD = CD_base[i] × fator_CD[k]. Os custos e atributos continuam definidos em 13 e os efeitos de tropa em 28.3. A tabela de nomes preserva os rótulos do catálogo anterior; não há mudança mecânica.

| ID | Nome de gatilho | Nome de benefício | Nome de assinatura |
|---|---|---|---|
| V | Limiar | Escudo | Bastião |
| A | Sequência | Força | Impacto |
| S | Feitiço | Poder | Fulgor |
| D | Impacto físico | Defesa | Guarda |
| R | Impacto especial | Resistência | Âmbar |
| M | Marcha | Velocidade | Vento |
| H | Cadência | Agilidade | Ritmo |
| P | Ruptura | Perfuração | Lâmina |
| L | Dreno | Vampirismo | Pulso |
| E | Reserva | Energia | Companhia |

Ex.: VVA = Limiar / Escudo / Impacto; fator 1,25, duração 2,4 s, CD 20,16 s. Gerar descrição curta do mesmo dado usado pelo motor; detalhes em tooltip. Não enumerar receitas na implementação nem no prompt.

## 29. Interface, experiência do jogador, arte e áudio

### 29.1 Direção visual e comportamento global

Identidade interna: Pokémon — Guerra dos Pilares. Logotipo textual temporário com símbolo de três rotas convergindo para cristal; sem imitar logotipo oficial Pokémon. Visual PMD com interface moderna, grafite e azul-violeta, bordas finas, painéis translúcidos escuros. Fundo #10151F, superfície #1D2635, contorno #46556A, texto #F1F5FA, secundário #A6B5C8, destaque #E8C16B; equipe azul #4CA7FF, vermelha #F16B73, neutral #D9B86C. Aliados também usam círculo sólido, inimigos tracejado, neutros losango; acessibilidade não depende de vermelho/verde. Fonte de interface system-ui/Segoe UI, números tabulares, título em peso 700; pixel art preservada com nearest-neighbor, escala visual nominal 1x no mundo. Texto 14–16px no HUD, 16–18 em menus; alvos de clique >=32px. Não usar caixas de diálogo no centro durante combate sem ação do jogador. Tooltip após 350ms, some ao sair, ESC fecha camada superior antes de cancelar ataque. Nenhum clique de interface atravessa para o mundo, inclusive arraste, scroll e botão direito. Inputs de texto suprimem hotkeys; ao perder foco, limpar teclas pressionadas, sem pausar partida normal. Resoluções desktop a partir de 1024×600; layout projetado em 1600×900, escala HUD configurável 80–120%, responsivo por ancoragem; mínimo efetivo em telas pequenas 80%. Renderizar mundo em viewport inteira, HUD HTML/Canvas independente do zoom. Evitar scroll global do navegador.

### 29.2 Telas da V1 — aparência de jogo, não painel administrativo

```text
Menu → Jogar → Fila → Funções / seleção / draft → Arranjo secreto
     → Carregamento → Preparação → Arena → Resultado → Menu/Jogar de novo
```

| Tela | Composição e comportamento |
|---|---|
| Menu | Fundo de cenário PMD com profundidade, logo próprio central, um botão grande **Jogar**, engrenagem e créditos no canto. Sem conta, formulário, descrição longa, quatro modos, ranking ou texto de status gigante. Pequeno ícone de conexão opcional com tooltip. |
| Fila | Cena continua ao fundo; card pequeno central com animação, `Buscando partida`, pessoas encontradas `n/12`, contador e `Cancelar`. Se offline, mesma tela, espera de 7s e pequena indicação `Contra bots`. |
| Funções | Duas fileiras de seis slots (retratos/ícones), papel atribuído destacado, troca com slot bot disponível. Timeout segue automaticamente. Sem questionário. |
| Seleção e draft | Galeria de 10 retratos (jogáveis repetíveis); destaque da escolha, função, quatro ícones de ataques e passiva no hover. Comandante tem lista dos 14 pilares e timer por escolha; picks automáticos não exigem clique. Outros jogadores escolhem personagem em paralelo e veem draft compacto. |
| Arranjo | Só comandante: minimapa aliado com sete slots e sete retratos; arrastar/clicar para atribuir, `Confirmar`. Demais veem seus próprios aliados e status de pronto, não arranjo rival. |
| Carga | Dois lados com seis retratos, nomes de linha e função; barra/estado; sem texto didático. Preparação de 15s na arena, banner discreto e loja ativa. |
| Arena | Mundo ocupa toda a tela; HUD mínimo e overlays sob demanda (29.3–6). |
| Resultado | Título Vitória/Derrota/Empate/Partida encerrada, duração, placar de pilares e `Jogar de novo` / `Menu`. Estatísticas detalhadas só ao clicar, com tabela K/D/A, dano, cura, ouro, capturas, itens e caminhos. Nenhum XP de conta, pontos, elo, moeda ou desbloqueio. |
| Configurações/créditos | Controles, volume, gráfico, HUD e acessibilidade; créditos completos fora da arena. Persistir somente preferências e token temporário de reconexão. |

**Regra de densidade visual:** priorizar arte, retratos, ícones, barras, espaço livre e feedback de ações. Rótulos com 1–3 palavras, no máximo uma frase de aviso transitório, nada de parágrafos ou documentação na tela inicial, fila, draft ou HUD. Sem painéis de debug, explicações de fórmulas, listas de 16 atributos ou catálogo aberto por padrão. Tooltips mostram detalhes somente por hover/foco; overlay P/C/TAB por ação. Manter o centro livre durante combate; feed compacto e evitar notificações duplicadas. A interface deve lembrar um MOBA de verdade, não uma página web de formulário. Sem botões inertes.

### 29.3 HUD de combate — distribuição exata

Referência em 1600×900 (coordenadas relativas ancoradas, não tamanho obrigatório):

```text
┌───────────────────────────────────────────────────────────────────────────┐
│ Clima/terreno     [ AZUL  0/7 ]  12:48  [ 3/7 VERMELHO ]  Ping/FPS      │
│                                               Avisos de eventos e kills │
│                                                                           │
│                    MUNDO DO JOGO EM TELA INTEIRA                         │
│                barra de vida • Pokémon • indicador de mira               │
│                                                                           │
│ ┌───────────┐          [PASSIVA] [EFEITOS ATIVOS]         ┌─────────────┐ │
│ │ MINIMAPA  │    ┌───────────────────────────────────┐    │ EXÉRCITO    │ │
│ │  220×150  │    │ retrato Nv.   VIDA / ENERGIA / XP │    │ Reserva 8/20│ │
│ │  pings    │    │ M1  M2  Shift  E   + aprimorar    │    │ Campo 24    │ │
│ │           │    │ [1][2][3][4] [5][6]  Ouro | P     │    │ Leva 00:12 C│ │
│ └───────────┘    └───────────────────────────────────┘    └─────────────┘ │
└───────────────────────────────────────────────────────────────────────────┘
```

Margem externa 16px. Topo central 360×44; cada equipe exibe sete pequenos marcadores preenchidos quando derrubou um pilar inimigo, contagem numérica e relógio mm:ss. Tooltip dos marcadores por rota, sem revelar espécie não descoberta. Topo esquerdo: ícones pequenos de clima/terreno (multiplicadores só no tooltip); topo direito: latência discreta, FPS desligado por padrão e feed de até três eliminações (6s, depois fade de 0,4s). Aviso de lendário por faixa de 3s, minimapa pulsa 5s. Inferior esquerda: minimapa 240×150, clique esquerdo posiciona ping selecionado, roda sobre mapa não altera zoom do mundo. Alt+clique abre roda de pings com atacar/recuar/ajuda/defender/selvagem; cooldown global 1s e limite 5 pings/10s por jogador. Clique normal em terreno não move câmera; não há câmera livre durante vida. Minimap mostra cone/retângulo aproximado da câmera, sem ocultar informações por HUD. Pings duram 4s, áudio curto, cor e nome do emissor.

Inferior central: painel largura 460–540px; retrato 64×64, nível com círculo, barras Vida verde clara com número atual/máximo, Ene azul, XP fina dourada com percentual até próximo nível; no 20 mostra MAX. Passiva 40px à esquerda dos quatro slots (56×56) e efeitos acima. Cada ataque exibe ícone, tecla, custo, contorno do tipo, recarga numérica com uma casa abaixo de 10s e arco escuro; falta de energia azul apagado e símbolo; bloqueio por CC cadeado; pronto contorno claro. Ao segurar botão, mostrar mira (linha/cone/círculo) e alcance; M1 repete conforme regra. Projétil com indicador proporcional à hitbox; ataques aliados azuis, inimigos vermelhos com padrões de borda. Não confundir alcance máximo com área de impacto. Hotkey mantida não dispara ao fechar painel; requer nova entrada. Indicador de preparação/canalização acima do personagem e barra horizontal no HUD; retorno B com contagem de 6s.

Pontos de aprimoramento disponíveis: pequeno `+` dourado sobre ataque elegível, número no HUD; clicar abre popover de duas opções acima do slot, sem pausar. Cada opção tem ícone/nome e até duas diferenças-chave; todos os demais valores e árvore completa ficam no tooltip ou em P. Não ocupar o mundo inteiro. Confirmação por clique no card (sem segunda confirmação, escolhas permanentes sinalizadas); estágio 5 mostra botão único; maestria em cor violeta; ataques indisponíveis explicam nível/pontos/cast. Ao fechar sem escolha, pontos permanecem. O painel P também permite consultar árvore completa e aprimorar. Passiva tooltip com descrição e CD interno; ícones de efeitos mostram pilhas e tempo. No máximo 8 ícones visíveis; excedentes em `+N`, tooltip lista todos.

Itens: quatro slots ativos com fundo claro e dois reservas com borda tracejada, separados por divisor e texto. Cada slot mostra símbolos dos componentes e CD da passiva, tooltip com bônus, passiva e estado ativo/inativo; clique abre detalhe da loja, sem ativação. Ouro dourado e atalho P. Inferior direita: card do exército 195×110, reserva, campo, contagem regressiva em segundos; para comandante botão C; para demais, somente consulta da composição e fila aliada. Em telas menores, exército 150px, minimapa 180px e HUD reduz proporcionalmente sem sobrepor. Avisos não bloqueantes acima do card: reserva cheia, lendário perdido, despacho efetuado, erro de seleção, reconexão. Ao morrer, HUD dessaturado, overlay não bloqueante com contador central superior e opção de câmera de aliados; painel P e C continuam acessíveis conforme regras.

### 29.4 Painel P — loja e informação detalhada

Overlay lateral esquerdo de largura min(680px, 58% viewport), altura até 78% da janela, não pausa; minimapa fica visível sempre que possível. Cabeçalho mostra ouro, status `Na base — compras disponíveis` ou `Fora da base — somente consulta`, botão fechar e cinco abas. Aba Loja: coluna de 10 básicos com ícone, nome, preço, stats, botão +; lista de receitas com busca por nome/ID, filtros de atributo, estágio, possíveis agora, passiva; filtros não escondem o inventário. Selecionar item mostra árvore de receita (trio: três básicos e as rotas de par válidas), atributos, passiva calculada, componentes possuídos e custo restante. Inventário de 4+2 sempre no rodapé. Arrastar dois itens um sobre outro abre prévia de fusão, mostra taxa e novo slot, exige confirmar; botão cancelar mantém tudo. Alternativa acessível por selecionar duas cópias e clicar Fundir. Compra de básico exige clique no preço; venda exige confirmação e mostra valor; troca de slot por arraste sem cobrança. Compras e fusões atômicas com estado `processando`, desabilitar somente controles afetados; se servidor recusar, atualizar inventário e motivo. Não comprar diretamente avançados/completos, mas destacar componentes faltantes. A comparação de atributos considera slot ativo/reserva e efeito real após fusão.

Aba Atributos: 16 linhas com valor total, base, nível, itens, passiva, efeitos e limites, descrição ao passar. Aba Ataques: quatro cards expansíveis, árvore 1→2→4→8→8, caminho selecionado destacado, maestrias; dados de hitbox, categoria e escalas. Aba Efeitos: ativos positivos/negativos, origem quando visível, duração/stack, Ten; terreno e clima separados. Aba Estatísticas: próprias em tempo real e resumo de equipe pública; sem detalhes ocultos inimigos. P novamente/ESC fecha. Abrir painel não interrompe movimento se teclas já estiverem pressionadas; clique dentro não ataca; ações de interface não iniciam ataque.

### 29.5 Painel C — comandante

Overlay lateral direito de largura min(550px, 48% viewport), altura 75%, abre sem pausa. Topo: `Reserva n/20`, `Campo n`, relógio global da próxima leva; toggle envio automático com explicação. Grade de 20 espaços (5×4), cada unidade card de 74×82px com retrato, espécie, nível, IV, dificuldade/raridade e estado livre/Top/Mid/Bot/em despacho. IV em números, cor auxiliar: <50 cinza, 50–74 azul, 75–89 violeta, >=90 dourado; lendário borda dourada independente de IV. Seleção múltipla por clique (Ctrl/Shift opcionais), contorno azul e contador. Abaixo três colunas Top/Mid/Bot com contagem `n/15`, ícones de unidades enfileiradas, botão enviar seleção para rota (atribui à próxima leva), botão limpar fila, não despacha agora. Arraste card para coluna também permitido. Ao remover de fila, volta ao estado livre; mudança entre colunas atômica. A 16ª seleção é recusada e nenhuma unidade é perdida. Ao fechar, estado permanece. Botão Liberar com confirmação se lendário ou seleção múltipla; unidade em despacho não liberável. Tooltip mostra atributos após IV, quatro golpes, passiva e perfil de IA. Indicador de pressão de cada rota calculado a partir de informação aliada visível; alerta rota conquistada e redirecionamento automático. Jogador não comandante pode abrir versão read-only; ações de mutação inexistentes. No momento do tick de leva, mostrar `Despachando…`, depois número efetivamente nascido e pendentes, sem bloquear ações futuras sobre outros slots. P e C não ficam abertos juntos; o último atalho alterna o painel. C também funciona morto.

### 29.6 Placar, mundo e feedback

TAB mantido abre placar central translúcido, fecha ao soltar/ESC, mostra ambas as equipes, nível conhecido, K/D/A pública, função e pilares; itens e ouro do próprio time completos, inimigos apenas última observação visível quando revelada (com timestamp), nenhuma reserva adversária. Não habilitar cliques que bloqueiem controle involuntariamente; morte permite clique de aliado em lista separada. Acima de cada Pokémon: barra de Vida por equipe, nível, energia de jogáveis, até 3 efeitos prioritários (CC > escudo > debuff > buff), pilar tem três segmentos e segmentos destruídos em cinza. Barras de tropas menores, ocultar números de tropas distantes e de dano repetido conforme configuração. Dano físico laranja, especial violeta, verdadeiro branco, cura verde com +, escudo absorvido ciano; todos com prefixo/símbolo opcional. Agregar ticks da mesma origem em janela 0,25s. Círculo de seleção aliado sólido e inimigo tracejado, selvagem losango. Captura flutuante mostra espécie e IV somente ao capturador/time; se reserva cheia, `Captura perdida — 20/20`. Evento de segmento de pilar destruído tem animação breve e som, nunca ocupa centro por mais de 1s. Áreas perigosas usam contorno antes do impacto, efeitos não escondem barras. Câmera segue com suavização 0,12s e deslocamento até 80u na direção da mira; viewport de referência 960×540u a zoom 1; zoom 0,9–1,2 em passos 0,05, câmera nunca fora da arena além de margem visual, visão lógica não depende de zoom.

### 29.7 Arte, áudio e acessibilidade

Padrão de cor de ataque por tipo: Normal cinza, Fogo laranja, Água azul, Elétrico amarelo, Grama verde, Gelo ciano, Lutador âmbar, Veneno roxo, Terra ocre, Voador azul-claro, Psíquico magenta, Inseto oliva, Pedra marrom, Fantasma índigo, Dragão azul-violeta, Sombrio cinza-escuro, Aço prata, Fada rosa. Geometria e borda indicam categoria e equipe independentemente da cor. VFX por executor: projétil (rastro e impacto), cone (arco), linha (traço e antecipação), área (círculo/contorno e preenchimento), deslocamento (rastro), cura (partículas ascendentes), escudo (contorno em bolha), clima (partículas leves limitadas). Prioridade visual: indicador telegráfico > efeito de estado > partícula decorativa. Tela de impacto do jogador treme no máximo 3px/100ms, desligável. Sprite Idle/Walk/Attack/Hurt, fallback Attack→Idle, Hurt→flash de 100ms; mortos fade 0,3s; evolução visual 0,8s com brilho, não cancela ações. Animações e sons nunca são necessários à simulação.

Áudio: música instrumental original ou licenciada, menu calmo, arena loop neutro e camadas ambientais por região (vento, areia, floresta, ondas), sem trocar música abruptamente ao atravessar tile. Fades 1,5s. Efeitos por executor: compromisso, impacto, erro/recarga, escudo, cura, captura, leva, lendário, pilar, vitória/derrota, UI. Volume padrão geral 70%, música 35%, efeitos 70%, ambiente 40%, UI 50%; áudio espacial estéreo pela posição na câmera, eventos globais sem pan; cooldown por som repetitivo de 0,15s, máximo 16 vozes simultâneas, priorizar eventos próprios/objetivos. Botão mudo, reduzir movimento/tremor, contraste alto, modo daltônico com padrões, ajustar tamanho HUD, números de dano, partículas 0/50/100%, limite FPS 30/60/120, rebind de teclas e tooltips acessíveis por foco. Sem voz/chat inicial. Assets reais devem ser auditados antes de distribuição; usar placeholders de arte/áudio autorizados quando não houver permissão ou cobertura; não assumir licença comercial de Pokémon.

## 30. IA, rede e operação

### 30.1 IA de não jogáveis

Todas as IAs usam as mesmas funções de validação do motor. Atualizar percepção 5 Hz, movimento a cada tick, decisão de ataque a cada 0,20s. Selecionar alvos conforme as regras de cada categoria; empate por ID. Considerar somente inimigos detectáveis (selvagens detectam pela proximidade, não visão da equipe), salvo ataques em área. Escolher entre ataques prontos com energia e alvo válido: utilidade de cura/escudo quando próprio/aliado abaixo de 40% Vida ou sob foco de 2+ inimigos; fortificação com inimigo a <=100u; clima se atingirá ao menos o próprio usuário e melhora seu tipo; mobilidade quando em perseguição e alvo se afasta; E (slot 4) se acerta >=2 alvos ou alvo jogável/pilar; depois M2, Shift, M1 por dano esperado e alcance. Se nenhum ataque válido, avançar quando móvel ou aguardar quando ancorado. A IA não usa ataque em direção a alvo inexistente. Prever posição com velocidade atual × tempo de preparação/viagem até 0,5s. Evitar andar até ponto inválido, buscar destino livre mais próximo. IA de pilar não persegue além do território; selvagem não se desloca em hipótese alguma. Tropas usam seção 27. Invocados sem perfil específico ficam junto do dono a 50u e atacam alvo mais próximo em 120u, desaparecem ao expirar; se dono morto, ficam no último ponto. Invocados nunca substituem slots de tropas.

### 30.2 Bots jogáveis

FSM com estados: preparação/compras, marchar, farmar, caçar selvagem, combater, recuar, voltar à base, defender, disputar objetivo, pressionar pilar. Percepção a cada 0,20s, planejamento estratégico a cada 1s. Função de lane é ponto inicial, não barreira. Prioridade numérica (maior vence, empate ordem): recuar 100 se Vida<22% ou risco estimado > Vida+escudo; proteger final 95 se ameaçado; defender pilar 80 se duas tropas ou um jogador inimigo visíveis no território; evento lendário 70 se >=2 aliados próximos ou inimigo contestando e força local favorável; lutar 60 se força local >=1,15× adversária ou alvo isolado com Vida<35%; voltar 55 se fora de combate e (Vida<45%, Ene<25% ou ouro>=650); pressionar pilar 50 se tropa aliada presente; farm 40; marchar 20. Selva prioriza acampamento vivo mais próximo na própria região; comandante prioriza captura de dificuldade G quando Vida>55% e tempo até evento>25s. Bots não observam inimigos ocultos, apenas posição vista há <=3s para recuar/evitar, não para ataque direcionado. Avaliação de força local em 360u = soma de (Vida atual + escudos + 2×Atk + 2×SpA) dos jogáveis e 0,4 do equivalente em tropas; pilares contam apenas quando no território. Retirada usa rota livre para pilar/base mais próxima; não avançar contra pilar protegido sem tropas salvo se Vida do pilar<10% e vantagem local >=2. Não perseguir jogável mais de 220u para fora da região se houver objetivo prioritário. Bot de lane mantém-se até 140u atrás da tropa aliada mais avançada, escolhe último golpe de tropa inimiga com menor Vida que seu dano previsto pode finalizar. Quando recuado por 2s sem ameaça, tentar B se distante >500u da base. Comandar conforme 27.1; liberar quando reserva cheia e houver novo objetivo lendário próximo, priorizando menor dificuldade, menor nível e menor IV, sem liberar lendário salvo todos serem lendários (manter mais forte).

Dificuldades não modificam atributos, informação ou regras. Fácil: reação 450ms, atualização tática 0,5s, desvio de mira uniforme ±14°, não antecipa mais de 0,15s, avaliação de luta exige vantagem 1,35; Normal: 220ms, 0,2s, ±7°, antecipação 0,35s, vantagem 1,15; Difícil: 100ms, 0,1s, ±3°, antecipação 0,5s, vantagem 1,05. Movimento via caminho A* e alvo intermediário, kite a 75% do alcance de M1 para artilheiros e aproximação a 80% de alcance para melee; se dentro da hitbox inimiga, buscar direção tangencial livre. Nunca automatizar ataques humanos.

Compras: construir 4 completos com receitas por perfil, comprando componentes em ordem canônica e fundindo quando possível; comprar primeiro básico na preparação. Se receita não puder ser concluída, priorizar componente já possuído e não vender salvo erro de slot; completar um item antes do seguinte. Ordem de receitas e caminhos (M1/M2/Shift/E):

| Linha | Receitas finais (ordem) | Caminhos padrão | Maestria (ordem) |
|---|---|---|---|
| Greninja | AHP, AAM, HHL, VAM | B1a,A1b,B2a,A1b | M1,M2,Shift |
| Delphox | SSP, SSE, VSS, SHH | A2a,A2b,A2a,A2b | E,M2,M1 |
| Chesnaught | VVD, VDR, VVM, VDL | A1a,B1b,A1b,B2a | Shift,E,M2 |
| Trevenant | VSL, VAL, VDR, SLE | B1a,A1b,B1a,A2b | E,M2,Shift |
| Noivern | SSM, SHP, SSE, VSM | B2a,A2b,B2a,B1b | M2,Shift,E |
| Hawlucha | AAH, AHL, VAM, ADP | B1a,A1b,B1a,A1b | M1,M2,E |
| Snorlax | VVV, VDR, VVD, VRR | A1a,B1b,A1b,A1b | Shift,E,M2 |
| Zeraora | AHH, AAP, AML, VAM | B1a,A1b,B2a,A1b | M1,M2,E |
| Mewtwo | SSP, SSE, SHH, VSS | A2a,A1b,B2a,B2b | E,M2,M1 |
| Diancie | VSR, VSD, VSE, SSR | A2a,A1b,A1b,B2a | Shift,E,M2 |

Todas as receitas devem ser canonizadas antes de compra/fusão. Distribuir pontos normais priorizando completar M1, M2, Shift, E por estágio: a cada nível, escolher o primeiro ataque elegível de menor estágio; se nenhum elegível, guardar. Maestrias usam ordem da tabela e esperam se ainda não elegíveis. Bots seguem mesmo gasto de pontos e nível mínimo. Seleção automática por função: Top Chesnaught/Snorlax/Trevenant/Hawlucha, Mid Delphox/Mewtwo/Noivern/Diancie, Bot Greninja/Zeraora/Hawlucha/Diancie, selva Zeraora/Greninja/Trevenant/Hawlucha/Noivern; repetições permitidas; sortear deterministicamente entre as prioridades do papel, sem buscar espécie livre. Para reduzir repetição de bots, preferir uma ainda não usada no próprio time se existir, mas nunca bloquear seleção humana.

### 30.3 Protocolo, conexão e entrega de estado

WS em `/ws`; backend HTTP `/` e `/healthz` com 200 e JSON pequeno (`ok`, `protocolVersion`, `contentVersion`, `accepting`, `activeMatches`). Raiz deve responder sem autenticação: health do LeonServidor consulta `/`. Um processo e um listener em `0.0.0.0:$PORT`, porta padrão 3000 somente quando variável ausente. Não exigir banco, filesystem gravável, conexão externa ou arquivos do cliente para iniciar. `contentVersion` e `protocolVersion` fixados com o código, incrementados quando incompatíveis; mesmo catálogo importado por Worker/servidor. Cliente diferente não entra online; cai em bots antes do draft.

Envelope JSON compacto, union discriminada `type`; sem schema de estado duplicado. Exemplo conceitual de mensagens (campos adicionais permitidos apenas quando declarados):

| Direção | Tipos | Dados essenciais |
|---|---|---|
| C→S | hello / joinQueue / cancelQueue / resume | versões, requestId, token opaco quando existir; nunca escolher equipe por rede fora da fase |
| C→S | chooseRole / pickHero / pickPillar / arrangePillar / ready | seq, IDs autorizados e posição lógica de slot |
| C→S | input | seq, vetor x/y normalizado, mira world x/y, botões pressionados e tick estimado; manter estado por slot |
| C→S | action | seq, tipo de ação: upgrade, buy, sell, fuse, swap, reserveAssign, reserveRelease, autoSend, recall, ping, leave; IDs/argumentos mínimos |
| C→S | ping / pong | nonce e timestamps somente de latência |
| S→C | helloAck / queueState / matched / phaseState | versões, token temporário, n/deadline, matchId, playerId, time/phase, picks e permissões filtradas |
| S→C | snapshot / events / actionResult | tick, ackSeq, view de entidades visíveis, removidos/ocultos, estado próprio e público/aliado; IDs de eventos, ação aceita ou motivo curto |
| S→C | matchResult / unavailable / error | resultado sem pontos, status/erro tipado, possibilidade de retry |

Negociar versões e autorização antes de entrar na fila. Identidade obtida do socket/sessão, não de `playerId` informado em ação. Cada nova sessão usa token aleatório criptográfico (Node crypto), não armazenar em logs ou URL. Token opaco mantido em sessionStorage para reconexão; expira ao abandono ou após a janela de resultado de 30s. Última conexão validada fecha anterior. Uma sessão por aba, não conta. Guest `Jogador 01` etc. atribuído pelo servidor. Comandos de fase errada, IDs inexistentes, NaN/infinito, coordenadas/strings inválidas e seq repetido são recusados; validar payload antes de atuar. Rate limit 60 mensagens/s (burst 120), UI 10/s, 8KB por comando; fechar abusos persistentes. Capacidade de fila e salas conforme seção 32; heartbeat WS ping/pong server-side a cada 5s, fechar após dois sem resposta; durante partida sem input/comunicação válida por 1s bot assume, 250ms zera teclas. Cliente envia input a 30Hz ou mudança e mantém heartbeat/input neutro em jogo. Nenhuma compensação de hitbox retroativa; descartar inputs velhos >300ms quando tick estimado é utilizável, sem confiar em relógio do cliente para ações. WS com `perMessageDeflate` desligado inicialmente; sem streaming SSE ou polling de gameplay.

Snapshots a 15Hz (a cada dois ticks), inicialmente views completas compactas e autocontidas por destinatário, sem replicar catálogo, grade fixa ou histórico inteiro. Lista visível é a fonte de verdade para inclusão/remoção; ocultação remove posição imediatamente da view, inclusive ID de origem de evento se secreto. Incluir tick, posição/velocidade/direção, HP/Ene, nível/forma, animação/cast e efeitos visuais necessários; projéteis e zonas somente se relevantes/visíveis; dados do próprio slot (stats, XP, inventário, cooldowns, ataques), dados aliados permitidos e objetivos/placar públicos. Reservas/arranjos não vazam para rival. Cache de view por time para informação comum + overlay privado de jogador; gerar DTO dedicado, nunca serializar `MatchState`. Eventos críticos separados por ID e ordem; enviar snapshot completo ao reconectar. Não enfileirar snapshots antigos em socket lento: se `bufferedAmount` >256KiB pular snapshot não crítico; se >1MiB persistentemente por 5s, encerrar conexão para reconectar. Não perder resultado, eventos de fase ou confirmação de transação por política de descarte de snapshots.

Cliente interpola entidades remotas 100ms atrás (guardar 2–4 snapshots), prevê só movimento próprio, usa ackSeq para descartar/reaplicar inputs ainda não reconhecidos; erro <32u suavizar em ~100ms, maior snap. Cooldown, levas e timers usam tick/tempo autoritativo. Ping RTT médio 5 amostras a cada 2s, amarelo >150ms, vermelho >300ms, sem número gigante. Ao perder socket, limpar input e iniciar reconexão por token (32). Worker usa mesmo protocolo por structured clone, sem serialização JSON desnecessária.

### 30.4 Desempenho e limites de recurso

Meta, não promessa: 60 FPS no cliente, 30Hz na autoridade (33,3ms/tick), inclusive 12 jogadores e centenas de tropas. Hash espacial 64u para vizinhança/colisão/aggro (não O(n²)); índice de projéteis/zonas, varredura contínua; iteração estável por ID sem ordenar coleções completas em toda consulta. Grade estática de navegação, cache de caminhos por rota e destinos comuns, A* só quando necessário, orçamento de replanejamentos por tick (inicial 8, fila rodada justa), direções de marcha reutilizadas. IA tática a 5Hz por bot e estratégica a 1Hz, escalonar por ID, IA nativa usa cadência conforme perfil. Visão a 10Hz com cache por equipe e máscara em grid; projeção de estado não recalcula visão por cliente. Renderizar/cullar por câmera, tilemap estático em camadas/chunks, reusar sprites e VFX com pool, números de dano agregados; UI atualiza barras por mudança ou a 10Hz, não recriar DOM inteiro por frame.

Sem teto de tropas em campo. Em sobrecarga, limitar VFX, cadência de planejamento e snapshots não críticos, nunca descartar tropas, alterar dano, XP, efeitos ou pular ticks. Monitorar localmente tick médio/p95, entidades, bytes e desconexões no log agregado a cada 30s, sem telemetria externa. Capacidade inicial de uma partida online por processo; configurável `MAX_MATCHES` (padrão 1) e `MAX_QUEUE` (12), manter instâncias isoladas e limpeza completa. Não criar sharding, clusters ou workers de servidor antes de medição futura. Worker local não conta na capacidade do LeonServidor. Não fazer benchmark ou teste de carga nesta entrega.

Dados: IDs estáveis, referência existente, quatro slots por ficha, atributos/unidades explícitos, nenhum placeholder de mecânica. Validação leve de catálogo na inicialização (falha legível se conteúdo incoerente, sem aceitar partida corrompida); não exigir suíte separada. Geradores de árvore/itens em memória compartilhados, não arquivo com centenas de cópias. Contratos do GDD preservados; tabelas de parâmetros são dados, não condicionais de UI.

### 30.5 LeonServidor — integração exata com a estrutura recebida

A versão recebida contém `infraestrutura/agent.py`, `management.py`, `policy.py`, `LEIA-ME.md` e pasta `servidores/`. O código indica imagem Node `node:24-bookworm-slim`, deploy por clone HTTPS público, comandos configuráveis e `PORT`/`HOST` injetados, container uid 1000 com raiz somente leitura, `/data` isolado, rede interna e Cloudflare Tunnel HTTP/WebSocket opcional. O health verifica HTTP na raiz. Não há necessidade de modificar LeonServidor para Pok. A leitura dos arquivos não confirma instalação ou funcionamento do seu Windows/WSL.

| Campo do painel Novo projeto | Valor proposto |
|---|---|
| Nome | Pok |
| Repo | URL HTTPS pública real do GitHub Pok (usar a do workspace; não inventar) |
| Branch | main, ou branch principal real existente |
| Runtime | Node.js 24 (`node` no painel) |
| Porta | 3000 (aplicação usa `PORT` injetado) |
| Instalação | `npm ci --include=dev` |
| Build de deploy | `npm run build:server` |
| Início | `npm start` |
| Banco | Nenhum |
| RAM / CPU | começar com 512 MB e 0,5 CPU (configuração padrão do ZIP); aumentar manualmente depois de medir, se necessário e dentro do orçamento |
| Armazenamento | 3 GB inicial; baixar só assets usados, não clonar bibliotecas inteiras no repo |
| Env | `ALLOWED_ORIGINS=https://<owner>.github.io` (substituir pela origem real, sem `/Pok`), `MAX_MATCHES=1` |
| Publicação | Manual via painel Cloudflare, hostname permanente preferível; WSS na rota `/ws` |

O código do jogo fica inteiro em Pok, inclusive backend. LeonServidor mantém sua própria cópia gerenciada no ambiente isolado ao fazer deploy; não colocar cópia manual do jogo em `LeonServidor/servidores`, nem usar paths Windows, scripts BAT, docker socket, portas administrativas, root ou dependências de outro repositório. A aplicação não lê pasta pessoal, não altera firewall/WSL, não executa outros processos nem conecta a rede doméstica. Não iniciar, configurar, publicar ou reiniciar a infraestrutura agora. A publicação real exige o LeonServidor operacional e autorização do usuário. Não alterar o EXE, scripts, painel, validações ou configurações dele.

`ALLOWED_ORIGINS` precisa conter origem exata do frontend HTTPS (sem caminho); validar Origin no upgrade WS, rejeitar não autorizadas e não usar wildcard. Health HTTP público sem dados sensíveis. Não confiar em proxy headers como autenticação, não publicar painel; tokens/URLs de acesso não ficam no código. WSS termina TLS no Cloudflare; Node serve HTTP/WS dentro do container. Se URL de Quick Tunnel mudar, atualizar `public/config/online.json` e republicar Pages; não tentar descobrir IP/domínio automaticamente. Não prometer latência/capacidade antes de partidas reais. Se o repo Pok estiver privado, o deploy por clone do LeonServidor recebido não é compatível: registrar o bloqueio e não mudar a visibilidade sem autorização.

### 30.6 Scripts e hospedagem do site

Um único pacote ESM. `build:client`: `vite build` com `base: './'`, saída `dist/client`; assets referenciados por `import.meta.env.BASE_URL` (URLs relativas ao site, inclusive `/Pok/`). `build:server`: `tsc -p tsconfig.server.json` com `rootDir: src`, `outDir: dist/server`, target ES2022+, module/moduleResolution NodeNext, strict, incluir apenas servidor + dependências compartilhadas; imports ESM relativos com extensão `.js` resolvida pelo TypeScript, sem aliases que quebrem em Node. `start`: `node dist/server/server/main.js` (estrutura coerente com rootDir; não recompila no runtime). Vite usa entrada `index.html`, Worker por `new Worker(new URL(..., import.meta.url), {type:'module'})`. Não criar ou executar servidor local de frontend, scripts de preview ou hospedagem alternativa. O site deve ser executado exclusivamente pelo GitHub Pages; o Worker de bots roda no navegador dentro desse site, não em localhost. Sem `postinstall` que baixe arte ou inicie servidor. O lockfile deve corresponder aos manifests (se necessário gerar por resolução de dependências `npm install --package-lock-only --ignore-scripts`, sem iniciar runtime; não inventar integridades). Gitignore node_modules, dist, caches, temporários, .env e tokens. Não incluir binários executáveis ou dumps da infraestrutura no Pok.

GitHub Actions de publicação Pages (Node 24, npm ci, npm run build:client, upload `dist/client`, deploy Pages; permissões mínimas contents read/pages write/id-token write; branch principal real e workflow_dispatch). É build de **deploy real**, não workflow de teste. Não adicionar jobs de teste, preview, lint automatizado, build de verificação, load test ou screenshots. Ao finalizar a implementação, fazer commit e push das alterações no repositório Pok e publicar o site exclusivamente pelo GitHub Pages, usando o workflow de produção. Esta publicação final está autorizada; não fazer deploy de teste. Se faltar acesso ou configuração necessária do Pages, registrar o bloqueio sem recorrer a hospedagem alternativa. Pages deve servir o cliente independentemente do backend. `online.json` possui `{"url":null}` inicialmente se não houver endpoint real informado, ou URL `wss://<hostname>/ws` conhecida e autorizada; null é funcional com bots. Buscar JSON no clique Jogar (`cache: no-store`, timeout curto); ausência/JSON inválido/URL inadequada = modo local. Não usar localhost de visitantes, IP inventado ou depender de tunnel privado. Toda URL de asset é relativa, sem CDN em combate. O usuário não precisa instalar nada no PC para jogar pelo site.

Referências técnicas: [Vite static deploy](https://vite.dev/guide/static-deploy), [Phaser Tilemaps](https://phaser.io/oss/docs/phaser/concepts/tilemaps), [ws](https://github.com/websockets/ws). Contrato do LeonServidor acima foi extraído do ZIP enviado; não exige serviços extras.

## 31. Critérios de aceite, documentação e calibração

### 31.1 O que esta versão fixa

Todos os sistemas da versão 2.0 continuam presentes, com decisões detalhadas nos anexos. A mudança pedida de itens prevalece: 10 básicos, 55 avançados, 220 completos, 285 receitas totais; nenhum item de quatro componentes. Retirar Reg/ERe como básicos não retira atributos nem proíbe passivas que os concedam. Dez fichas de jogáveis, 40 ataques com 23 nós parametrizados cada, 320 maestrias parametrizadas, 14 pilares, 18 lendários, 18 pontos comuns, seis espécies de tropa gratuita e catálogo de passivas. Mapa lógico fixo, regras de visão, HUD e todas as telas especificados. Dados derivados das fórmulas são tão obrigatórios quanto tabelas explícitas. Não adicionar ranked, pontos de vitória/derrota, login, monetização, mobile, PvE separado, salas privadas, outros modos, escolha alternativa de evolução, torres, teto global de tropas ou novos itens sem revisão de escopo. A fila pública e a repetição de jogáveis são alterações explícitas desta V4.

### 31.2 Cenários de aceite (para revisão estática e playtest futuro)

| Cenário | Resultado esperado |
|---|---|
| Clicar Jogar sem endpoint ou servidor | Fila visual de 7s; Worker cria 1 humano e 11 bots, segue draft e partida completa |
| Segundo humano entra aos 3s, terceiro aos 8s | Deadline autoritativo muda para t=17 e t=29; fecha com 3 humanos se ninguém mais entrar |
| Doze humanos entram antes de expirar | Fechamento imediato com 6×6 humanos, nenhum bot |
| Dois aliados escolhem a mesma linha | Permitido; estados e cooldowns independentes, pilares não se repetem |
| Servidor ocupa sua única vaga de partida | Nova tentativa recebe busy e inicia partida local, sem bloquear site |
| Backend cai antes da partida / durante partida | Antes do t=0, fallback conforme 32; durante partida, reconexão e bot assume, sem copiar sala |
| Retornar ao menu e jogar novamente | Sessão anterior liberada; fila e estado novos, sem pontuação de conta |
| Dois corpos de massas 1 e 2 se sobrepõem 12u | Correções teóricas 8u e 4u, respeitando paredes e limite |
| Golpe de repulsão em selvagem | Dano/status aplicáveis; posição não muda |
| Golpe em pilar sem tropa a 221u | M_contexto 0,5; a 220u de tropa viva, 1 |
| Pilar perde duas fronteiras em um acerto | Teto de regeneração reduzido de uma vez, sem invulnerabilidade intermediária |
| Cura externa em pilar com teto 2H_ref | Nunca ultrapassa 2H_ref |
| Dano verdadeiro com Dur 90% e escudo universal | Redução de 90%, depois absorção do escudo |
| Morte de atacante depois de lançar projétil | Projétil persiste, recompensa atribuída conforme regras |
| Ataque recebe buff depois de ser lançado | Snapshot ofensivo anterior permanece; defesa atual do alvo é usada |
| CC em sequência dentro da janela de 6s | Ten e multiplicadores 1/0,7/0,4 são aplicados |
| Reserva 19/20, duas capturas simultâneas | Primeira pela ordem estável ocupa vaga; segunda perde captura, recompensa segue |
| Tropa mata selvagem | Captura da equipe, IV 30–75, ouro/XP repartidos pelos elegíveis |
| 15 capturadas em fila Mid | 16ª recusada; pode escolher para outra rota se houver vaga |
| Fusão de V+A e V | VVA; custo 1.050 total, +216 Vida e +10,8 Atk, passiva da receita |
| Fusão V+A e S+D | Recusada; inventário e ouro não mudam |
| Equipar duas cópias do mesmo completo | Atributos das duas somam; passiva única, CD compartilhado |
| Trocar completo para reserva | Retirar seus atributos e buff se última cópia ativa; preservar CD |
| Comprar em base com seis slots ocupados | Recusar sem gastar ouro; fusão válida ainda permitida se dois componentes existem |
| Mudar de nível enquanto morto | Receber XP/pontos; respawn respeita tempo definido no instante da morte |
| Ataque inimigo cruza base protegida | Bloqueado; não acerta protegido |
| Desconectar comandante durante seleção | Bot assume mesma reserva e fila; reconectar sem duplicatas |
| Jogador em arbusto não revelado | Cliente adversário não recebe sua posição; área pode acertar se sobreposta |
| Minuto 48 passa com lendário vivo | Partida continua, sem novo sorteio após esgotar lista |
| Abrir P/C ou clicar em ícone de ataque | Não disparar M1/M2 no mundo pelo clique de interface |
| Renderização sem animação específica | Fallback visual; ataque executado normalmente |

Tempo de respawn é congelado no nível no instante da morte; subir nível morto não altera o contador atual. Valor de ping, FPS e tamanho de tela não alteram alcance/visão. Projetar também para tela 1024×600, 1366×768 e 1920×1080, navegação por teclado, mensagens de erro e seleção por drag/drop e clique alternativo. Validação futura pelo usuário em site publicado, não testes nesta entrega.

### 31.3 Calibração após primeiro executável

O design tem valores iniciais fechados, não evidência empírica. Medir: tempo de duelo, XP/nível por minuto, ouro, taxa de captura e lotação da reserva, tempo até cada pilar, duração total, dano de cada categoria, tempo sob CC, impacto de itens, número máximo de tropas, uso de cada ramo, partidas por lado/espécie, FPS/tick. Meta: duelo equilibrado 8–15s no nível inicial, partidas 25–35min, sem domínio sistemático de uma rota ou lado. Ajustar somente parâmetros em dados no primeiro ciclo; mudanças de regras exigem nova revisão do GDD. Itens e árvores foram produzidos por composição determinística, então balanceamento deve avaliar combinações extremas (4 itens de Vamp, HVl, defesa/escudo, alcance) e não apenas cada básico. Não há garantia de que todos os kits estejam equilibrados antes de testes.

### 31.4 Checklist de entrega e limitações (revisão estática, não testes)

| Área | Entrega esperada |
|---|---|
| Site | Menu → fila → draft → partida → resultado → jogar novamente; sem conta nem pontos; modo local autônomo |
| Conteúdo | 10 linhas (19 formas), 40 ataques e árvores geradas, 14 pilares, 18 lendários, 18 acampamentos, seis gratuitas, 285 receitas com 220 passivas, mapa fixo, todos os sistemas da V3 |
| Autoridade | Core único no Worker e servidor; IA, economia, combate e vitória reais, não encenação; filtro de visão e validação de comandos |
| Operação | Workflow Pages, config online null até URL real, servidor Node 24 com health e WebSocket, instruções de cadastro no LeonServidor, nenhum ajuste à infraestrutura |
| Arte | Assets selecionados de cenário e todas as espécies/formas, créditos e permissões registrados, fallback declarado quando necessário |
| Documentação | README curto, GDD original desta versão em docs/GDD.md e mapa de módulos/pendências em docs/IMPLEMENTACAO.md; nenhum relatório enorme |

Não rodar testes, build local, servidor de desenvolvimento, navegador, verificações de ambiente pessoal, instalação do LeonServidor, docker/WSL ou deploy de teste nesta tarefa. Publicar exclusivamente o frontend final no GitHub Pages, conforme 30.6. Ler código/dados para conferir consistência de imports, scripts e regras; resolução do lockfile e importação de assets permitidas. A rotina de build necessária à publicação fica configurada, não simulada. Não alegar que o jogo foi testado, que roda a 60FPS ou que servidor está operacional. O primeiro playtest real é posterior à publicação, com usuário; toda falha/licença/asset ausente deve ser listada objetivamente. Balanceamento não comprovado; ajustar dados depois, sem alterar estrutura.


## 32. Fluxo fechado da V1: Jogar, fila, draft e partida

### 32.1 Entrada e máquina de estados

`MENU → CONNECTING/QUEUE → ROLES → COMMANDER_PICK → HERO_AND_PILLAR_DRAFT → PILLAR_LAYOUT → LOADING → PREPARATION → PLAYING → RESULT → MENU`. `RECONNECTING` é estado de transporte, não reinicia partida. Cada transição é única, com deadline autoritativo; cancelar só na fila e antes de entrar na partida. Após entrar em draft, sair explicitamente abandona slot e bot assume; se local, destruir Worker e voltar ao menu. Botões de UI não enviam ações da fase anterior; bloquear cliques duplos por requestId/estado. Não oferecer autenticação nem nome obrigatório.

No clique Jogar: criar `attemptId`, buscar configuração e tentar WS + hello/entrada na fila por até 2,5s no total (se URL configurada). Se indisponível, incompatível, sem capacidade ou null, cancelar/fechar tentativa e usar transporte Worker. A espera local completa 7s desde clique/tentativa inicial (se falha posterior à fila online, iniciar 7s locais desde falha). Só uma tentativa ativa; descartar mensagens atrasadas de tentativa antiga. Nenhum usuário precisa escolher modo ou fornecer IP. Se online disponível, mesmo um jogador entra no servidor, não no Worker; completa com bots pelo prazo da fila. Se o servidor de partidas estiver offline, o site continua funcionando via Worker e assets servidos estaticamente. Se a internet do visitante cair, a partida local só funciona com os arquivos necessários já carregados (sem garantia de que a primeira visita ou todos os assets funcionem sem internet). Sem PWA/service worker nesta V1.

### 32.2 Fila online: regra de 7 segundos por humano

Uma fila global FIFO por versão compatível, no máximo 12 humanos por lote. No primeiro ingresso, deadline = agora + 7s. Cada **novo humano real** que ingressa antes de fechar reinicia o prazo em `7 × n` segundos a partir desse ingresso, n = humanos presentes no lote. 12 humanos iniciam imediatamente, sem bots; máximo de espera a partir do último ingresso é 77s com 11. O relógio é do servidor; o contador visual nunca decide a partida. Bots só ocupam slots ao travar lote, não contam como chegadas. Reentrada da mesma sessão, heartbeat ou request duplicado não estende prazo.

| Humanos no lote | Espera desde último novo ingresso | Bots se expirar |
|---:|---:|---:|
| 1 | 7 s | 11 |
| 2 | 14 s | 10 |
| 3 | 21 s | 9 |
| 4 | 28 s | 8 |
| 5 | 35 s | 7 |
| 6 | 42 s | 6 |
| 7 | 49 s | 5 |
| 8 | 56 s | 4 |
| 9 | 63 s | 3 |
| 10 | 70 s | 2 |
| 11 | 77 s | 1 |
| 12 | imediato | 0 |

Exemplo: A entra t=0, prazo t=7. B entra t=3, novo prazo t=17. C entra t=8, novo prazo t=29. Se ninguém mais entrar, fecha em t=29 com 3 humanos e 9 bots. Se um sair antes do fechamento, recomputar `deadline = min(deadline anterior, agora + 7×n)`, sem estender por saída; fila vazia cancela timer. Desconexão em fila remove ticket; tentativa posterior nova entra como novo ingresso. Se ingresso coincide com deadline, primeiro fechar lote expirado; ingresso vai para nova tentativa. Lock do lote atômico no event loop; uma sessão não pode estar em duas partidas. Ao fechar, reservar capacidade, remover tickets, criar matchId e slots e enviar `matched` uma vez. Novas entradas nunca alteram partida travada. Capacidade padrão 1 match online (inclui draft, carga, preparação e partida; resultado libera a vaga imediatamente); se já ocupada, devolver `unavailable:busy` e frontend faz 7s com bots locais; não deixar visitante esperando uma partida de 30min. Se MAX_MATCHES crescer, mesma fila forma novos lotes quando houver capacidade. Sem bot filler externo nem banco. Modo local replica fila visual por 7s, n=1, 11 bots, sem tentar encontrar outros navegadores.

### 32.3 Distribuição de equipes e funções (8s)

Embaralhar humanos com RNG da sessão, alternar equipes (primeira equipe sorteada) de forma que diferença de humanos seja no máximo 1; completar cada uma com seis slots por bots. Em cada equipe, papéis fixos: Top, Mid1, Mid2, Bot, Selva superior (comandante padrão), Selva inferior. Primeiro humano ocupa comandante quando disponível para garantir acesso à mecânica na partida solo; demais são atribuídos na ordem Top, Mid1, Bot, Mid2, Selva inferior. Se equipe sem humano, comandante é bot. Durante 8s um humano pode trocar seu papel com slot bot do próprio time (não deslocar outro humano); se trocar com selva comandante, o novo ocupante daquele slot torna-se comandante. Não trocar equipe, nem permitir dois comandantes. Ao confirmar todos ou acabar prazo, travar papéis. Todos os bots Normal. Não dar vantagens secretas ou atributos a bots.

### 32.4 Draft rápido com jogáveis repetíveis e pilares exclusivos

| Fase | Prazo | Regras |
|---|---:|---|
| Comandantes escolhem jogáveis | 8s | Ambos em paralelo, bots confirmam imediatamente; timeout escolhe por papel; qualquer espécie repetível |
| Outros jogáveis | 15s, paralelo ao draft dos pilares | Dez jogadores/bots escolhem simultaneamente, qualquer linha, sem bans ou bloqueios de duplicata |
| Draft de pilares | até 5s por escolha humana | Sortear equipe A, sequência `A BB AA BB AA BB AA B` (14 picks); bot seleciona imediatamente, com no máximo 0,25s de apresentação; humano confirma ou timeout automático |
| Arranjo secreto | 12s | Comandante distribui 7 pilares em 7 posições; bots preenchem automaticamente; confirmar encerra cedo se ambos prontos |
| Carregamento | até 20s | Carregar arte usada; bots já prontos; humano sinaliza ready, timeout bot assume até o cliente concluir carga e enviar ready válido (no Worker, mesma sessão; online, reconexão se necessária); não esperar indefinidamente |
| Preparação | 15s | Arena/base/loja visíveis; movimento restrito ao disco protegido da própria base, sem ataque nem economia passiva; relógio t=0 após preparação |

Jogável escolhe linha pela forma de referência e inicia na primeira forma prevista em 25.1; duas pessoas podem usar Greninja (inclusive mesmo time), mas IDs, HP, cooldowns e itens independentes. Comandantes não escolhem pilares antes de confirmar seus jogáveis. Fase paralela termina quando 14 picks e 10 escolhas estiverem concluídos ou completados por timeout; o servidor não aguarda jogadores que não precisam interagir. Para time só de bots, picks rápidos; com 1 humano comandante, até sete picks de 5s, normalmente muito menos. Seleção de pilar automática: avaliar maior H_ref × (1+Def/200+SpD/200) entre disponíveis se ainda não possui pelo menos dois pilares defensivos; caso contrário maior Atk+SpA; empates ordem da tabela 26.2. Defensivo = H_ref>=900 e Def+SpD>=100. Auto-arranjo preserva slots já atribuídos; pilar restante de maior H_ref no Final se livre, depois distribuir por ordem de escolha em Top1, Mid1, Bot1, Top2, Mid2, Bot2; se Final já ocupado, seguir a ordem de vagas. UI permite troca de duas posições, valida exclusividade e confirmação. O rival vê picks de espécies (lista sem posições), nunca layout. Bots obedecem as mesmas regras. Desconectado usa escolhas automáticas quando seu turno/prazo chegar.

No t=0: 12 jogáveis, 6 pilares iniciais (3 por equipe), 18 selvagens comuns em seus pontos, 300 G iniciais já descontadas compras preparatórias, nível 1, nenhum ponto, vida/energia cheias salvo efeito da preparação; primeiro evento de tropa t=20; primeiros lendários t=240. Todos os jogadores começam com quatro ataques. Time pode jogar em qualquer rota. Vitória conforme seção 8, não por kills. Sem limite de tempo, rendição, bônus de fim de partida ou XP de conta. Pós-jogo exibe estatísticas daquela partida, fecha sessão/Worker após voltar; Jogar de novo inicia fila nova, não reaproveita sala ou estado.

### 32.5 Queda e ciclo de vida

Antes de `matched`: se socket fecha ou não responde, remover ticket quando possível, invalidar tentativa e puxar partida local com bots em 7s. Depois de `matched` e antes do t=0, tentar retomar draft/carga por até 8s; se falhar, oferecer e iniciar nova fila local (fechar tentativa, aviso curto `Servidor indisponível · contra bots`). O servidor mantém slot e coloca bot, sem misturar partidas. Durante partida iniciada, nunca substituir a sala online por cópia local silenciosamente: mostrar overlay compacto `Reconectando…`, bot assume após 1s sem comunicação válida. Tentar imediatamente e depois a cada 2s, token válido durante a sessão. Após 12s sem sucesso, mostrar `Tentar novamente` e `Sair` (sem resultado inventado); se usuário escolher sair, bot continua e menu pode puxar local. Se autoridade confirmar partida perdida/servidor reiniciado, mostrar `Partida encerrada` e botão Jogar de novo (fallback normal), sem vitória/derrota atribuída artificialmente. Na reconexão, mesmo playerId, snapshot/phaseState completo filtrado e histórico permitido, bot larga controle no próximo tick; sem duplicar comando/entidade. Worker local independente de conexão, não migra para servidor quando este volta.

Se nenhum humano estiver conectado em sala online por 5min, finalizar por abandono sem vencedor; liberar capacidade, listeners e timer. Se resultado entregue, manter sessão final por até 30s para reconexão/estatísticas (sem simulação), liberar capacidade imediatamente e limpar depois. Evitar reter snapshots e logs em memória sem limite. Página fechada durante local destrói Worker, não há save de partida. Guardar só preferências de UI e token temporário; nenhuma vitória/derrota gera pontos persistentes. Estatísticas de uma partida ficam no resultado e podem ser descartadas após sair.

## 33. Importação e apresentação de assets PMD — tarefa obrigatória do Codex

### 33.1 Inventário exato: 67 formas/espécies

Baixar sprites direcionais, retratos disponíveis, metadados e animações necessárias de **cada** forma/espécie abaixo. Não baixar todo o catálogo Pokémon, nem usar fontes remotas enquanto joga. As fichas 25–26 determinam variantes lógicas; mesma arte pode ser reutilizada para selvagem e tropa.

| Categoria | Espécies/formas | Total |
|---|---|---:|
| Jogáveis e evoluções visuais | Froakie, Frogadier, Greninja, Fennekin, Braixen, Delphox, Chespin, Quilladin, Chesnaught, Phantump, Trevenant, Noibat, Noivern, Hawlucha, Munchlax, Snorlax, Zeraora, Mewtwo, Diancie | 19 |
| Pilares | Regirock, Regice, Registeel, Regieleki, Regidrago, Regigigas, Tapu Koko, Tapu Lele, Tapu Bulu, Tapu Fini, Wo-Chien, Chien-Pao, Ting-Lu, Chi-Yu | 14 |
| Lendários | Articuno, Moltres, Zapdos, Latios, Latias, Xerneas, Rayquaza, Palkia, Dialga, Giratina, Groudon, Kyogre, Entei, Suicune, Raikou, Volcanion, Heatran, Yveltal | 18 |
| Selvagens | Sandshrew, Cacnea, Trapinch, Krookodile, Shroomish, Hoothoot, Pumpkaboo, Ursaring, Metagross, Hydreigon | 10 |
| Gratuitas | Snorunt, Swinub, Magnemite, Klink, Krabby, Wingull | 6 |

Forma padrão normal, sem shiny, mega ou alternates. Para Pumpkaboo usar tamanho/form padrão disponível, Giratina forma Altered; registrar variantes exatas no manifesto. ID de sprite separado do ID de linha. Resolver IDs nacionais e subpastas reais pelo `tracker.json`/metadados do SpriteCollab, não chutar URLs, não usar Pokédex como fonte de stats do MOBA. O catálogo de combate não depende da arte.

### 33.2 Pipeline único e reproduzível

Fontes verificadas como repositórios existentes: [SpriteCollab](https://github.com/PMDCollab/SpriteCollab), [tracker](https://github.com/PMDCollab/SpriteCollab/blob/master/tracker.json), [formato PMD](https://wiki.pmdo.pmdcollab.org/PMD_Sprite_Format), [RawAsset](https://github.com/PMDCollab/RawAsset) (Tile, TileDtef, BG, Object, Particle, Beam, Item e Icon). Fixar revisão/commit efetivo e registrar URL/caminho/autor; baixar apenas arquivos usados (API/raw ou checkout esparso temporário). Não colocar clones, ZIPs completos, cache de importação, Git LFS ou submódulos no repo. Script em `tools/import-pmd.mjs` (e auxiliares pequenos) lê lista extraída do catálogo e é idempotente, reutiliza downloads existentes, tentativas limitadas e relata falhas reais. Executar a importação de assets durante a implementação, não em runtime e não como teste de build. Se rede indisponível no ambiente do Codex, deixar script e inventário completos, registrar pendências; não alegar download concluído.

- Converter/normalizar offline os metadados `AnimData.xml` (frame width/height, índices, duração, offsets, aliases/CopyOf, direções, sequência e alinhamento de pés). Interpretar formato real; não assumir grade única. PMD pode usar temporização em frames; converter conforme especificação da fonte para ms, não usar FPS de simulação. Preparar PNGs/atlas por espécie ou grupos pequenos, JSON com frame rect, duração, âncora, direções e aliases. Incluir Idle, Walk, Attack, Hurt (e Special/Shoot/Charge quando disponíveis). Resolver offsets/aliases antes de exportar; fallback Idle/Walk, flip apenas se correto para direção, falta total de sprite usa placeholder original específico e manifesto marcado.
- Assets de retrato para draft, HUD e C; normal quando disponível, fallback recorte estático do próprio sprite ou ícone original. Sem download de todas as expressões. Ícones de ataques e itens: arte simples própria reutilizável, cores/símbolos conforme GDD; VFX por executores, sem exigir 40 sprites de ataques completos.
- `public/assets/manifest.json`: versão do pipeline, `speciesId`/forma, fonte, commit, arquivos derivados, âncoras, animações, créditos, licença/permissão, status `ok/fallback/restricted`. Catálogo referencia chaves do manifesto, não caminhos duplicados. Créditos em `public/assets/CREDITS.md` e tela de créditos. Não embutir segredos. Checar disponibilidade e permissão de cada asset; SpriteCollab declara uso não comercial com atribuição em sua documentação, mas não concede automaticamente direitos sobre IP Pokémon ou todos os recursos de RawAsset. Se direitos não permitirem redistribuição, registrar e usar arte original/autorizada para aquele recurso no site; não publicar material cuja permissão esteja indefinida como se licenciada. Links: [licença SpriteCollab](https://github.com/PMDCollab/SpriteCollab/blob/master/LICENSE.md), [README](https://github.com/PMDCollab/SpriteCollab/blob/master/README.md). Projeto fan não comercial, sem monetização; isso não garante autorização da marca.

### 33.3 Cenário fixo, bonito e jogável

Importar tilesets PMD suficientes para **neve/gelo, metal, praia/água, deserto, floresta e floresta assombrada**, paredes, rochas, vegetação, decorações e bases. Usar arte Tile/TileDtef com metadados/autotile reais; escolher conjuntos coerentes visualmente, não inventar caminhos de arquivos. Converter tiles de fonte para atlas de renderização e mapas de índices; não usar capturas de tela de dungeons como mapa. Construção procedural determinística a partir da máscara lógica da seção 23, sem editor manual obrigatório. Camadas: piso base, transições de bioma, paredes/obstáculos, objetos abaixo do personagem, unidades Y-sort, copas/overlays sem impedir leitura, efeitos e névoa. Autotile por vizinhança conforme formato, variáveis decorativas por seed visual fixo (não RNG de combate). Decorar laterais, deixar caminhos e acampamentos legíveis; não esconder círculos de perigo, inimigos, rotas ou pilares. Bases como plataforma/círculo de cristais no chão, não estruturas atacáveis. Usar escala dos tiles independente da resolução PNG, nearest-neighbor (`pixelArt` Phaser), não aplicar blur. Layout lógico de 180×100 intacto; cenário só desenha conforme máscara. Pilares e lendários devem parecer objetivos importantes por silhueta, tamanho e efeitos, não por placas de texto. Sprites renderizados com altura-alvo/âncora de 22; animação de caminhada depende de velocidade visual, ataque do evento de cast, dano de impacto. VFX não afeta regras; evitar chuva/neve/partículas tão fortes que comprometam mira.

Carregar só arte do menu e retratos no início; durante draft carregar cenário/manifesto e arte dos 67 necessários à partida (ou lazy preload por lote antecipado, sem rede de terceiros). O carregamento não deve esperar para sempre por arquivo faltante. Tamanho do bundle e assets compatível com Pages; comprimir PNG sem degradar pixel art, não repetir dados por forma/skin. Não depender de runtime Node para servir arte. Toda falha visual específica aparece em docs/IMPLEMENTACAO.md, não num grande aviso constante na tela.

---

**Fim do GDD 4.0 — pronto para implementação.**


## 34. Sistema de ataques — etapa Fogo (16/12/2026)

Esta seção substitui as regras anteriores de catálogo, árvores, maestria e controles de ataque (inclusive fichas antigas das seções 4, 5, 6, 25 e 26). Atributos, economia, itens, passivas, captura e exército mantêm suas regras.

- Básico independente, sem progressão/custo: M1, repetido ao segurar. Perfil físico melee ou especial ranged derivado provisoriamente da comparação Atk/SpA da ficha. HVl: coeficiente 1 para básico, 0,4 para especiais, na mesma fórmula de aceleração.
- Pool global provisória: `fireball`, `firejet`, `firebeam`, `firedash`, `fireorbs`. Quatro escolhas distintas, sem movesets por espécie. NPCs recebem quatro escolhas reproduzíveis na criação; tropas gratuitas preservam multiplicadores ofensivos 0,6 e de efeitos/utilidade 0,5.
- Especiais: M2 / Shift / Q / E. Bola/Investida miram enquanto segurados e executam ao soltar; Jato/Raio canalizam enquanto segurados, com cooldown no encerramento; Esferas invocam ao pressionar.
- Níveis 1–4: aprender; 5–8: especialização A/B permanente; 9–12: melhoria I; 13–16: melhoria II; 17–20: só atributos. Pontos guardados conservam fase, derivada dos níveis e estágios consumidos. O nível 1 concede uma única escolha.
- Cada especial tem quatro estágios. Parâmetros e dez caminhos estão centralizados em `src/content/attacks.ts`. Execuções e órbitas conservam a definição comprometida; upgrades não reiniciam cooldown.
- Cone/linha usam DPS convertido pelo quantum real de ticks (30 Hz), com energia verificada antes do dano. Movimento de canalização: 80% no Jato, 60% no Raio. IA mantém canalização até 3s enquanto alvo e alcance continuam válidos.
- Órbitas duram 8s, três identidades, contato com intervalo por alvo/esfera e +3% de velocidade por esfera. Um acerto básico consome uma esfera e cria projétil próprio. Autoqueimadura da Investida usa o processamento oficial de status/dano, sem atribuir recompensa/vampirismo ao próprio usuário.
- Valores iniciais de balanceamento são provisórios. Sprites e metadados existentes são preservados; VFX e ícones são procedurais. Preferências de teclas v2 preservam movimento/utilidades e transferem o antigo terceiro atalho para especial 2; especial 3 inicia em Q.
- Protocolo 2 / conteúdo `4.2.0-fire`: cliente e backend precisam ser publicados juntos. Não publicar um lado isolado.
