# QR API - REST API Documentation

A secure and scalable REST API for generating QR codes via QR.io and storing them in Cloudinary.

## Features

- 🔒 **Security**: Rate limiting, CORS protection, input validation
- 🚀 **Performance**: Optimized for high throughput
- 📊 **Monitoring**: Health checks and comprehensive logging
- 🛡️ **Error Handling**: Graceful error handling with meaningful responses

## Quick Start

### Prerequisites

- Node.js 22+
- Go 1.21+ (for uploader service)
- Cloudinary account (pdf delivery enabled)
- QR.io API key (optional)

### Running the API

```bash
# Using Docker (recommended)
docker-compose up --build

# Or locally
npm install
npm run dev
```

The API will be available at `http://localhost:3000`

## API Endpoints

### Base URL
```
http://localhost:3000
```

### Authentication
Currently, the API doesn't require authentication, but rate limiting is applied per IP address.

### Rate Limiting
- **Limit**: 100 requests per 15 minutes per IP
- **Headers**: Rate limit information is included in response headers

## Endpoints

### 1. Create QR Code

**POST** `/qr`

Create a new QR code and upload it to Cloudinary.

#### Request Body
```json
{
  "type": "url",
  "data": "https://karposshoes.com",
  "file_extension": "png"
}
```

#### Parameters

| Parameter | Type | Required | Description | Values |
|-----------|------|----------|-------------|--------|
| `type` | string | Yes | Type of QR code content | `"url"` or `"text"` |
| `data` | string | Yes | Content to encode in QR code | Valid URL (for type="url") or any text |
| `file_extension` | string | Yes | Output file format | `"png"`, `"svg"`, or `"pdf"` |

#### Response

**Success (201 Created)**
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

**Error (400 Bad Request)**
```json
{
  "success": false,
  "error": "Validation error",
  "details": [
    {
      "code": "invalid_string",
      "message": "Invalid URL format. Must include http:// or https:// protocol",
      "path": ["data"]
    }
  ]
}
```

#### Examples

**Create URL QR Code**
```bash
curl -X POST http://localhost:3000/qr \
  -H "Content-Type: application/json" \
  -d '{
    "type": "url",
    "data": "https://karposshoes.com",
    "file_extension": "png"
  }'
```

**Create Text QR Code**
```bash
curl -X POST http://localhost:3000/qr \
  -H "Content-Type: application/json" \
  -d '{
    "type": "text",
    "data": "Hello World!",
    "file_extension": "svg"
  }'
```

---

### 3. Get QR Code

**GET** `/qr`

Get an existing QR code or create a new one if it doesn't exist.

#### Query Parameters

| Parameter | Type | Required | Description | Values |
|-----------|------|----------|-------------|--------|
| `type` | string | Yes | Type of QR code content | `"url"` or `"text"` |
| `data` | string | Yes | Content to encode in QR code | Valid URL (for type="url") or any text |
| `file_extension` | string | Yes | Output file format | `"png"`, `"svg"`, or `"pdf"` |

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "data": {
    "url": "https://cloudinary.com/qrcodes/url_karposshoes.com_png",
    "publicId": "qrcodes/url_karposshoes.com_png",
    "format": "png",
    "size": 1024
  },
  "message": "QR code retrieved successfully"
}
```

#### Examples

**Get URL QR Code**
```bash
curl "http://localhost:3000/qr?type=url&data=https://karposshoes.com&file_extension=png"
```

**Get Text QR Code**
```bash
curl "http://localhost:3000/qr?type=text&data=Hello%20World&file_extension=svg"
```

---

### 4. Validate Input

**POST** `/qr/validate`

Validate input parameters without creating a QR code.

#### Request Body
```json
{
  "type": "url",
  "data": "https://karposshoes.com",
  "file_extension": "png"
}
```

#### Response

**Success (200 OK)**
```json
{
  "success": true,
  "data": {
    "input": {
      "type": "url",
      "data": "https://karposshoes.com",
      "file_extension": "png"
    },
    "publicId": "qrcodes/url_karposshoes.com_png"
  },
  "message": "Input validation successful"
}
```

#### Example
```bash
curl -X POST http://localhost:3000/qr/validate \
  -H "Content-Type: application/json" \
  -d '{
    "type": "url",
    "data": "https://karposshoes.com",
    "file_extension": "png"
  }'
