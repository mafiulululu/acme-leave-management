# syntax=docker/dockerfile:1

# The web image — two stages: build compiles the Next.js app, runtime carries
# production dependencies and the built output only.

FROM node:22-alpine AS build
WORKDIR /app

# NEXT_PUBLIC_* is inlined by `next build`, so the API origin is a build
# argument — it is the URL the browser uses, not the container name.
ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
ENV NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL}

COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json next.config.mjs next-env.d.ts ./
COPY src ./src
RUN npm run build


FROM node:22-alpine AS runtime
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
