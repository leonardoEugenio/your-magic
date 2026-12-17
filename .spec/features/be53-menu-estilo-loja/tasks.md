# Tasks: Menu da partida no estilo da loja

> feature: be53-menu-estilo-loja

## T-201 — Menu do Esc com o topo, a coluna e o painel da loja [concluida]
- Refs: US-170, AC-509, AC-510, AC-511, AC-512
- Arquivos: app/components/cave/game-menu.tsx, app/page.tsx, __tests__/components/be53-menu-estilo-loja.test.tsx
- Notas: só apresentação. Mantém nomes acessíveis ("Menu", "Fechar o menu", "Opções da sala", nomes dos botões) e a estrutura que o AC-448 testa (nav e painel da tabela no mesmo pai flex-col md:flex-row). Som: `useOpenSound(menu.open)` no page.tsx, como a loja e o inventário.
