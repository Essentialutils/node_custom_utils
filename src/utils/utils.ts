import path from "node:path";

/**
 * Default directory used when exporting CSV and Excel files.
 *
 * Override it with the `EXPORT_PATH` environment variable, or pass an explicit
 * `outputDir` to `jsonToCsv` / `jsonToExcel`.
 */
export const exportPath =
  process.env.EXPORT_PATH || path.join("download", "export");

/**
 * Resolves the directory to write an export to.
 */
export const resolveExportPath = (outputDir?: string): string =>
  outputDir || exportPath;

/**
 * Sanitizes a user-provided file name so it cannot escape the target directory.
 */
export const sanitizeFileName = (
  name: string,
  fallback = "export"
): string => {
  const sanitized = name
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, 100);

  return sanitized || fallback;
};
