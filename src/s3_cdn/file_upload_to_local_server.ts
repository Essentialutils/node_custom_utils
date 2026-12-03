import type { UploadedFile } from "express-fileupload";
import fsx from "fs-extra";
import path from "path";
import {
  ALLOWED_EXTENSIONS,
  IFileUploadToLocalServer,
  getFileMd5,
  getPublicDir,
  getUploadFolder,
  sanitizeUploadPath,
} from "./file_upload_utils";

/**
 * ## Uploads a file to the local server.
 * @param {Object} options - The options for file upload.
 * @param {Object} options.req - The request object containing the uploaded files.
 * @param {string} options.pathToUpload - The path on the server where the file will be uploaded.
 * @param {string} options.imageKeyWord - The key in the request object containing the uploaded file.
 * @param {Array} options.fileTypes - An array of allowed file extensions.
 * @param {string} options.publicDir - Root directory for uploads. Defaults to `./public` or `PUBLIC_DIR`.
 * @throws Will throw an error if files are not provided, file format is not supported,
 *         uploaded file already exists, or if there are any file operation errors.
 * @returns {string} - The URL path of the uploaded file on the server.
 *
 *```typescript
 * // Call the FileUploadToLocalServer function
 * const uploadedFileUrl = await FileUploadToLocalServer({
 *   req,
 *   pathToUpload,
 *   imageKeyWord,
 * });
 *```
 **/
export const FileUploadToLocalServer = async ({
  req,
  pathToUpload,
  imageKeyWord,
  fileTypes = ALLOWED_EXTENSIONS,
  publicDir,
}: IFileUploadToLocalServer): Promise<string> => {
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

  const rootDir = path.resolve(getPublicDir(publicDir));
  const safePath = sanitizeUploadPath(pathToUpload);
  const upDir = path.join(rootDir, getUploadFolder(), safePath);
  const fileId = await getFileMd5(uploadedFile);
  const up = path.join(upDir, `${fileId}${ext}`);

  // Check if the uploaded file already exists.
  if (await fsx.pathExists(up)) {
    throw new Error(
      "The file uploaded is already present in our system. Kindly upload a different file."
    );
  }

  // Ensure the upload directory exists and move the uploaded file.
  await fsx.ensureDir(upDir);
  await uploadedFile.mv(up);

  // Return the URL path of the uploaded file.
  return `/${path
    .relative(rootDir, up)
    .split(path.sep)
    .join("/")}`;
};

/**
 * Deletes a file located at the specified path.
 *
 * @param {string} filePath - The relative path of the file to be deleted.
 * @param {string} [publicDir] - Root directory for uploads. Defaults to `./public` or `PUBLIC_DIR`.
 */
export const DeleteLocalServerFile = (
  filePath?: string,
  publicDir?: string
): void => {
  if (!filePath) {
    return;
  }

  const rootDir = path.resolve(getPublicDir(publicDir));
  const safePath = sanitizeUploadPath(filePath);
  const target = path.join(rootDir, safePath);

  if (fsx.existsSync(target)) {
    // Delete the file using fs-extra's unlinkSync method.
    fsx.unlinkSync(target);
  }
};
