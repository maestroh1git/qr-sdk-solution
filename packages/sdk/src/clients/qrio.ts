import axios from 'axios';

export interface QRIOConfig {
  apiKey?: string;
  baseUrl?: string;
  timeout?: number;
}

export interface QRIORequest {
  type?: 'url' | 'text';
  data: string;
  file_extension?: 'png' | 'svg' | 'pdf';
}

export class QRIOClient {
  private readonly apiKey?: string;
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(config: QRIOConfig = {}) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl || 'https://api.qr.io';
    this.timeout = config.timeout || 10000;
  }

  async generateQRCode(request: QRIORequest): Promise<ArrayBuffer> {
    if (!this.apiKey) {
      throw new Error('API key is required for QR.io API');
    }

    const requestBody = this.buildRequestBody(request);
    
    try {
      const response = await axios.post(`${this.baseUrl}/v1/create`, requestBody, {
        responseType: 'arraybuffer',
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'image/png, image/svg+xml, application/pdf, */*'
        },
        validateStatus: (status) => status >= 200 && status < 300
      });
      
      // Check if the response is actually an image/binary file
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.includes('image/') && !contentType.includes('application/pdf')) {
        // If it's not an image, it's likely an error message
        const errorText = Buffer.from(response.data).toString('utf-8');
        throw new Error(`QR.io API returned non-image response: ${errorText}`);
      }
      
      console.log("Generated QR code successfully, content-type:", contentType);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        let errorMessage = error.message;
        
        // Try to extract error message from response data
        if (error.response?.data) {
          try {
            // Try to parse as text first
            const errorText = Buffer.from(error.response.data).toString('utf-8');
            errorMessage = errorText;
            
            // If it looks like JSON, try to parse it
            if (errorText.startsWith('{') || errorText.startsWith('[')) {
              try {
                const errorJson = JSON.parse(errorText);
                errorMessage = errorJson.message || errorJson.error || errorText;
              } catch {
                // If JSON parsing fails, use the text as is
                errorMessage = errorText;
              }
            }
          } catch {
            errorMessage = 'Unknown error response';
          }
        }
        
        throw new Error(`QR.io API error (${error.response?.status || 'unknown'}): ${errorMessage}`);
      }
      throw new Error(`Failed to generate QR code: ${error}`);
    }
  }

  private buildRequestBody(request: QRIORequest): Record<string, any> {
    const body: Record<string, any> = {
      apikey: this.apiKey,
      data: request.data
    };
    return body;
  }
}
