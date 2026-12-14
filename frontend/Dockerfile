FROM node:20-alpine AS build
WORKDIR /app
# The API address is baked into the JS bundle at build time.
# Empty = same origin (production, /api/* proxied by Caddy).
# docker-compose.yml (local) passes http://localhost:5000.
ARG VITE_BACKEND_URL=
ENV VITE_BACKEND_URL=$VITE_BACKEND_URL
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine
WORKDIR /app
RUN npm install -g serve
COPY --from=build /app/dist ./dist
EXPOSE 5173
CMD ["serve", "-s", "dist", "-l", "5173"]
