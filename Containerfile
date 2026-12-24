FROM docker.io/library/node:24-bookworm-slim AS frontend-builder
WORKDIR /app/frontend
COPY package.json package-lock.json* ./
RUN npm install
COPY index.html vite.config.* tsconfig*.json ./
COPY src ./src
RUN npm run build \
  && grep -q "ZeroLabz AI Quantum Nexus" dist/index.html \
  && ! grep -q "Autonomous Rogue Agent Recovery Engine" dist/index.html

FROM docker.io/library/node:24-bookworm-slim AS backend-deps
WORKDIR /app/server
COPY server/package.json server/package-lock.json* ./
RUN npm install --omit=dev && npm cache clean --force

FROM docker.io/library/node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
  PORT=8080 \
  NPM_CONFIG_UPDATE_NOTIFIER=false
WORKDIR /app
RUN groupadd --gid 10001 zerolabz && \
  useradd --uid 10001 --gid zerolabz --shell /usr/sbin/nologin --create-home zerolabz
COPY --from=frontend-builder --chown=zerolabz:zerolabz /app/frontend/dist ./dist
COPY --from=backend-deps --chown=zerolabz:zerolabz /app/server/node_modules ./server/node_modules
COPY --chown=zerolabz:zerolabz server/package.json ./server/package.json
COPY --chown=zerolabz:zerolabz server/src ./server/src
WORKDIR /app/server
USER zerolabz
EXPOSE 8080
CMD ["node", "--experimental-strip-types", "src/server.ts"]
