# Adaptis: production image. The SQLite database and uploaded scans live in /app/data,
# so mount a persistent volume there or they are lost on every redeploy.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && rm -rf data

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000
# Dev dependencies stay installed: `npm start` uses tsx to seed the database on first boot.
COPY --from=build /app ./
RUN mkdir -p /app/data
VOLUME /app/data
EXPOSE 3000
CMD ["sh", "-c", "npm start -- -H 0.0.0.0 -p ${PORT:-3000}"]
