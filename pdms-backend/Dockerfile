FROM node:22-alpine AS builder

WORKDIR /app

RUN apk add --no-cache openssl python3 py3-setuptools make g++

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

RUN apk add --no-cache openssl

COPY package*.json ./
RUN apk add --no-cache --virtual .build-deps python3 py3-setuptools make g++ \
  && npm ci --omit=dev \
  && PRISMA_VER=$(node -p "require('./node_modules/@prisma/client/package.json').version") \
  && npm install --no-save -g "prisma@${PRISMA_VER}" \
  && apk del .build-deps

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/node_modules/@prisma ./node_modules/@prisma
COPY --from=builder /app/prisma ./prisma

RUN mkdir -p /app/uploads && chown -R node:node /app

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health').then((r)=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"

CMD ["node", "dist/src/main.js"]
