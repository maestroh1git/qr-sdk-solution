import { z } from "zod";
import { QRIOClient, QRIORequest } from "./clients/qrio";
import { QRServerClient, QRServerRequest } from "./clients/qrserver";
import { QRImageClient, QRImageRequest } from "./clients/qrimage";
import { UploaderClient, UploadRequest } from "./clients/uploader";
import { generatePublicId, isValidUrlWithProtocol, QRType, QRExtension } from "./util/filename";

// Validation schemas
const QRCodeInputSchema = z.object({
  type: z.enum(["url", "text"]),
  data: z.string().min(1, "Data cannot be empty"),
  file_extension: z.enum(["png", "svg", "pdf"]),
}).refine((data) => {
  // If type is "url", data must be a valid URL
  if (data.type === "url") {
    return isValidUrlWithProtocol(data.data);
  }
  return true;
}, {
  message: "When type is 'url', data must be a valid URL with http:// or https:// protocol",
  path: ["data"]
});

export interface QRCloudinaryConfig {
  qrioApiKey?: string;
  qrioBaseUrl?: string;
  uploaderBaseUrl?: string; // Optional: defaults to environment variable or Docker service name
  filenamePrefix?: string;
  timeoutMs?: number;
}

export interface QRCodeInput {
  type: QRType;
  data: string;
  file_extension: QRExtension;
}

export interface QRCodeResult {
  url: string;
  publicId: string;
  format: string;
  size: number;
}

export class QRCloudinary {
  private readonly qrioClient?: QRIOClient;
  private readonly qrServerClient: QRServerClient;
  private readonly qrImageClient: QRImageClient;
  private readonly uploaderClient: UploaderClient;
  private readonly prefix: string;
  private readonly timeout: number;
  private readonly useQRIO: boolean;

  constructor(config: QRCloudinaryConfig = {}) {
    this.timeout = config.timeoutMs || 30000;
    this.prefix = config.filenamePrefix || "qrcodes";
    
    // Initialize QR.io client if API key is provided
    if (config.qrioApiKey) {
      this.qrioClient = new QRIOClient({
        apiKey: config.qrioApiKey,
        baseUrl: config.qrioBaseUrl,
        timeout: this.timeout
      });
      this.useQRIO = true;
      console.log("Using QR.io API for QR code generation");
    } else {
      this.useQRIO = false;
      console.log("Using QR Server API for QR code generation (no QR.io API key provided)");
    }

    // Initialize QR Server client as fallback
    this.qrServerClient = new QRServerClient({
      timeout: this.timeout
    });

    // Initialize QR Image client as final fallback
    this.qrImageClient = new QRImageClient({
      timeout: this.timeout
    });

    // Determine uploader URL with fallback strategy
    const uploaderUrl = config.uploaderBaseUrl || 
                       process.env.UPLOADER_BASE_URL || 
                       process.env.UPLOADER_URL ||
                       'http://uploader:8080'; // Docker service name fallback

    // Initialize uploader client with determined URL
    this.uploaderClient = new UploaderClient({
      baseUrl: uploaderUrl,
      timeout: this.timeout
    });

    console.log(`Uploader service URL: ${uploaderUrl}`);
  }