```

## Response Format

All API endpoints return consistent JSON responses:

### Success Response
```json
{
  "success": true,
  "data": any,
  "message": string
}
```

### Error Response
```json
{
  "success": false,
  "error": string,
  "message": string,
  "details"?: any
}
```

## Error Codes

| HTTP Status | Error Type | Description |
|-------------|------------|-------------|
| `400` | Validation Error | Invalid input parameters |
| `429` | Rate Limit Exceeded | Too many requests |
| `500` | Internal Server Error | Server-side error |
| `502` | Bad Gateway | Uploader service unavailable |
| `503` | Service Unavailable | QR.io service unavailable |

## File Naming Convention

QR codes are stored in Cloudinary with the following naming convention:

```
{prefix}/{type}_{sanitized_data}_{extension}
```

### Examples
- `qrcodes/url_karposshoes.com_png`
- `qrcodes/text_hello-world_svg`
- `qrcodes/url_example.com_pdf`

### Sanitization Rules
1. **URLs**: Protocol (http://, https://) is removed
2. **Special Characters**: Replaced with hyphens
3. **Length**: Truncated to 100 characters with hash suffix if needed
4. **Case**: Converted to lowercase

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | API server port |
| `QRIO_API_KEY` | undefined | QR.io API key (optional) |
| `QRIO_BASE_URL` | `https://qr.io` | QR.io API base URL |
| `FILENAME_PREFIX` | `qrcodes` | Cloudinary folder prefix |
| `TIMEOUT_MS` | `30000` | Request timeout |
| `ALLOWED_ORIGINS` | `*` | CORS allowed origins |

### Rate Limiting Configuration

```javascript
{
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
}
```

## Security Features

### 1. Input Validation
- Comprehensive validation using Zod schemas
- URL format validation for type="url"
- File extension validation
- Data length limits

### 2. Rate Limiting
- 100 requests per 15 minutes per IP
- Configurable limits
- Rate limit headers in responses

### 3. CORS Protection
- Configurable allowed origins
- Secure defaults
- Credentials support

### 4. Security Headers
- Helmet.js for security headers
- XSS protection
- Content Security Policy
- HSTS headers

### 5. Error Handling
- No sensitive information in error messages
- Structured error responses
- Proper HTTP status codes

## Monitoring

### Health Check
```bash
curl http://localhost:3000/health
```

### Logs
```bash
# Docker logs
docker-compose logs -f api

# Application logs
tail -f logs/api.log
```

### Metrics
- Request count
- Response times
- Error rates
- Rate limit hits

## Best Practices

### 1. Use Appropriate HTTP Methods
- `POST /qr` for creating new QR codes
- `GET /qr` for retrieving existing QR codes
- `POST /qr/validate` for validation

### 2. Handle Rate Limiting
```javascript
// Check rate limit headers
const rateLimitRemaining = response.headers['x-ratelimit-remaining'];
const rateLimitReset = response.headers['x-ratelimit-reset'];
```

### 3. Error Handling
```javascript
try {
  const response = await fetch('/qr', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  
  if (!response.ok) {
    const error = await response.json();
    console.error('API Error:', error.message);
  }
} catch (error) {
  console.error('Network Error:', error);
}
```

## Troubleshooting

### Common Issues

1. **"Validation error"**
   - Check input parameters
   - Ensure URLs include protocol
   - Verify file extension is supported

2. **"Rate limit exceeded"**
   - Reduce request frequency
   - Implement exponential backoff
   - Check rate limit headers

3. **"Internal server error"**
   - Check server logs
   - Verify uploader service is running
   - Check Cloudinary credentials

4. **"Bad gateway"**
   - Verify uploader service is accessible
   - Check network connectivity
   - Restart uploader service

### Debug Mode

Enable debug logging:
```bash
DEBUG=qr-api:* npm run dev
```

## Support

For issues and questions:
1. Check the documentation
2. Review error messages
3. Check server logs
4. Create an issue with detailed information
