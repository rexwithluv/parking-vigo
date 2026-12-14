# 1) Compilar la web estática en la subruta /parking-vigo
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci
COPY . .
ARG BASE_PATH=/parking-vigo
RUN BASE_PATH=$BASE_PATH npm run build

# 2) Servirla con nginx, sin root (escucha en el 8080)
FROM nginxinc/nginx-unprivileged:1.31-alpine
LABEL org.opencontainers.image.source="https://github.com/rexwithluv/parking-vigo"
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/build /usr/share/nginx/html/parking-vigo
EXPOSE 8080
HEALTHCHECK --interval=60s --timeout=5s CMD wget -qO- http://127.0.0.1:8080/parking-vigo/ >/dev/null || exit 1
