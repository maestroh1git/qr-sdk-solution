# Deployment Guide

This guide covers deploying the QR Solution in various environments, from local development to production.

## Table of Contents

1. [Local Development](#local-development)
2. [Docker Deployment](#docker-deployment)

## Local Development

### Prerequisites

- Node.js 22+
- Go 1.21+
- Docker & Docker Compose (optional)
- Cloudinary account (pdf delivery enabled)
- QR.io API key (optional)

### Quick Start

1. **Clone and Setup**
```bash
git clone <repository-url>
cd qr-solution
npm install
```

2. **Environment Configuration**
```bash
# Create environment file
cp .env.example .env

# Edit with your values
nano .env
```

3. **Start Services**

**Option A: Docker (Recommended)**
```bash
docker-compose up --build
```

**Option B: Local Services**
```bash
# Terminal 1: Start Go uploader
cd services/uploader-go
go run main.go

# Terminal 2: Start API
cd apps/api
npm run dev
```

4. **Verify Deployment**
```bash
# Health check
curl http://localhost:3000/health

# Test QR code creation
curl -X POST http://localhost:3000/qr \
  -H "Content-Type: application/json" \
  -d '{
    "type": "url",
    "data": "https://example.com",
    "file_extension": "png"
  }'
```

## Docker Deployment

### Development Environment

```bash
# Build and start all services
docker-compose up --build

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Docker Configuration

#### Development (`docker-compose.yml`)
- Hot reloading enabled
- Volume mounts for development
- Debug logging
- Single service instances

### Custom Docker Images

```bash
# Build SDK package
docker build -t qr-sdk ./packages/sdk

# Build API with custom base image
docker build -t qr-api:custom ./apps/api

# Build uploader with specific Go version
docker build -t qr-uploader:go1.21 ./services/uploader-go
```

### Environment Setup

### Manual Deployment

1. **Build Applications**
```bash
# Build SDK
cd packages/sdk
npm run build

# Build API
cd apps/api
npm run build

# Build Go uploader
cd services/uploader-go
go build -o uploader-go main.go
```

2. **Deploy Services**
```bash
# Start uploader service
cd services/uploader-go
./uploader-go &

# Start API service
cd apps/api
npm start &
```

3. **Setup Process Management**
```bash
# Using PM2
npm install -g pm2

# Start services with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save
pm2 startup
```

```bash
# API health
curl http://localhost:3000/health

# Uploader health
curl http://localhost:8080/health

# Docker health checks
docker ps --format "table {{.Names}}\t{{.Status}}"
```