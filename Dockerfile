# VaniType: build the single-file app, then serve it with nginx.
# One command:  docker compose up --build   →  open http://localhost:8080

# 1) Build
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && test -x node_modules/.bin/vite
COPY . .
# Run the engine tests, then build dist/index.html (everything inlined into one file)
RUN npm test && npm run build

# 2) Serve
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist/index.html /usr/share/nginx/html/index.html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
