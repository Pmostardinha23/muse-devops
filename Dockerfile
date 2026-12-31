FROM node:22-alpine

RUN apk upgrade --no-cache

LABEL org.opencontainers.image.source="https://github.com/Pmostardinha23/muse-devops"

ENV NODE_ENV=production \
    PORT=3000

WORKDIR /app

COPY package.json package-lock.json ./
# The app has no runtime dependencies and does not need npm at runtime.
# Removing npm and corepack also removes their bundled packages (such as tar)
# from the final image, shrinking the attack surface Trivy scans.
RUN npm ci --omit=dev && npm cache clean --force \
  && rm -rf /usr/local/lib/node_modules/npm \
            /usr/local/lib/node_modules/corepack \
            /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack \
            /usr/local/bin/yarn /usr/local/bin/yarnpkg /opt/yarn*

COPY src ./src

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1

CMD ["node", "src/server.js"]
