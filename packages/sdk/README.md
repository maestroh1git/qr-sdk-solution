# QR Cloudinary SDK

A comprehensive NodeJS SDK for generating QR codes via multiple APIs (QR.io and QR Server) and uploading them to Cloudinary.

## Features

- ✅ **QR Code Generation**: Generate QR codes from URLs or text via QR.io API, QR Server API, or qr-image package
- ✅ **Triple Fallback System**: Uses QR.io API → QR Server API → qr-image package (local fallback)
- ✅ **Cloudinary Integration**: Upload and manage QR codes in Cloudinary
- ✅ **Input Validation**: Comprehensive validation with Zod schemas
- ✅ **File Format Support**: PNG, SVG, PDF, GIF, JPEG, and EPS formats
- ✅ **Caching**: Check for existing QR codes before creating new ones
- ✅ **TypeScript Support**: Full TypeScript definitions
- ✅ **Error Handling**: Robust error handling with meaningful messages
- ✅ **Customizable**: Configurable timeouts, prefixes, and endpoints
- ✅ **Simplified Configuration**: No need to specify uploader URL - handled internally
- ✅ **Offline Capability**: Works even when external APIs are unavailable (qr-image fallback)

## Installation

```bash
npm install @maestroh1git/qr-cloudinary-sdk
```

## Quick Start

### Basic Usage (No API Key Required)

```typescript
import { QRCloudinary } from '@maestroh1git/qr-cloudinary-sdk';

// Simplest usage - uses QR Server API as fallback, qr-image as final fallback
const sdk = new QRCloudinary();

// Create a QR code
const result = await sdk.createQRCode({
  type: 'url',
  data: 'https://karposshoes.com',
  file_extension: 'png'
});

console.log(result.url); // https://cloudinary.com/qrcodes/url_karposshoes.com_png
```

### With QR.io API Key (Enhanced Features)

```typescript
import { QRCloudinary } from '@maestroh1git/qr-cloudinary-sdk';

// With QR.io API key for enhanced customization
const sdk = new QRCloudinary({
  qrioApiKey: 'your-api-key', // Optional: enables QR.io features
  filenamePrefix: 'my-qrcodes',
  timeoutMs: 30000
});

// Create a QR code with QR.io customization
const result = await sdk.createQRCode({
  type: 'url',
  data: 'https://karposshoes.com',
  file_extension: 'png',
});
```

## API Reference

### Constructor

```typescript
new QRCloudinary(config?: QRCloudinaryConfig)
```

#### Configuration Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `qrioApiKey` | string | undefined | QR.io API key for enhanced features (optional) |
| `qrioBaseUrl` | string | `https://qr.io` | QR.io API base URL (optional) |
| `uploaderBaseUrl` | string | See fallback strategy | Uploader service URL (optional) |
| `filenamePrefix` | string | `qrcodes` | Cloudinary folder prefix (optional) |
| `timeoutMs` | number | `30000` | Request timeout in milliseconds (optional) |

**Note**: All configuration options are optional. The SDK implements a triple fallback system:
1. **QR.io API** (if API key provided)
2. **QR Server API** (fallback)
3. **qr-image package** (final local fallback)

**Uploader URL Fallback Strategy**:
1. `config.uploaderBaseUrl` (if provided)
2. `process.env.UPLOADER_BASE_URL` (environment variable)
3. `process.env.UPLOADER_URL` (alternative environment variable)
4. `http://uploader:8080` (Docker service name fallback)

### Methods

#### `createQRCode(input: QRCodeInput): Promise<QRCodeResult>`

Creates a new QR code and uploads it to Cloudinary.

```typescript
const result = await sdk.createQRCode({
  type: 'url',
  data: 'https://example.com',
  file_extension: 'png'
});
```

#### `getQRCode(input: QRCodeInput): Promise<QRCodeResult>`

Gets an existing QR code or creates a new one if it doesn't exist.

```typescript
const result = await sdk.getQRCode({
  type: 'text',
  data: 'Hello World',
  file_extension: 'svg'
});
```

#### `validateInput(input: QRCodeInput): QRCodeInput`

Validates input without creating a QR code.

```typescript
const validated = sdk.validateInput({
  type: 'url',
  data: 'https://example.com',
  file_extension: 'png'
});
```

#### `generatePublicId(input: QRCodeInput): string`

Generates the public ID that would be used for a given input.

```typescript
const publicId = sdk.generatePublicId({
  type: 'url',
  data: 'https://example.com',
  file_extension: 'png'
});
// Returns: "qrcodes/url_example.com_png"
```

### Types

#### `QRCodeInput`

```typescript
interface QRCodeInput {
  type: 'url' | 'text';
  data: string;
  file_extension: 'png' | 'svg' | 'pdf';
}
```

