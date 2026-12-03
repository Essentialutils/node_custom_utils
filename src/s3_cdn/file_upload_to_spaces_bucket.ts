import type { UploadedFile } from "express-fileupload";
import path from "path";
import type { S3Client } from "@aws-sdk/client-s3";
import {
  ALLOWED_EXTENSIONS,
  IFileUploadToLocalServer,
  ISpacesConfig,
  envValidator,
  getContentType,
  getFileMd5,
  getSpacesConfig,
  getUploadFolder,
  getUploadedFileBuffer,
  sanitizeUploadPath,
} from "./file_upload_utils";
import { hasData } from "../common_express_utils";

let cachedClient: { key: string; client: S3Client } | undefined;

/**
 * Builds (or reuses) an S3 client for the current Spaces configuration. The
 * AWS SDK is loaded lazily so importing the package does not require it.
 */
const getS3Client = async (config: ISpacesConfig): Promise<S3Client> => {
  const key = [
    config.endpoint,
    config.region,
    config.accessKeyId,
    config.secretAccessKey,
  ].join("|");

  if (!cachedClient || cachedClient.key !== key) {
    const { S3Client: S3ClientConstructor } = await import(
      "@aws-sdk/client-s3"
    );

    cachedClient = {
      key,
      client: new S3ClientConstructor({
        endpoint: config.endpoint,
        region: config.region,
        forcePathStyle: true,
        credentials: {
          accessKeyId: config.accessKeyId,
          secretAccessKey: config.secretAccessKey,
        },
      }),
    };
  }

  return cachedClient.client;
};

/**
 * ## Uploads a file to the specified DigitalOcean Spaces bucket.
 * @async
 * @function
 * @param {Object} options - The options for file upload.
 * @param {Object} options.req - The request object containing files to upload.
 * @param {string} options.pathToUpload - The path within the bucket where the file will be uploaded.
 * @param {string} options.imageKeyWord - The keyword to identify the image file in the request.
 * @param {Array} [options.fileTypes=ALLOWED_EXTENSIONS] - Allowed file extensions for upload.
 * @throws {Error} Throws an error if the file format is not supported or if files are not provided in the request.
 * @returns {Promise<string>} A Promise that resolves with the key of the uploaded file.
 *
 * ```typescript
 * // Allowed file extensions for upload
 * const allowedExtensions = ['.jpg', '.png', '.jpeg'];
 *
 * // Upload the file to the specified bucket
 * const uploadedFileKey = await FileUploadToSpacesBucket({
 *   req,
 *   pathToUpload,
 *   imageKeyWord,
 *   fileTypes: allowedExtensions,
 * });
 * ```
 **/
export const FileUploadToSpacesBucket = async ({
  req,
  pathToUpload,
  imageKeyWord,
  fileTypes = ALLOWED_EXTENSIONS,
}: IFileUploadToLocalServer): Promise<string> => {
  const config = getSpacesConfig();
  const s3 = await getS3Client(config);

  const { files } = req;

  // Check if files are provided in the request.
  if (!files || Object.keys(files).length === 0) {
    throw new Error(
      "It appears that no file has been uploaded on your part. Kindly proceed to upload the necessary document."
    );
  }

  // Get the uploaded file and its extension.
  const uploadedFile = files[imageKeyWord ?? "img"] as UploadedFile;

  if (!uploadedFile?.name) {
    throw new Error(
      `No file specified for ${imageKeyWord ?? "img"} has been provided.`
    );
  }

  const ext = path.extname(uploadedFile.name).toLowerCase();

  // Check if the file format is supported.
  if (!fileTypes.includes(ext)) {
    throw new Error("The file format you have submitted is not compatible.");
  }

  const safePath = sanitizeUploadPath(pathToUpload);
  const fileId = await getFileMd5(uploadedFile);
  const body = await getUploadedFileBuffer(uploadedFile);
  const key = [getUploadFolder(), safePath, `${fileId}${ext}`]
    .filter((segment) => segment !== "")
    .join("/");

  const { PutObjectCommand } = await import("@aws-sdk/client-s3");

  await s3.send(
    new PutObjectCommand({
      Bucket: config.bucket,
      Key: key,
      Body: body,
      ACL: "public-read",
      ContentType: getContentType(ext),
    })
  );

  if (process.env.DEBUG === "true") {
    console.log("from s3 ", { key });
  }

  return key;
};

/**
 * Deletes a file from a DigitalOcean Spaces bucket.
 *
 * Configuration, validation, and network errors are propagated to the caller.
 *
 * @param {string} Key - The unique key of the file to be deleted.
 * @returns {Promise<boolean>} A promise that resolves to true when the delete request succeeds.
 * @throws {Error} If the key is missing/invalid or the delete request fails.
 *
 * @example
 * // Attempt to delete the file
 * const isDeleted = await DeleteFileSpacesBucket(fileKey);
 */
export const DeleteFileSpacesBucket = async (Key?: string): Promise<boolean> => {
  const config = getSpacesConfig();

  if (!Key) {
    throw new Error("Undefined Key");
  }

  if (!hasData(Key)) {
    throw new Error("Invalid Key");
  }

  const s3 = await getS3Client(config);
  const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");

  await s3.send(
    new DeleteObjectCommand({
      Bucket: config.bucket,
      Key,
    })
  );

  return true;
};
