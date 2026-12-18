# syntax=docker/dockerfile:1

# The api image — authored by U-1 under D-CG-01.
#
# Two stages, so the runtime image carries no compiler, no test runner and no
# build-time dependency (SECURITY-09, minimal installation).
#
# The base image and its tag are the user's decision of 2026-12-17. It is not
# `latest`, which SECURITY-10 forbids.
#
# No migration runs here. Migration creation and application are the user's
# (Open Item 31 item 5), so the image ships the application and nothing else.

FROM node:26-alpine AS build
WORKDIR /app

# The lock file pins every version — SECURITY-10, NFR-22.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build


FROM node:26-alpine AS runtime
WORKDIR /app

# Production dependencies only. The compiler, the linter and the test runner
# stay in the build stage.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/dist ./dist
# The SQL migration the migration runner applies — `node dist/seed/migrate.js`.
COPY migrations ./migrations

# The image ships a non-root user, and the application never writes to the
# filesystem it was built with.
USER node

CMD ["node", "dist/main.js"]
