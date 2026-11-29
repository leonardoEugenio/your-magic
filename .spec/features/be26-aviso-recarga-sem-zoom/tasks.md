# Tasks: Be26 aviso recarga sem zoom

> feature: be26-aviso-recarga-sem-zoom

## T-111 — Aviso de recarga fora do fluxo do rodapé [concluida]
- Refs: US-086, AC-278
- Arquivos: app/components/cave/status-bars.tsx, __tests__/components/be26-aviso-recarga-sem-zoom.test.tsx
- Notas: a faixa das barras ganha `position: relative`; o aviso vira `position: absolute` logo acima dela (bottom: 100%), então aparecer ou sumir não muda a altura do rodapé.
