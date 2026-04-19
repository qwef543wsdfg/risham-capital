# syntax=docker/dockerfile:1

FROM node:22-alpine

# Create app directory
WORKDIR /app

# Install production dependencies only
COPY package*.json ./
RUN npm ci --omit=dev

# Copy source
COPY . .

# Cloud Run injects PORT at runtime (default 8080)
ENV NODE_ENV=production

# Do NOT expose a fixed port - Cloud Run uses $PORT
EXPOSE 8080

CMD ["node", "server.js"]
