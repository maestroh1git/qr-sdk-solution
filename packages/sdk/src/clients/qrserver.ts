import axios from 'axios';

export interface QRServerConfig {
  baseUrl?: string;
  timeout?: number;
}

export interface QRServerRequest {
  // Mandatory parameter
  data: string;
  
  // Optional parameters
  format?: 'png' | 'gif' | 'jpeg' | 'jpg' | 'svg' | 'eps';
}

export class QRServerClient {
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(config: QRServerConfig = {}) {
    this.baseUrl = config.baseUrl || 'https://api.qrserver.com';
    this.timeout = config.timeout || 10000;
  }

  async generateQRCode(request: QRServerRequest): Promise<ArrayBuffer> {
    if (!request.data) {
      throw new Error('Data parameter is required for QR Server API');
    }

    const queryParams = this.buildQueryParams(request);
    
    try {
      const response = await axios.get(`${this.baseUrl}/v1/create-qr-code/`, {
        params: queryParams,
        responseType: 'arraybuffer',
        timeout: this.timeout,
        headers: {
          'Accept': 'image/png, image/gif, image/jpeg, image/svg+xml, application/postscript, */*'
        },
        validateStatus: (status) => status >= 200 && status < 300
      });
      
      // Check if the response is actually an image/binary file
      const contentType = response.headers['content-type'];
      if (!contentType || !contentType.includes('image/') && !contentType.includes('application/postscript')) {
        // If it's not an image, it's likely an error message
        const errorText = Buffer.from(response.data).toString('utf-8');
        throw new Error(`QR Server API returned non-image response: ${errorText}`);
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
        
        throw new Error(`QR Server API error (${error.response?.status || 'unknown'}): ${errorMessage}`);
      }
      throw new Error(`Failed to generate QR code: ${error}`);
    }
  }

  private buildQueryParams(request: QRServerRequest): Record<string, any> {
    const params: Record<string, any> = {
      data: request.data
    };

    return params;
  }
}
