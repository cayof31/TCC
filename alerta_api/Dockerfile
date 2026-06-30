# API Alerta UFMT — Node 22 + Prisma 7 (RNF08)
FROM node:22-slim

# Prisma precisa do openssl no Debian slim
RUN apt-get update && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instala dependências usando o lockfile (build reprodutível)
COPY package.json package-lock.json ./
RUN npm ci

# Copia o restante e gera o Prisma Client
COPY . .
RUN npx prisma generate

EXPOSE 3000

# Aplica as migrações pendentes e sobe a API
CMD ["sh", "-c", "npx prisma migrate deploy && npm run start"]
