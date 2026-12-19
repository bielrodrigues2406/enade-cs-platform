# CadernoCC — Plataforma aberta de estudo para provas oficiais

Plataforma aberta de estudo com questões oficiais, simulados e materiais estruturados para exames nacionais brasileiros — iniciada em Computação e construída com motor multiexame para **ENADE** (múltiplos cursos e modalidades), **POSCOMP** e **PND**, em português. Angular 22, NestJS 12 e PostgreSQL 17.

## O que tem

- **Trilhas multiexame e multi-curso:** navegação por família de exame, curso e modalidade (`/enade/computacao`, `/poscomp`, `/pnd/computacao`), com formatos de prova configurados em dados (4 ou 5 alternativas, blocos e duração por edição) e famílias ligáveis por configuração (`EXAM_FAMILIES`).
- **Banco de questões oficiais:** recortes das provas oficiais em WebP, gabarito definitivo, área, assunto, transcrição de apoio e explicações comentadas com conferência independente entre agentes (além do acervo autoral e do gabarito do ENADE 2026 em `/gabarito-2026`, com as letras do preliminar do Inep).
- **Treinos e provas completas:** treinos parciais por quantidade ou área com cronômetro opcional; prova completa da edição com pausa e relatório por bloco do edital; "Refazer as erradas".
- **Revisão e estudo ativo:** caderno de erros com revisão espaçada, discursivas com padrão de resposta e autoavaliação, núcleo por área, biblioteca de fichas e flashcards com algoritmo FSRS-5.
- **Curadoria e importação de provas:** importador de PDFs oficiais (prova + gabarito) com verificação de SHA-256, editor de caixas de recorte e fluxo de revisão por segunda conta/agente.
- **Contas, papéis e segurança:** perfis, administração de contas e papéis auditados, proteção contra força bruta, limites de requisição e registro de atividades.

## Rodar no computador

Requisitos: Node 24.19, Docker Desktop e Poppler (`pdfinfo`, `pdftotext`, `pdftoppm`). No Windows: `winget install -e --id oschwartz10612.Poppler`.

```sh
npm ci
npm run db:up               # banco local no Docker (cria o .env na primeira vez)
npm run db:migrate
npm run db:seed             # questões de demonstração
npm run bootstrap:content   # baixa as provas catalogadas e publica o acervo conferido
```

Depois, em dois terminais:

```sh
npm run dev:api             # API em http://localhost:3000 (teste: /api/health)
npm run dev:web             # site em http://localhost:4200
```

Para criar o primeiro administrador (ou recuperar a senha de um administrador), cadastre a conta pelo site e rode `npm run admin:role -- grant seu@email` ou `npm run admin:role -- reset-password seu@email` no servidor. Cadastro público e variáveis de e-mail não concedem privilégios.

## Testes

```sh
npm run build
npm test                    # API e regras de domínio com PostgreSQL
npm run test:e2e            # navegador (Chromium)
npm run test:e2e:production # build otimizado servido pela API, com CSP real (após npm run build)
```

A CI do GitHub Actions executa todas as suítes (com PostgreSQL 17 real) e constrói a imagem de produção em cada PR.

## Publicar

A imagem do `Dockerfile` serve API e aplicação web juntos de forma independente de provedor, com migrations automáticas no deploy, cabeçalhos de segurança e controle de famílias servidas via `EXAM_FAMILIES`. Veja o guia completo de implantação, backup e segurança em [DEPLOY.md](docs/DEPLOY.md).

## Documentação

- [Arquitetura](docs/ARCHITECTURE.md) · [Contrato da API](docs/API.md) · [Deploy e segurança](docs/DEPLOY.md)
- [Arquitetura multiexame (ADR-017)](docs/ADR-017-multi-exam-architecture.md) · [Trilhas e cursos (ADR-018)](docs/ADR-018-tracks-courses-areas.md) · [Páginas públicas (ADR-019)](docs/ADR-019-public-question-pages.md) · [ENEM e PND das licenciaturas (ADR-020)](docs/ADR-020-enem-and-pnd-licenciaturas.md)
- [Fontes oficiais](docs/OFFICIAL-SOURCES.md) · [Inventário POSCOMP](docs/POSCOMP-INVENTORY.md) · [Expansão ENADE 2027](docs/ENADE-2027-EXPANSION.md)
- [Conferência das questões](data/agent-reviews/PROCESS.md) · [Importação](docs/QUESTION-IMAGES-AND-IMPORT.md) · [Engenharia](docs/ENGINEERING-AND-DELIVERY.md)
- [Quadro de trabalho](docs/WORKBOARD.md) · demais decisões em `docs/ADR-*.md`
