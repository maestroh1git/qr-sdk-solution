import { describe, it, expect, vi, beforeEach } from "vitest";
import { QRCloudinary } from "../src/index";
import { QRIOClient } from "../src/clients/qrio";
import { QRServerClient } from "../src/clients/qrserver";
import { QRImageClient } from "../src/clients/qrimage";
import { UploaderClient } from "../src/clients/uploader";
import { generatePublicId, isValidUrlWithProtocol } from "../src/util/filename";

// Mock the clients
vi.mock("../src/clients/qrio");
vi.mock("../src/clients/qrserver");
vi.mock("../src/clients/qrimage");
vi.mock("../src/clients/uploader");

describe("QRCloudinary SDK", () => {
  let sdk: QRCloudinary;
  let mockQRIOClient: any;
  let mockQRServerClient: any;
  let mockQRImageClient: any;
  let mockUploaderClient: any;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create mock instances
    mockQRIOClient = {
      generateQRCode: vi.fn()
    };
    
    mockQRServerClient = {
      generateQRCode: vi.fn()
    };
    
    mockQRImageClient = {
      generateQRCode: vi.fn()
    };
    
    mockUploaderClient = {
      upload: vi.fn(),
      exists: vi.fn()
    };

    // Mock the constructors
    vi.mocked(QRIOClient).mockImplementation(() => mockQRIOClient);
    vi.mocked(QRServerClient).mockImplementation(() => mockQRServerClient);
    vi.mocked(QRImageClient).mockImplementation(() => mockQRImageClient);
    vi.mocked(UploaderClient).mockImplementation(() => mockUploaderClient);

    sdk = new QRCloudinary({
      qrioApiKey: "test-key",
      uploaderBaseUrl: "http://test-uploader:8080"
    });
  });

  describe("Constructor", () => {
    it("should initialize with default values", () => {
      const sdk = new QRCloudinary({
        uploaderBaseUrl: "http://test:8080"
      });
      
      expect(sdk).toBeInstanceOf(QRCloudinary);
    });

    it("should initialize with custom values", () => {
      const sdk = new QRCloudinary({
        qrioApiKey: "custom-key",
        qrioBaseUrl: "https://custom-qrio.com",
        uploaderBaseUrl: "http://custom-uploader:8080",
        filenamePrefix: "custom-prefix",
        timeoutMs: 5000
      });
      
      expect(sdk).toBeInstanceOf(QRCloudinary);
    });
  });

  describe("Input Validation", () => {
    it("should validate correct URL input", () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };
      
      expect(() => sdk.validateInput(input)).not.toThrow();
    });

    it("should validate correct text input", () => {
      const input = {
        type: "text" as const,
        data: "Hello World",
        file_extension: "svg" as const
      };
      
      expect(() => sdk.validateInput(input)).not.toThrow();
    });

    it("should reject invalid URL", () => {
      const input = {
        type: "url" as const,
        data: "https://",
        file_extension: "png" as const
      };
      
      expect(() => sdk.validateInput(input)).toThrow();
    });

    it("should reject empty data", () => {
      const input = {
        type: "text" as const,
        data: "",
        file_extension: "png" as const
      };
      
      expect(() => sdk.validateInput(input)).toThrow();
    });

    it("should reject invalid file extension", () => {
      const input = {
        type: "text" as const,
        data: "test",
        file_extension: "jpg" as any
      };
      
      expect(() => sdk.validateInput(input)).toThrow();
    });
  });

  describe("Public ID Generation", () => {
    it("should generate correct public ID for URL", () => {
      const input = {
        type: "url" as const,
        data: "https://karposshoes.com",
        file_extension: "png" as const
      };
      
      const publicId = sdk.generatePublicId(input);
      expect(publicId).toBe("qrcodes/url_karposshoes.com_png");
    });

    it("should generate correct public ID for text", () => {
      const input = {
        type: "text" as const,
        data: "Hello World",
        file_extension: "svg" as const
      };
      
      const publicId = sdk.generatePublicId(input);
      expect(publicId).toBe("qrcodes/text_hello-world_svg");
    });
  });

  describe("createQRCode", () => {
    it("should create QR code successfully", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      const mockQRBuffer = new ArrayBuffer(100);
      const mockUploadResult = {
        url: "https://cloudinary.com/test.png",
        publicId: "qrcodes/url_example.com_png",
        format: "png",
        size: 100
      };

      mockQRIOClient.generateQRCode.mockResolvedValue(mockQRBuffer);
      mockUploaderClient.upload.mockResolvedValue(mockUploadResult);

      const result = await sdk.createQRCode(input);

      expect(mockQRIOClient.generateQRCode).toHaveBeenCalledWith({
        type: "url",
        data: "https://example.com",
        file_extension: "png"
      });

      expect(mockUploaderClient.upload).toHaveBeenCalledWith({
        publicId: "qrcodes/url_example.com_png",
        file: mockQRBuffer,
        fileName: "qr.png",
        resourceType: "image",
        overwrite: false
      });

      expect(result).toEqual(mockUploadResult);
    });

    it("should throw error on QR generation failure", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      // Mock all QR generation methods to fail
      mockQRIOClient.generateQRCode.mockRejectedValue(new Error("QR generation failed"));
      mockQRServerClient.generateQRCode.mockRejectedValue(new Error("QR Server failed"));
      mockQRImageClient.generateQRCode.mockRejectedValue(new Error("QR Image failed"));

      await expect(sdk.createQRCode(input)).rejects.toThrow("All QR generation methods failed");
    });

    it("should throw error on upload failure", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      const mockQRBuffer = new ArrayBuffer(100);
      mockQRIOClient.generateQRCode.mockResolvedValue(mockQRBuffer);
      mockUploaderClient.upload.mockRejectedValue(new Error("Upload failed"));

      await expect(sdk.createQRCode(input)).rejects.toThrow("Failed to create QR code: Upload failed");
    });
  });

  describe("getQRCode", () => {
    it("should return existing QR code if it exists", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      const mockExistsResult = {
        exists: true,
        url: "https://cloudinary.com/existing.png"
      };

      mockUploaderClient.exists.mockResolvedValue(mockExistsResult);

      const result = await sdk.getQRCode(input);

      expect(mockUploaderClient.exists).toHaveBeenCalledWith("qrcodes/url_example.com_png");
      expect(result).toEqual({
        url: "https://cloudinary.com/existing.png",
        publicId: "qrcodes/url_example.com_png",
        format: "png",
        size: 0
      });
    });

    it("should create new QR code if it doesn't exist", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      const mockExistsResult = { exists: false };
      const mockQRBuffer = new ArrayBuffer(100);
      const mockUploadResult = {
        url: "https://cloudinary.com/new.png",
        publicId: "qrcodes/url_example.com_png",
        format: "png",
        size: 100
      };

      mockUploaderClient.exists.mockResolvedValue(mockExistsResult);
      mockQRIOClient.generateQRCode.mockResolvedValue(mockQRBuffer);
      mockUploaderClient.upload.mockResolvedValue(mockUploadResult);

      const result = await sdk.getQRCode(input);

      expect(result).toEqual(mockUploadResult);
    });

    it("should create new QR code if exists check fails", async () => {
      const input = {
        type: "url" as const,
        data: "https://example.com",
        file_extension: "png" as const
      };

      const mockQRBuffer = new ArrayBuffer(100);
      const mockUploadResult = {
        url: "https://cloudinary.com/new.png",
        publicId: "qrcodes/url_example.com_png",
        format: "png",
        size: 100
      };

      mockUploaderClient.exists.mockRejectedValue(new Error("Exists check failed"));
      mockQRIOClient.generateQRCode.mockResolvedValue(mockQRBuffer);
      mockUploaderClient.upload.mockResolvedValue(mockUploadResult);

      const result = await sdk.getQRCode(input);

      expect(result).toEqual(mockUploadResult);
    });
  });
});

describe("Utility Functions", () => {
  describe("generatePublicId", () => {
    it("should generate correct public ID for URL", () => {
      const result = generatePublicId("url", "https://karposshoes.com", "png");
      expect(result).toBe("url_karposshoes.com_png");
    });

    it("should handle special characters", () => {
      const result = generatePublicId("text", "Hello & World!", "svg");
      expect(result).toBe("text_hello-world_svg");
    });

    it("should truncate long data", () => {
      const longData = "a".repeat(200);
      const result = generatePublicId("text", longData, "pdf");
      expect(result.length).toBeLessThan(120);
      expect(result).toMatch(/^text_.*_pdf$/);
    });
  });

  describe("isValidUrlWithProtocol", () => {
    it("should validate correct URLs", () => {
      expect(isValidUrlWithProtocol("https://example.com")).toBe(true);
      expect(isValidUrlWithProtocol("http://example.com")).toBe(true);
    });

    it("should reject invalid URLs", () => {
      expect(isValidUrlWithProtocol("not-a-url")).toBe(false);
      expect(isValidUrlWithProtocol("ftp://example.com")).toBe(false);
      expect(isValidUrlWithProtocol("")).toBe(false);
    });
  });
});
