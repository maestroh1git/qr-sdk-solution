import * as qr from 'qr-image';

export interface QRImageRequest {
  data: string;
  format: 'png' | 'svg' | 'pdf';
  size?: number;
}

export interface QRImageConfig {
  timeout?: number;
}

export class QRImageClient {
  private readonly timeout: number;

  constructor(config: QRImageConfig = {}) {
    this.timeout = config.timeout || 30000;
  }

  /**
   * Generates a QR code using the qr-image package
   */
  async generateQRCode(request: QRImageRequest): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      try {
        const options: any = {
          type: request.format, // qr-image supports png, svg, pdf, eps
          size: request.size || 8,
        };

        // Generate QR code buffer
        const qrBuffer = qr.imageSync(request.data, options);
        
        if (!qrBuffer) {
          reject(new Error('Failed to generate QR code with qr-image'));
          return;
        }

        // Convert Buffer to ArrayBuffer
        if (Buffer.isBuffer(qrBuffer)) {
          const arrayBuffer = qrBuffer.buffer.slice(
            qrBuffer.byteOffset,
            qrBuffer.byteOffset + qrBuffer.byteLength
          ) as ArrayBuffer;
          resolve(arrayBuffer);
        } else if (typeof qrBuffer === 'string') {
          // For SVG format, convert string to ArrayBuffer
          const encoder = new TextEncoder();
          const arrayBuffer = encoder.encode(qrBuffer).buffer as ArrayBuffer;
          resolve(arrayBuffer);
        } else {
          reject(new Error('Unexpected return type from qr-image'));
        }
      } catch (error) {
        reject(new Error(`QR Image generation error: ${error instanceof Error ? error.message : String(error)}`));
      }
    });
  }
}
