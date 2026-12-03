import { createHash } from "node:crypto";
import { promises as fsPromises } from "node:fs";
import type { UploadedFile } from "express-fileupload";
import type { Request } from "express";
import { hasData } from "../common_express_utils";

export interface IFileUploadToLocalServer {
  req: Request;
  pathToUpload: string;
  imageKeyWord?: string;
  fileTypes?: string[];
  /**
   * Root directory used by the local upload helper. Defaults to `./public`.
   */
  publicDir?: string;
}

export interface ISpacesConfig {
  baseUrl: string;
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  region: string;
}

export const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

const MIME_TYPES: Record<string, string> = {
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

/**
 * Returns the MIME type for a file extension.
 */
export const getContentType = (extension: string): string =>
  MIME_TYPES[extension.toLowerCase()] ?? "application/octet-stream";

/**
 * Removes empty, current-directory, and parent-directory segments from an
 * upload path so it cannot escape the configured root directory.
 */
export const sanitizeUploadPath = (value: string): string =>
  value
    .replace(/\\/g, "/")
    .split("/")
    .filter(
      (segment) => segment !== "" && segment !== "." && segment !== ".."
    )
    .join("/");

/**
 * Returns the environment folder used for uploads.
 */
export const getUploadFolder = (): string =>
  process.env.DEBUG === "false" ? "live" : "test";

/**
 * Resolves the root directory used by local uploads.
 */
export const getPublicDir = (publicDir?: string): string =>
  publicDir || process.env.PUBLIC_DIR || "./public";

/**
 * Returns the MD5 checksum of an uploaded file. The checksum reported by
 * `express-fileupload` is used when available; otherwise it is computed from
 * the in-memory buffer or the temporary file.
 *
 * @throws {Error} When neither `md5`, `data`, nor `tempFilePath` is available.
 */
export const getFileMd5 = async (
  uploadedFile: UploadedFile
): Promise<string> => {
  if (hasData(uploadedFile.md5)) {
    return uploadedFile.md5;
  }

  if (uploadedFile.data && uploadedFile.data.length > 0) {
    return createHash("md5").update(uploadedFile.data).digest("hex");
  }

  if (uploadedFile.tempFilePath) {
    const data = await fsPromises.readFile(uploadedFile.tempFilePath);
    return createHash("md5").update(data).digest("hex");
  }

  throw new Error(
    "Unable to determine the uploaded file checksum. Provide file data or a temporary file path."
  );
};

/**
 * Returns the contents of an uploaded file as a Buffer without writing it to
 * a temporary location.
 *
 * @throws {Error} When neither `data` nor `tempFilePath` is available.
 */
export const getUploadedFileBuffer = async (
  uploadedFile: UploadedFile
): Promise<Buffer> => {
  if (uploadedFile.data && uploadedFile.data.length > 0) {
    return uploadedFile.data;
  }

  if (uploadedFile.tempFilePath) {
    return fsPromises.readFile(uploadedFile.tempFilePath);
  }

  throw new Error(
    "Unable to read the uploaded file. Provide file data or a temporary file path."
  );
};

/**
 * Validates CDN environment variables and returns them as a typed object.
 */
export const getSpacesConfig = (): ISpacesConfig => {
  const {
    CDN_BASE_URL,
    CDN_ENDPOINT,
    CDN_ACCESS_KEY_ID,
    CDN_SECRET_ACCESS_KEY,
    CDN_BUCKET,
    CDN_REGION,
  } = process.env;

  if (!hasData(CDN_BASE_URL)) {
    throw new Error("The environment variable 'CDN_BASE_URL' is mandatory.");
  }

  if (!hasData(CDN_ENDPOINT)) {
    throw new Error("The 'CDN_ENDPOINT' environment variable is essential.");
  }

  if (!hasData(CDN_ACCESS_KEY_ID)) {
    throw new Error(
      "The environment variable 'CDN_ACCESS_KEY_ID' is obligatory."
    );
  }

  if (!hasData(CDN_SECRET_ACCESS_KEY)) {
    throw new Error(
      "The 'CDN_SECRET_ACCESS_KEY' environment variable is compulsory."
    );
  }

  if (!hasData(CDN_BUCKET)) {
    throw new Error("The environment variable 'CDN_BUCKET' is necessary.");
  }

  return {
    baseUrl: CDN_BASE_URL!,
    endpoint: CDN_ENDPOINT!,
    accessKeyId: CDN_ACCESS_KEY_ID!,
    secretAccessKey: CDN_SECRET_ACCESS_KEY!,
    bucket: CDN_BUCKET!,
    region: CDN_REGION || "us-east-1",
  };
};

export const envValidator = (): void => {
  getSpacesConfig();
};
