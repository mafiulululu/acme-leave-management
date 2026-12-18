# syntax=docker/dockerfile:1

# The web image — U-8's Next.js app, on the same base image D-CG-08 chose for
# the api part (`node:26-alpine`, a pinned tag, never `latest`).
#
# Two stages: the build stage compiles the Next.js app; the runtime stage
# carries production dependencies and the built output only.

FROM node:26-alpine AS build
WORKDIR /app

# NEXT_PUBLIC_* variables are inlined by `next build`, so the api origin is a
# build argument. Its default is the published host port of the api container
# (D-CG-09).
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

# The lock file pins every version — SECURITY-10, NFR-22.
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json next.config.mjs next-env.d.ts ./
COPY src ./src
RUN npm run build


FROM node:26-alpine AS runtime
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=build /app/.next ./.next
COPY --from=build /app/next.config.mjs ./next.config.mjs

USER node
EXPOSE 3000

CMD ["npm", "run", "start"]
