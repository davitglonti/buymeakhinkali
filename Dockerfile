FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci

COPY --from=builder /app/dist ./dist
COPY server ./server
COPY tsconfig.json tsconfig.server.json ./

RUN mkdir -p /app/uploads /app/data

EXPOSE 3001
CMD ["npm", "start"]
