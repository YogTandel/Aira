FROM oven/bun:1

WORKDIR /app

ENV NODE_ENV=production

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

COPY tsconfig.json ./
COPY src ./src

CMD ["sh", "-c", "if [ \"$SKIP_COMMAND_DEPLOY\" != \"1\" ]; then bun run cmd; fi; bun run start"]
