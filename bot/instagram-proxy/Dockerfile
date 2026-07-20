FROM mcr.microsoft.com/playwright:v1.49.0-jammy

WORKDIR /app
COPY package.json server.mjs ./
# Pin playwright to match the base image browser bundle (avoid ^ resolving to a newer major).
RUN npm install --omit=dev && npm ls playwright

ENV PORT=3930
EXPOSE 3930

CMD ["node", "server.mjs"]
