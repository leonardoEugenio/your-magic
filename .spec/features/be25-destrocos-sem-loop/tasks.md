# Tasks: Be25 destrocos sem loop

> feature: be25-destrocos-sem-loop

## T-110 — Destroços em coordenadas do mapa, cada quebra com o próprio cronômetro [concluida]
- Refs: US-085, AC-275, AC-276, AC-277
- Arquivos: app/hooks/use-cave-motion.ts, app/components/cave/camera-layer.tsx, __tests__/hooks/be25-destrocos-sem-loop.test.tsx
- Notas: a lista guarda o ponto do mapa (origem + posição na janela) e um número de lote; cada lote tem um cronômetro que não é cancelado por lotes novos. A camada da câmera usa o ponto do mapa como chave.
