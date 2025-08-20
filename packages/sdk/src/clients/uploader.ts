export interface UploaderConfig {
  baseUrl: string;
  timeout?: number;
}

export interface UploadRequest {
  publicId: string;
  file: ArrayBuffer;
  fileName: string;
  resourceType?: string;
  overwrite?: boolean;
}

export interface UploadResponse {
  url: string;
  publicId: string;
  format: string;
  size: number;
}

export interface ExistsResponse {
  exists: boolean;
  url?: string;
}

export class UploaderClient {
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(config: UploaderConfig) {
    this.baseUrl = config.baseUrl.replace(/\/$/, '');
    this.timeout = config.timeout || 30000;
  }

  async upload(request: UploadRequest): Promise<UploadResponse> {
    const form = new FormData();
    form.append('public_id', request.publicId);
    form.append('resource_type', request.resourceType || 'auto');
    form.append('overwrite', (request.overwrite || false).toString());
    form.append('file', new Blob([request.file]), request.fileName);

    try {
      const response = await fetch(`${this.baseUrl}/upload`, {
        method: 'POST',
        body: form,
        signal: AbortSignal.timeout(this.timeout)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Upload failed: ${response.status} - ${errorText}`);
      }

      const result = await response.json();
      return {
        url: result.url,
        publicId: result.public_id || request.publicId,
        format: result.format || 'unknown',
        size: result.bytes || 0
      };
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Uploader service error: ${error.message}`);
      }
      throw new Error(`Failed to upload file: ${error}`);
    }
  }

  async exists(publicId: string): Promise<ExistsResponse> {
    try {
      const response = await fetch(
        `${this.baseUrl}/exists?public_id=${encodeURIComponent(publicId)}`,
        {
          method: 'GET',
          signal: AbortSignal.timeout(this.timeout)
        }
      );

      if (!response.ok) {
        throw new Error(`Exists check failed: ${response.status}`);
      }

      const result = await response.json();
      
      return {
        exists: result.exists || false,
        url: result.url
      };
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Uploader service error: ${error.message}`);
      }
      throw new Error(`Failed to check file existence: ${error}`);
    }
  }
}
