@AGENTS.md
# Projeto Context

Ao trabalhar nesta base de código, priorize a legibilidade em detrimento de soluções engenhosas. Faça perguntas para esclarecer dúvidas antes de realizar alterações arquiteturais.

## Sobre este projeto

**Your Magic** é um jogo multiplayer 2D, visto de cima, em um mapa quadriculado simples, onde cada jogador cria a própria magia e luta contra os outros jogadores.

### Objetivo

Captura de bandeira: proteger a sua bandeira e capturar a do adversário.

### Magia

- A magia é gerada por IA a partir do prompt do jogador.
- Pode ter funcionalidades de **ataque**, **cura** e **construção**.
- Toda magia tem um **preço** para ser gerada.
- O resultado **não é flexível ao prompt**: a IA interpreta o pedido, mas a magia final sempre respeita as regras e limites do jogo (o prompt não consegue burlar balanceamento nem preço).

## Key Directories

* `app/api` - APIs
* `app/components` - Componentes
* `app/game` - Motor do jogo (mapa, regras, simulação) — lógica pura, sem React
* `app/hooks` - Hooks personalizados
* `app/lib` - Funções utilitárias e configurações
* `app/services` - Serviços e integrações externas (ex.: geração de magia por IA)
* `app/types` - Tipos e interfaces TypeScript
* `app/tests` - Testes E2E (Playwright)
* `app/(routes)` - Agrupamento de rotas sem alterar a URL
* `app/layout.tsx` - Layout principal da aplicação
* `app/page.tsx` - Página inicial
* `app/globals.css` - Estilos globais
* `public` - Arquivos estáticos, imagens e fontes
* `next.config.ts` - Configurações do Next.js
* `.env` - Variáveis de ambiente
* `.spec` - Especificações (onp-spec-driven)
* `docs` - Documentação
* `eslint-rules` - Regras customizadas do ESLint

## Standards

- TypeScript para toda a aplicação
- Validação de dados utilizando Zod
- Linting com ESLint
- Testes unitários com Jest e E2E com Playwright
- Desenvolvimento orientado a spec com a skill `onp-spec-driven`
- Priorizar código simples, legível e de fácil manutenção
- Evitar abstrações desnecessárias
- Evitar duplicação de regras de negócio
- Manter responsabilidades bem definidas entre componentes, serviços, motor do jogo e APIs
- Os layouts devem ser responsivos.

## Architecture Guidelines

- Componentes devem ser responsáveis principalmente pela apresentação e interação com o usuário.
- Regras do jogo (movimento, colisão, bandeira, efeitos de magia) ficam em `app/game`, como funções puras testáveis.
- O servidor é a autoridade do estado da partida; o cliente nunca decide resultado de ações.
- Regras de negócio e integrações ficam preferencialmente em `app/services`.
- Validações de entrada devem utilizar schemas do Zod — inclusive a saída da IA ao gerar uma magia.
- APIs devem validar os dados recebidos antes de executar regras de negócio.
- Tipos compartilhados devem ficar em `app/types`.
- Funções genéricas e reutilizáveis devem ficar em `app/lib`.
- Novas abstrações arquiteturais devem ser discutidas antes de sua implementação.

## Anotações

- Para mudar uma célula do mapa durante a partida, use `setCell(cave.map, index, char)` (`app/game/grid.ts`), nunca `cave.map.cells[i] = ...` direto: o `setCell` sobe a versão do mapa, e é por ela que a visão guardada de cada jogador sabe que precisa ser refeita.

<!-- BEGIN:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- END:nextjs-agent-rules -->