#### `QRCodeResult`

```typescript
interface QRCodeResult {
  url: string;
  publicId: string;
  format: string;
  size: number;
}
```

## QR Generation Methods

The SDK supports three QR generation methods with automatic fallback:

### 1. QR.io API (Enhanced Features)
- **Requires**: QR.io API key
- **Formats**: PNG, SVG, PDF
- **Usage**: Automatically used when `qrioApiKey` is provided

### 2. QR Server API (Fallback)
- **Requires**: No API key
- **Features**: Basic QR code generation
- **Formats**: PNG, SVG, GIF, JPEG, EPS
- **Usage**: Used as fallback when QR.io API fails or is not available
- **PDF Support**: Not supported (skipped for PDF requests)

### 3. qr-image Package (Final Local Fallback)
- **Requires**: No API key, works offline
- **Features**: Basic QR code generation, local processing
- **Formats**: PNG, SVG, PDF, EPS
- **Usage**: Final fallback when both QR.io and QR Server APIs are unavailable
- **PDF Support**: Full support
- **Advantage**: Works even when external services are down

## Examples

### Basic Usage (No Configuration)

```typescript
import { QRCloudinary } from '@maestroh1git/qr-cloudinary-sdk';

// Simplest possible usage
const sdk = new QRCloudinary();

// Create QR code for URL
const urlQR = await sdk.createQRCode({
  type: 'url',
  data: 'https://karposshoes.com',
  file_extension: 'png'
});

// Create QR code for text
const textQR = await sdk.createQRCode({
  type: 'text',
  data: 'Hello World!',
  file_extension: 'svg'
});

console.log(urlQR.url); // https://cloudinary.com/qrcodes/url_karposshoes.com_png
console.log(textQR.url); // https://cloudinary.com/qrcodes/text_hello-world_svg
```

### With QR.io API Key (Enhanced Features)

```typescript
import { QRCloudinary } from '@maestroh1git/qr-cloudinary-sdk';

const sdk = new QRCloudinary({
  qrioApiKey: 'your-qrio-api-key',
  filenamePrefix: 'my-qrcodes'
});

// Create QR code with QR.io customization
const result = await sdk.createQRCode({
  type: 'url',
  data: 'https://karposshoes.com',
  file_extension: 'png',
});
```

### Error Handling

```typescript
try {
  const result = await sdk.createQRCode({
    type: 'url',
    data: 'invalid-url',
    file_extension: 'png'
  });
} catch (error) {
  if (error.message.includes('Invalid URL format')) {
    console.log('Please provide a valid URL with http:// or https://');
  } else {
    console.error('Failed to create QR code:', error.message);
  }
}
```

### Configuration Validation

```typescript
const sdk = new QRCloudinary({
  qrioApiKey: process.env.QRIO_API_KEY
});

// Check which method is being used
console.log('QR Generation Method:', sdk.getQRGenerationMethod()); // 'qrio', 'qrserver', or 'qrimage'

// Validate QR.io configuration (if API key is provided)
const validation = await sdk.validateQRIOConfiguration();
if (validation.valid) {
  console.log('QR.io API is properly configured');
} else {
  console.log('QR.io API configuration issue:', validation.error);
}
```

### Different File Formats

```typescript
const sdk = new QRCloudinary();

// PNG format
const pngResult = await sdk.createQRCode({
  type: 'text',
  data: 'PNG Format Test',
  file_extension: 'png'
});

// SVG format
const svgResult = await sdk.createQRCode({
  type: 'text',
  data: 'SVG Format Test',
  file_extension: 'svg'
});

// PDF format (QR.io only, falls back to PNG with qr-image, QR Server skipped)
const pdfResult = await sdk.createQRCode({
  type: 'text',
  data: 'PDF Format Test',
  file_extension: 'pdf'
});
```

## Fallback Mechanism

The SDK implements a robust triple fallback system to ensure QR code generation always works:

### Fallback Order

1. **QR.io API** (if API key provided)
   - Tries to generate QR code with QR.io API
   - If successful, returns the result
   - If fails, falls back to QR Server API

2. **QR Server API** (fallback)
   - Tries to generate QR code with QR Server API (skipped for PDF format)
   - If successful, returns the result
   - If fails, falls back to qr-image package

3. **qr-image Package** (final local fallback)
   - Generates QR code locally using the qr-image package
   - Works offline, no external dependencies
   - Always available as final fallback
   - Full support for PNG, SVG, PDF, and EPS formats

### Benefits

- **High Availability**: Works even when external APIs are down
- **Offline Capability**: qr-image fallback works without internet
- **Automatic Recovery**: Automatically switches between methods
- **Transparent**: No code changes needed, fallback is automatic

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
3. **Length**: Truncated to 30 characters with hash suffix if needed
4. **Case**: Converted to lowercase

