FROM node:22-bookworm-slim AS frontend-build
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
ENV VITE_PUBLIC_DEMO=true
RUN npm run build

FROM node:22-bookworm-slim AS backend-build
WORKDIR /app/Backend
COPY Backend/package*.json ./
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/* \
    && npm ci --omit=dev --no-audit --no-fund
COPY Backend/ ./

FROM node:22-bookworm-slim
ENV NODE_ENV=production DEMO_ONLY=true PORT=3000 OSRM_ENABLED=true
WORKDIR /app
COPY --from=backend-build --chown=node:node /app/Backend ./Backend
COPY --from=frontend-build --chown=node:node /app/frontend/dist ./frontend/dist
COPY --from=frontend-build --chown=node:node /app/frontend/src/lib ./frontend/src/lib
USER node
EXPOSE 3000
WORKDIR /app/Backend
CMD ["node","server.js"]
