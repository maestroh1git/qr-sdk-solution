# Build stage
FROM node:current-alpine AS builder

WORKDIR /app

# Copy the entire workspace (needed for npm workspaces)
COPY . .

# Install all dependencies for the workspace
RUN npm install

# Build the SDK first
RUN npm run build --workspace=packages/sdk

# Build the API
RUN npm run build --workspace=apps/api

# Production stage
FROM node:current-alpine AS production

WORKDIR /app

# Install curl for health checks
RUN apk add --no-cache curl

# Create non-root user
RUN addgroup -g 1001 -S nodejs \
    && adduser -S nodejs -u 1001

# Copy the entire workspace structure (needed for workspace dependencies)
COPY . .

# Install only production dependencies for the entire workspace
RUN npm install --only=production --ignore-scripts

# Copy built applications
COPY --from=builder /app/packages/sdk/dist ./packages/sdk/dist
COPY --from=builder /app/apps/api/dist ./apps/api/dist

# Change ownership to nodejs user
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Set working directory to API
WORKDIR /app/apps/api

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start the application
CMD ["node", "dist/server.js"]