# ==========================================
# 🐳 OPTIMIZED DOCKERFILE FOR CLOUD RUN DEPLOYMENT
# ==========================================

# 1. Use lightweight, secure Node.js LTS image based on Alpine
FROM node:20-alpine AS runner

# 2. Set Node environment to production
ENV NODE_ENV=production

# 3. Create and set working directory inside container
WORKDIR /usr/src/app

# 4. Copy package manifests first to leverage Docker layer caching
COPY package*.json ./

# 5. Install clean, production-only dependencies strictly
RUN npm ci --only=production

# 6. Copy application source code (ignoring local secrets/node_modules via .dockerignore)
COPY . .

# 7. Expose default local port (Cloud Run automatically overrides and binds to PORT env)
EXPOSE 3000

# 8. Start server directly using Node (enables correct OS signal forwarding for graceful termination)
CMD [ "node", "server.js" ]