## Error Messages

| Error Type | Message | Cause |
|------------|---------|-------|
| Validation | "Invalid URL format. Must include http:// or https:// protocol" | Invalid URL format |
| Validation | "Data cannot be empty" | Empty data string |
| Validation | "Invalid file extension" | Unsupported file format |
| QR.io API | "QR.io API configuration error: {message}" | QR.io API failure |
| QR Server API | "QR Server API error: {message}" | QR Server API failure |
| qr-image | "QR Image generation error: {message}" | Local QR generation failure |
| Uploader | "Upload service error: {message}" | Upload service failure |
| Network | "Failed to create QR code: {message}" | Network or timeout error |
| All Methods | "All QR generation methods failed..." | All three methods failed |

## PDF Format Handling

PDF format has special handling due to limited support across QR generation methods:

### Format Support Matrix

| Method | PNG | SVG | PDF |
|--------|-----|-----|-----|
| QR.io API | ✅ | ✅ | ✅ |
| QR Server API | ✅ | ✅ | ❌ (skipped) |
| qr-image Package | ✅ | ✅ | ✅ |

### PDF Fallback Behavior

When PDF is requested but not supported by the available method:

1. **QR.io API**: Full PDF support with all customization options
2. **QR Server API**: Automatically skipped (not supported)
3. **qr-image Package**: Full PDF support

The SDK will:
- Use the best available method for PDF generation
- Upload with the original PDF extension

### Example: PDF Request Without QR.io API

```typescript
const sdk = new QRCloudinary(); // No QR.io API key

// This will skip QR Server and use qr-image with full PDF support
const result = await sdk.createQRCode({
  type: 'text',
  data: 'Hello World',
  file_extension: 'pdf' // Will generate actual PDF
});
// Console output: "Skipping QR Server API for PDF format (not supported), using qr-image fallback..."
// Console output: "Generating QR code with qr-image package (local fallback)..."
```

## Best Practices

### 1. Use Appropriate File Formats

- **PNG**: Best for web use, good compression
- **SVG**: Scalable, good for print and web
- **PDF**: Best for print and document embedding (QR.io only)

### 2. Handle Errors Gracefully

```typescript
try {
  const result = await sdk.getQRCode(input);
  // Use result
} catch (error) {
  // Log error and provide fallback
  console.error('QR code generation failed:', error.message);
  // Show user-friendly message
}
```

### 3. Validate Input Early

```typescript
// Validate before processing
const validated = sdk.validateInput(userInput);
const publicId = sdk.generatePublicId(validated);

// Check if already exists
const existing = await sdk.getQRCode(validated);
```

### 4. Use QR.io API for Enhanced Features

```typescript
// For basic QR codes, no API key needed
const basicSdk = new QRCloudinary();

// For enhanced customization, provide QR.io API key
const enhancedSdk = new QRCloudinary({
  qrioApiKey: 'your-api-key'
});
```

## Production Deployment

### Uploader URL Configuration

The SDK automatically determines the uploader service URL using a fallback strategy. Here's how to configure it for different deployment scenarios:

#### 1. Docker Compose (Default)
```bash
# No configuration needed - uses Docker service name
UPLOADER_BASE_URL=http://uploader:8080
```

#### 2. Local Development
```bash
# For local development
UPLOADER_BASE_URL=http://localhost:8080
```

#### 3. Programmatic Configuration
```typescript
const sdk = new QRCloudinary({
  uploaderBaseUrl: 'https://my-uploader-service.com',
  // other config...
});
```

### Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `UPLOADER_BASE_URL` | Primary uploader URL | `https://uploader.yourdomain.com` |
| `UPLOADER_URL` | Alternative uploader URL | `http://localhost:8080` |

### Deployment Examples

#### Docker Compose
```yaml
services:
  api:
    environment:
      - UPLOADER_BASE_URL=http://uploader:8080
```

## Troubleshooting

### Common Issues

1. **"Upload service error"**
   - Check if uploader service is running
   - Verify Cloudinary credentials are configured
   - Check network connectivity

2. **"QR.io API configuration error"**
   - Verify QR.io API key is valid
   - Check network connectivity
   - Validate input data

3. **"QR Server API error"**
   - Check network connectivity
   - Verify input data format

4. **"Invalid URL format"**
   - Ensure URLs include protocol (http:// or https://)
   - Check for typos in URL

5. **"Validation error"**
   - Verify all required fields are provided
   - Check file extension is supported (png, svg, pdf)
   - Ensure data is not empty

### Debug Mode

Enable debug logging by setting environment variable:

```bash
DEBUG=qr-cloudinary-sdk:* node your-app.js
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
