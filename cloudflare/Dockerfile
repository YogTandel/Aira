FROM oven/bun:1

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY tsconfig.json ./
COPY src ./src

ENV PORT=8787

EXPOSE 8787

CMD ["bun", "run", "src/server.ts"]
