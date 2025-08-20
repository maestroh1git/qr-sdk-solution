import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { QRCloudinary } from "@maestroh1git/qr-cloudinary-sdk";
import { z } from "zod";

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize SDK
const sdk = new QRCloudinary({
  qrioApiKey: process.env.QRIO_API_KEY,
  qrioBaseUrl: process.env.QRIO_BASE_URL,
  uploaderBaseUrl: process.env.UPLOADER_BASE_URL,
  filenamePrefix: process.env.FILENAME_PREFIX || 'qrcodes',
  timeoutMs: parseInt(process.env.TIMEOUT_MS || '30000')
});

// Validation schemas
const CreateQRCodeSchema = z.object({
  type: z.enum(['url', 'text']),
  data: z.string().min(1, 'Data cannot be empty'),
  file_extension: z.enum(['png', 'svg', 'pdf'])
});

const GetQRCodeSchema = z.object({
  type: z.enum(['url', 'text']),
  data: z.string().min(1, 'Data cannot be empty'),
  file_extension: z.enum(['png', 'svg', 'pdf'])
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || '1.0.0'
  });
});

// Create QR code endpoint
app.post('/qr', async (req, res) => {
  try {
    // Validate request body
    const validatedData = CreateQRCodeSchema.parse(req.body);
    
    // Create QR code
    const result = await sdk.createQRCode(validatedData);
    
    res.status(201).json({
      success: true,
      data: result,
      message: 'QR code created successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    console.error('Error creating QR code:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Get QR code endpoint (creates if doesn't exist)
app.get('/qr', async (req, res) => {
  try {
    // Validate query parameters
    const validatedData = GetQRCodeSchema.parse(req.query);
    
    // Get or create QR code
    const result = await sdk.getQRCode(validatedData);
    
    res.json({
      success: true,
      data: result,
      message: 'QR code retrieved successfully'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    console.error('Error getting QR code:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// Validate input endpoint
app.post('/qr/validate', async (req, res) => {
  try {
    const validatedData = CreateQRCodeSchema.parse(req.body);
    
    // Validate input using SDK
    const validated = sdk.validateInput(validatedData);
    const publicId = sdk.generatePublicId(validatedData);
    
    res.json({
      success: true,
      data: {
        input: validated,
        publicId
      },
      message: 'Input validation successful'
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation error',
        details: error.errors
      });
    }
    
    res.status(500).json({
      success: false,
      error: 'Internal server error',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    });
  }
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not found',
    message: `Route ${req.method} ${req.originalUrl} not found`
  });
});

// Global error handler
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', error);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: 'An unexpected error occurred'
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 QR API server listening on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔗 Create QR: POST http://localhost:${PORT}/qr`);
  console.log(`🔍 Get QR: GET http://localhost:${PORT}/qr`);
  console.log(`✅ Validate: POST http://localhost:${PORT}/qr/validate`);
});
