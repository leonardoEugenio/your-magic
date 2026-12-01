# Servidor do jogo sozinho (be36): só o WebSocket das salas, sem o Next.
# As páginas ficam na Vercel; este container roda no Fly.io (fly.toml) ou em
# qualquer host que mantenha o processo ligado. Guia: docs/deploy.md.

# 1) Empacota game-server.ts e tudo o que ele importa (motor, serviços, ws, zod e
#    os JSONs das sprites) num único arquivo JS.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY tsconfig.json game-server.ts ./
COPY app ./app
COPY public/sprites ./public/sprites
RUN npm run build:game

# 2) Imagem final: só o Node e o arquivo empacotado (sem node_modules).
FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY --from=build /app/dist ./dist
ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["npm", "run", "start:game"]
