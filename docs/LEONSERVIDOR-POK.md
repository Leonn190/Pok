# Pok no LeonServidor — 13/12/2026

Frontend: https://leonn190.github.io/Pok/

Backend temporário: https://glory-domains-ceramic-wise.trycloudflare.com

WebSocket: `wss://glory-domains-ceramic-wise.trycloudflare.com/ws`

## Instalação e projeto

Instalação existente preservada em Documentos/LeonServidor. Rootfs Ubuntu 24.04 em cache reaproveitado com checksum conferido pelo instalador. WSL dedicado concluído após o reboot informado; Docker, firewall e watchdog ativos. Limites WSL: 4 GB, 2 CPUs, swap 0, NAT; automount e interop desativados. Nenhum Docker Desktop, banco, SDK ou ferramenta de desenvolvimento instalado.

Um projeto `Pok` (`5368c9070950`) criado pelo painel/agent existente a partir de `https://github.com/Leonn190/Pok.git`, branch `main`. O GitHub é clonado no armazenamento isolado Linux; o runtime não monta os repositórios Windows.

| Campo | Valor |
|---|---|
| Runtime | `node:24-bookworm-slim` |
| Porta interna | 3000 por `PORT` |
| Instalação | `npm ci --include=dev` |
| Build | `npm run build:server` |
| Início | `npm start` |
| Recursos | 512 MB, 0,5 CPU, 3 GB |
| Variáveis | `ALLOWED_ORIGINS=https://leonn190.github.io`, `MAX_MATCHES=1`, `MAX_QUEUE=12` |
| Banco | Nenhum |
| Auto-update / início Windows | Desligados |

Inspeção existente de isolamento passou: usuário 1000:1000, raiz somente leitura, cap-drop ALL, no-new-privileges, 128 PIDs, RAM/CPU cgroups, rede privada interna única, sem portas publicadas, sem Docker socket, somente `/data` do próprio projeto. Firewall e proteção de mounts Windows preservados. Painel permanece exclusivamente em `127.0.0.1:9090`.

Quick Tunnel foi autorizado expressamente no pedido principal e publica só `http://app:3000` do Pok. Não existe token/domínio permanente configurado. `/healthz` público respondeu 200; WSS com Origin `https://leonn190.github.io` respondeu `helloAck`, protocolo 1/conteúdo 4.1.1. Isso não comprova estabilidade ou capacidade multiplayer.

## Mudanças feitas na instalação, fora deste repositório

- `infraestrutura/bootstrap.sh`: retirada de upgrade geral; instalação das dependências atuais de repositórios Ubuntu, inclusive security, mantida.
- `infraestrutura/management.py`: tratar retorno Docker 29 `[]` ao inspecionar imagem/container inexistente.
- `infraestrutura/agent.py`: mesmo tratamento no status; limpar aviso antigo após deploy bem-sucedido e registrar o caminho da cópia Git persistente.
- `infraestrutura/policy.py`: contabilizar todos os hardlinks internos da cópia de build antes de copiar os arquivos independentemente; rejeitar qualquer link que não esteja integralmente contido na cópia. Necessário para o hardlink legítimo de npm/esbuild. Links externos e arquivos especiais continuam recusados, com O_NOFOLLOW e verificação de inode/contagem durante leitura.

As cópias operacionais dos mesmos scripts foram sincronizadas em `/opt/leon/infraestrutura`; não foi criado um sistema paralelo. Não foram executados Validar.ps1, demonstração SQLite, backup/redeploy de banco, sondagem de rede doméstica ou teste de carga.

## Se o endereço mudar

1. Iniciar a infraestrutura e o projeto pelo LeonServidor, se estiverem parados.
2. Publicar somente Pok; ler a URL real do projeto no painel. Não publicar o painel.
3. Atualizar `public/config/online.json` para `{"url":"wss://NOVO_HOST_REAL/ws"}`.
4. Commit/push na main e aguardar o workflow Pages. Nenhum segredo deve ser escrito nesse JSON.

O conector não é permanente e depende de o computador/infraestrutura permanecerem ativos. O fallback Worker permanece disponível quando o endpoint falhar. Não foi criada automação com credenciais GitHub.
