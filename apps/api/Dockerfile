FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
RUN npm install
COPY apps/api ./apps/api
RUN npm exec -w @tija/api prisma generate -- --schema prisma/schema.prisma
RUN npm run build -w @tija/api

FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
COPY apps/api/package.json apps/api/package.json
RUN npm install --omit=dev
COPY --from=build /app/apps/api/dist apps/api/dist
COPY --from=build /app/node_modules/.prisma node_modules/.prisma
COPY apps/api/prisma apps/api/prisma
WORKDIR /app/apps/api
ENV NODE_ENV=production
EXPOSE 3001
CMD ["sh", "-c", "npm exec prisma migrate deploy -- --schema prisma/schema.prisma && node dist/server.js"]
