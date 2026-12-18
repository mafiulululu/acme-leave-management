# syntax=docker/dockerfile:1

# The API image — two stages, so the runtime carries no compiler and no test runner.

FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build


FROM node:22-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
# The SQL the migration runner applies — `node dist/seed/migrate.js`.
COPY migrations ./migrations

USER node
EXPOSE 3000

CMD ["node", "dist/main.js"]
