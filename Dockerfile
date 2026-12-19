# Multi-stage production Dockerfile for Vibe
FROM node:22-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY prisma ./prisma
RUN npx prisma generate

COPY src ./src
COPY --from=client-builder /app/client/dist ./client/dist

EXPOSE 5000
CMD ["sh", "-c", "npx prisma db push && node src/index.js"]
