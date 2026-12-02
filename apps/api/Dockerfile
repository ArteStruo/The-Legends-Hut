# The Legends Hut API, built from the repo root (npm workspaces):
#   docker build -f apps/api/Dockerfile -t legends-hut-api .
# On Railway, set the service variable RAILWAY_DOCKERFILE_PATH=apps/api/Dockerfile.

FROM node:24-slim

# OpenSSL is needed by Prisma's migration engine.
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install dependencies for the API workspace only (dev tools included: the Nest
# CLI to build, the Prisma CLI to migrate, and tsx to run the one-time seed).
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci --workspace @legends-hut/api --include=dev --no-audit --no-fund

# Source: the API, plus the website's menu and rooms data used by the seed.
COPY apps/api apps/api
COPY apps/web/src/data apps/web/src/data

WORKDIR /app/apps/api
RUN npx prisma generate && npx nest build

ENV NODE_ENV=production
EXPOSE 4000
CMD ["sh", "./docker-start.sh"]
