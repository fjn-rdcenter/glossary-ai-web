# Built by deploy/build_release.sh <environment> <tag> (deploy/README.md), which passes the build args below.

FROM node:20.12.2-alpine3.19 AS builder

# The company proxy, which also intercepts TLS. Empty: no proxy.
ARG GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING=

RUN if [ -n "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" ]; then \
        npm config set proxy "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" \
        && npm config set https-proxy "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" \
        && npm config set strict-ssl false; \
    fi \
    && npm install --global corepack@0.31.0 \
    && corepack enable

WORKDIR /app
COPY package.json yarn.lock .yarnrc.yml ./

# The first yarn call downloads Yarn itself through corepack, which takes the proxy from the environment only.
# Yarn does not retry a CONNECT the proxy refuses (502), so the install is rerun; the cache mount keeps what it fetched.
RUN --mount=type=cache,id=glossary-ai-web-yarn,target=/root/.yarn/berry/cache \
    if [ -n "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" ]; then \
        NODE_TLS_REJECT_UNAUTHORIZED=0 \
        HTTP_PROXY="$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" \
        HTTPS_PROXY="$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" \
            yarn config set httpProxy "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" >/dev/null \
        && yarn config set httpsProxy "$GLOSSARYAI_WEBAPP_PROXY_CONNECTION_STRING" >/dev/null \
        && yarn config set enableStrictSsl false \
        && yarn config set httpRetry 5 \
        && yarn config set httpTimeout 120000 \
        && yarn config set networkConcurrency 8; \
    fi \
    && for attempt in 1 2 3; do \
        yarn install --immutable && exit 0; \
        echo "yarn install failed (attempt $attempt of 3)"; \
    done; \
    exit 1

COPY . .

# One environment's values, from the build machine's .env. Next.js writes them into the bundle (bundledEnvKeys in
# next.config.mjs), so the image serves that environment only.
ARG GLOSSARYAI_WEBAPP_API_BASE_URL
ARG GLOSSARYAI_WEBAPP_NEW_SITE_URL
ARG GLOSSARYAI_WEBAPP_REDIRECT_HOSTS
ARG GLOSSARYAI_WEBAPP_USE_LEGACY_EXTRACTION_MEDIA
ARG GLOSSARYAI_WEBAPP_MEDIA_BASE_URL

ENV NEXT_TELEMETRY_DISABLED=1
RUN yarn build

FROM node:20.12.2-alpine3.19 AS runner

WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
