import { createHash } from "crypto";

export type QRType = "url" | "text";
export type QRExtension = "png" | "svg" | "pdf";

/**
 * Generates a sanitized filename for Cloudinary storage
 * Format: type_data_extension
 * Example: url_karposshoes.com_png
 */
export function generatePublicId(type: QRType, data: string, file_extension: QRExtension): string {
  // Clean and normalize the data
  let core = data.trim().toLowerCase();
  
  // For URLs, remove protocol
  if (type === "url") {
    core = core.replace(/^https?:\/\//, "");
  }
  
  // Replace invalid characters with hyphens
  core = core.replace(/[^a-z0-9._-]+/g, "-");
  
  // Replace multiple consecutive hyphens with single hyphen
  core = core.replace(/-+/g, "-");
  
  // Remove leading/trailing hyphens
  core = core.replace(/^-+|-+$/g, "");
  
  // Truncate (Cloudinary has limits)
  if (core.length > 50) {
    const hash = createHash("sha1").update(core).digest("hex").slice(0, 8);
    core = core.slice(0, 22) + "-" + hash;
  }
  
  // Ensure we have a valid core
  if (!core) {
    core = "data";
  }
  
  return `${type}_${core}_${file_extension}`;
}

/**
 * Validates if a string is a valid URL
 */
export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validates if a string is a valid URL with protocol
 */
export function isValidUrlWithProtocol(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
  } catch {
    return false;
  }
}
