# GOOD: Multi-stage Dockerfile without nginx
# Stage 1: Build the React app
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN for attempt in 1 2 3; do \
      npm_config_jobs=1 npm install --no-audit --no-fund --foreground-scripts && break; \
      if [ "$attempt" -eq 3 ]; then exit 1; fi; \
      rm -rf node_modules; \
      sleep 2; \
    done

# Copy source code and build
COPY . .
RUN npm run build

# Stage 2: Serve with Vite preview (Node-based, no nginx)
FROM node:20-alpine

WORKDIR /app

COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

EXPOSE 5173

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "5173"]
