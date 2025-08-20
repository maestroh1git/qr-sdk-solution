# QR Solution - Complete NodeJS SDK & API

A comprehensive solution for generating QR codes via QR.io API and uploading them to Cloudinary, with a complete NodeJS SDK and REST API.

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   NodeJS SDK    │───▶│   QR.io API     │    │   Cloudinary    │
│   (Validation)  │    │   (QR Gen)      │    │   (Storage)     │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       ▲
         ▼                       ▼                       │
┌─────────────────┐    ┌─────────────────┐              │
│   Express API   │───▶│   Go Uploader   │──────────────┘
│   (REST)        │    │   (Cloudinary)  │
└─────────────────┘    └─────────────────┘
```

## 📦 Components

- **NodeJS SDK** (`packages/sdk/`) - Core SDK with validation and orchestration
- **Express API** (`apps/api/`) - REST API with security and rate limiting
- **Go Uploader Service** (`services/uploader-go/`) - Cloudinary integration
- **Comprehensive Tests** - Unit and integration tests

## 🚀 Quick Start

### Prerequisites

- Node.js 22+
- Go 1.21+
- Docker & Docker Compose
- Cloudinary account
- QR.io API key (optional)

### Environment Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd qr-solution
```

2. Create environment file:
```bash
cp .env.example .env
```

3. Fill in your environment variables:
```env
# Cloudinary Configuration
CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name

# QR.io Configuration (optional)
QRIO_API_KEY=your_qrio_api_key
QRIO_BASE_URL=https://qr.io

# API Configuration
UPLOADER_BASE_URL=http://uploader:8080
FILENAME_PREFIX=qrcodes
TIMEOUT_MS=30000
ALLOWED_ORIGINS=http://localhost:3000,https://yourdomain.com
```

### Running with Docker

```bash
# Build and start all services
docker-compose up --build

# The API will be available at http://localhost:3000
# The uploader service will be available at http://localhost:8080
```

### Running Locally

```bash
# Install dependencies
npm install

# Build packages
npm run build

# Start Go uploader service
cd services/uploader-go
go run main.go

# Start API (in another terminal)
cd apps/api
npm run dev
```

## 📚 Usage

### SDK Usage

```typescript
import { QRCloudinary } from '@maestroh1git/qr-cloudinary-sdk';

const sdk = new QRCloudinary({
  qrioApiKey: 'your-api-key', // optional: enables QR.io features
  filenamePrefix: 'qrcodes'
});

// Create a plain QR code
const result = await sdk.createQRCode({
  type: 'url',
  data: 'https://karposshoes.com',
  file_extension: 'png'
});

console.log(result.url); // https://cloudinary.com/qrcodes/url_karposshoes.com_png



// Get existing QR code or create new one
const existing = await sdk.getQRCode({
  type: 'text',
  data: 'Hello World',
  file_extension: 'svg'
});
```

### API Usage

#### Create QR Code
```bash
curl -X POST http://localhost:3000/qr \
  -H "Content-Type: application/json" \
  -d '{
    "type": "url",
    "data": "https://karposshoes.com",
    "file_extension": "png"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "url": "https://cloudinary.com/qrcodes/url_karposshoes.com_png",
    "publicId": "qrcodes/url_karposshoes.com_png",
    "format": "png",
    "size": 1024
  },
  "message": "QR code created successfully"
}
```

#### Get QR Code
```bash
curl "http://localhost:3000/qr?type=url&data=https://karposshoes.com&file_extension=png"
```

#### Validate Input
```bash
curl -X POST http://localhost:3000/qr/validate \
  -H "Content-Type: application/json" \
  -d '{
    "type": "url",
    "data": "https://karposshoes.com",
    "file_extension": "png"
  }'
```


## 🔧 Configuration

### SDK Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `qrioApiKey` | string | undefined | QR.io API key for authentication |
| `qrioBaseUrl` | string | `https://qr.io` | QR.io API base URL |
| `uploaderBaseUrl` | string | required | Go uploader service URL |
| `filenamePrefix` | string | `qrcodes` | Cloudinary folder prefix |
| `timeoutMs` | number | `30000` | Request timeout in milliseconds |

### API Configuration

| Environment Variable | Default | Description |
|---------------------|---------|-------------|
| `PORT` | `3000` | API server port |
| `UPLOADER_BASE_URL` | `http://uploader:8080` | Uploader service URL |
| `QRIO_API_KEY` | qr-io-api-key | QR.io API key (optional) |
| `QRIO_BASE_URL` | `https://api.qr.io` | QR.io API base URL |
| `FILENAME_PREFIX` | `qrcodes` | Cloudinary folder prefix |
| `TIMEOUT_MS` | `30000` | Request timeout |
| `ALLOWED_ORIGINS` | `*` | CORS allowed origins |

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Specific Tests
```bash
# SDK tests only
npm run test -- packages/sdk

# API tests only
npm run test -- tests/integration
```

### Test Coverage
```bash
npm run test:coverage
```

## 📋 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `POST` | `/qr` | Create new QR code |
| `GET` | `/qr` | Get existing QR code |
| `POST` | `/qr/validate` | Validate input without creating |

### Request/Response Format

All endpoints return consistent JSON responses:

```typescript
// Success Response
{
  "success": true,
  "data": any,
  "message": string
}

// Error Response
{
  "success": false,
  "error": string,
  "message": string,
  "details"?: any
}
```

## 🔒 Security Features

- **Input Validation**: Comprehensive validation using Zod
- **Rate Limiting**: 100 requests per 15 minutes per IP
- **CORS Protection**: Configurable allowed origins
- **Helmet**: Security headers
- **Error Handling**: Graceful error handling without exposing internals

## 📁 File Naming Convention

QR codes are stored in Cloudinary with the following naming convention:
```
{prefix}/{type}_{sanitized_data}_{extension}
```

Examples:
- `qrcodes/url_karposshoes.com_png`
- `qrcodes/text_hello-world_svg`
- `qrcodes/url_example.com_pdf`

## 🚀 Deployment

### Docker Deployment
```bash
# Production build
docker-compose -f docker-compose.prod.yml up -d

# With custom environment
docker-compose -f docker-compose.prod.yml --env-file .env.prod up -d
```

### Manual Deployment
```bash
# Build SDK
cd packages/sdk && npm run build

# Build API
cd apps/api && npm run build

# Start services
cd services/uploader-go && go build && ./uploader-go
cd apps/api && npm start
```

## 📈 Monitoring

### Health Check
```bash
curl http://localhost:3000/health
```

### Logs
```bash
# Docker logs
docker-compose logs -f api
docker-compose logs -f uploader

# Application logs
tail -f logs/api.log
tail -f logs/uploader.log
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Run the test suite
6. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details.

## 🆘 Support

For issues and questions:
1. Check the documentation
2. Search existing issues
3. Create a new issue with detailed information

## 🔄 Changelog

### v0.1.0
- Initial release
- Complete SDK implementation
- REST API with security features
- Comprehensive test suite
- Docker support
- Documentation
