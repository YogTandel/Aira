FROM mcr.microsoft.com/playwright:v1.49.0-jammy

WORKDIR /app
COPY package.json server.mjs ./
RUN npm install --omit=dev

ENV PORT=3930
EXPOSE 3930

CMD ["node", "server.mjs"]
