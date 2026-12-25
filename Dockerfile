# Stage 1: install the production dependencies.
FROM node:22-alpine AS deps
WORKDIR /app

# Copied before the source code, so Docker reuses this cached layer until the
# dependencies themselves change.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: the final image. It receives only what the app needs to run; the
# npm cache created in stage 1 is left behind.
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public

# "node" is an unprivileged user that already exists in the base image.
USER node

EXPOSE 3000

# Exec form without npm: node receives the SIGTERM of "docker stop" directly
# and can shut down cleanly.
CMD ["node", "src/server.js"]