  /**
   * Creates a new QR code and uploads it to Cloudinary
   */
  async createQRCode(input: QRCodeInput): Promise<QRCodeResult> {
    // Validate input
    const validatedInput = QRCodeInputSchema.parse(input);
    
    // Determine QR type based on data content
    const qrType = validatedInput.data.startsWith('http://') || validatedInput.data.startsWith('https://') ? 'url' : 'text';
    
    // Generate public ID for Cloudinary
    const publicId = `${this.prefix}/${generatePublicId(
      qrType,
      validatedInput.data,
      validatedInput.file_extension
    )}`;

    try {
      let qrCodeBuffer: ArrayBuffer | undefined;

      // Try QR.io API first (if available)
      if (this.useQRIO && this.qrioClient) {
        try {
          const qrRequest: QRIORequest = {
            data: validatedInput.data,
            type: qrType,
            file_extension: validatedInput.file_extension,
          };

          console.log("Generating QR code with QR.io API...");
          qrCodeBuffer = await this.qrioClient.generateQRCode(qrRequest);
        } catch (error) {
          console.warn("QR.io API failed, falling back to QR Server:", error);
        }
      }

      // Try QR Server API as second option (skip for PDF format since QR Server doesn't support it)
      if (!qrCodeBuffer && validatedInput.file_extension !== 'pdf') {
        try {
          const qrRequest: QRServerRequest = {
            data: validatedInput.data,
            format: validatedInput.file_extension,
          };

          console.log("Generating QR code with QR Server API...");
          qrCodeBuffer = await this.qrServerClient.generateQRCode(qrRequest);
        } catch (error) {
          console.warn("QR Server API failed, falling back to qr-image:", error);
        }
      } else if (!qrCodeBuffer && validatedInput.file_extension === 'pdf') {
        console.log("Skipping QR Server API for PDF format (not supported), using qr-image fallback...");
      }

      // Use qr-image as final fallback
      if (!qrCodeBuffer) {
        try {
          const qrRequest: QRImageRequest = {
            data: validatedInput.data,
            format: validatedInput.file_extension, // qr-image supports png, svg, pdf, eps
            size: 8,
          };

          console.log("Generating QR code with qr-image package (local fallback)...");
          
          qrCodeBuffer = await this.qrImageClient.generateQRCode(qrRequest);
        } catch (error) {
          throw new Error(`All QR generation methods failed. QR.io: ${this.useQRIO ? 'failed' : 'not available'}, QR Server: ${validatedInput.file_extension === 'pdf' ? 'not supported for PDF' : 'failed'}, qr-image: failed. Last error: ${error instanceof Error ? error.message : String(error)}`);
        }
      }

      console.log("QR code generated successfully, buffer size:", qrCodeBuffer.byteLength);
      
      // Upload to Cloudinary via Go uploader
      const uploadRequest: UploadRequest = {
        publicId,
        file: qrCodeBuffer,
        fileName: `qr.${validatedInput.file_extension}`,
        resourceType: validatedInput.file_extension === "pdf" ? "auto" : "image",
        overwrite: false
      };

      console.log("Uploading to Cloudinary...");
      const uploadResult = await this.uploaderClient.upload(uploadRequest);
      console.log("Upload successful:", uploadResult.url);

      return {
        url: uploadResult.url,
        publicId: uploadResult.publicId,
        format: uploadResult.format,
        size: uploadResult.size
      };
    } catch (error) {
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.message.includes('QR.io API error')) {
          throw new Error(`QR.io API configuration error: ${error.message}. Please check your QRIO_API_KEY environment variable.`);
        } else if (error.message.includes('QR Server API error')) {
          throw new Error(`QR Server API error: ${error.message}`);
        } else if (error.message.includes('Uploader service error')) {
          throw new Error(`Upload service error: ${error.message}. Please check your CLOUDINARY_URL configuration.`);
        } else {
          throw new Error(`Failed to create QR code: ${error.message}`);
        }
      }
      throw new Error(`Failed to create QR code: ${String(error)}`);
    }
  }

  /**
   * Gets an existing QR code or creates a new one if it doesn't exist
   */
  async getQRCode(input: QRCodeInput): Promise<QRCodeResult> {
    // Validate input
    const validatedInput = QRCodeInputSchema.parse(input);
    
    // Determine QR type based on data content
    const qrType = validatedInput.data.startsWith('http://') || validatedInput.data.startsWith('https://') ? 'url' : 'text';
    
    // Generate public ID for Cloudinary
    const publicId = `${this.prefix}/${generatePublicId(
      qrType,
      validatedInput.data,
      validatedInput.file_extension
    )}`;

    try {
      // Check if QR code already exists
      const existsResult = await this.uploaderClient.exists(publicId);
      
      if (existsResult.exists && existsResult.url) {
        // Return existing QR code
        return {
          url: existsResult.url,
          publicId,
          format: validatedInput.file_extension,
          size: 0 // Size not available from exists check
        };
      }
    } catch (error) {
      // If exists check fails, continue to create new QR code
      console.warn(`Failed to check existing QR code: ${error}`);
    }

    // Create new QR code if it doesn't exist
    return this.createQRCode(validatedInput);
  }

  /**
   * Validates input without creating a QR code
   */
  validateInput(input: QRCodeInput): QRCodeInput {
    return QRCodeInputSchema.parse(input);
  }

  /**
   * Generates the public ID that would be used for a given input
   */
  generatePublicId(input: QRCodeInput): string {
    const validatedInput = QRCodeInputSchema.parse(input);
    const qrType = validatedInput.data.startsWith('http://') || validatedInput.data.startsWith('https://') ? 'url' : 'text';
    return `${this.prefix}/${generatePublicId(
      qrType,
      validatedInput.data,
      validatedInput.file_extension
    )}`;
  }
}

// Export types and utilities
export type { QRType, QRExtension } from "./util/filename";
export { generatePublicId as generateQRPublicId } from "./util/filename";
export { isValidUrlWithProtocol } from "./util/filename";

// Export QR Server client
export { QRServerClient, QRServerRequest, QRServerConfig } from "./clients/qrserver";
