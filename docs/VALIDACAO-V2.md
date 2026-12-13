# Validação V2 — 13/12/2026

## Inspeção visual e operacional curta

- Navegador existente, preview Vite restrito a 127.0.0.1. O primeiro preview dentro do sandbox não era acessível ao navegador; foi substituído pela mesma execução em loopback fora dele. Não houve instalação de navegador/SDK.
- Menu, fila, funções, galeria de jogáveis, pilares/serpentina, arranjo aliado, arena/HUD/minimapa e painéis P/C foram efetivamente abertos e inspecionados. Capturas reais foram mostradas na conversa; nenhuma imagem de conceito foi apresentada como screenshot do jogo.
- Layouts de 1600×900 e 1024×600 inspecionados. Uma captura imediatamente após resize mostrou a transição; a seguinte confirmou o viewport completo correto.
- Percurso manual curto em oito direções na base, com câmera acompanhando o próprio corpo; parada e abertura/fechamento de painel observadas. Sem medição quantitativa de fluidez.
- Os seis setores foram vistos em uma página temporária local que usa o próprio WorldRenderer e a mesma máscara. Isso é inspeção do cenário renderizado, não playtest desses terrenos. Após observar repetição excessiva, foram reduzidas as diferenças dos pisos, preenchidos paredões, ampliadas copas e plataformas e redesenhado o tile de arbusto funcional.
- Prancha comparativa das 67 formas inspecionada. Evoluções alinhadas e escalas reais salvas em public/assets/reference; Phantump menor que metade de Trevenant. As 34 interpretações originais são simplificadas; não são sprites PMD oficiais.

O carregamento 6×6 passou rapidamente com assets já prontos; não foi capturado em inspeção dedicada. O resultado e todas as configurações/receitas não foram exercitados exaustivamente. Colisão em gelo/lama, evolução durante partida e todos os estados de cada espécie não foram playtestados. Não afirmar validação completa por inspeção estática.

## Compilação e publicação

Uma verificação inicial de TypeScript encontrou dois erros concretos, corrigidos. O workflow Pages executou a verificação de tipos, build e upload reais com sucesso. A primeira publicação falhou porque a API ainda não listava o artefato recém-enviado; foi adicionada espera limitada por registro e a publicação seguinte (710cdd3, run 49148625051) concluiu com sucesso. Nenhum build local do cliente ou loop de lint/testes foi executado.

## Infraestrutura

- Instalador existente concluiu a distribuição dedicada e serviços, reutilizando rootfs/checksum.
- Agent implantou o backend e seu healthcheck privado passou.
- Inspeção de isolamento existente passou; painel confirmado somente em 127.0.0.1:9090.
- Quick Tunnel somente Pok, URL real obtida no próprio projeto.
- HTTP público `/healthz`: 200, ok, protocolo 1/conteúdo 4.1.1.
- WSS com Origin Pages: `helloAck`; nenhum token impresso ou versionado.

O primeiro deploy foi corrigido para o retorno vazio do Docker 29; o seguinte detectou o hardlink interno legítimo do esbuild. A cópia passou a verificar integralmente os vínculos internos e produzir arquivos independentes, continuando a recusar vínculos externos. As verificações de runtime/firewall/mounts não foram afrouxadas.

Sem teste de carga, ataques simulados, rede doméstica, banco, persistência ou medição de estabilidade/capacidade multiplayer. O endereço trycloudflare é temporário. O uso do computador foi interrompido pelo Escape físico durante o encerramento. Não houve nova ação na interface depois disso; a confirmação visual final no Pages e a observação de dois clientes não foram feitas. O endpoint final foi conferido por HTTP/WS após o redeploy.

## Publicação e encerramento

Backend final: 90190176859f49240ea3d283c3cf1fbb50aff043, running/available, zero reinícios observados. /healthz e WSS foram conferidos de novo no hostname glory-domains-ceramic-wise.trycloudflare.com. O Pages e seu online.json responderam 200 com o mesmo endereço; panorama publicado respondeu 200 image/png.

Os workflows 49149878993 (9019017), 49150120760 (c2eb31e) e 49150270357 (d02db86) concluíram com sucesso. A última publicação c53bd4eed38f85754c4f035b6e3d39ee4470378f concluiu com sucesso no workflow 49151333473. O preview local foi encerrado. Nenhuma interação de interface depois do Escape; os ajustes finais do minimapa/opacidade não receberam nova inspeção visual.

A comparação estática confirmou que núcleo, servidor, sessão, protocolo, conteúdo, dependências e comando de build do servidor não mudaram entre o backend implantado 9019017 e a main final. Não é necessário recriar o backend/Tunnel para os commits posteriores de cliente/configuração/documentação.
