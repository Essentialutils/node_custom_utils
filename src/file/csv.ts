import * as fsx from "fs-extra";
import * as fs from "fs";
import path from "node:path";
import { ID } from "../id_utils";
import {
  exportPath,
  resolveExportPath,
  sanitizeFileName,
} from "../utils/utils";

type CsvRow = Record<string, string>;
type CsvValue = string | number | boolean | Date | null | undefined;

/**
 * ## Asynchronously converts a CSV file to a JSON array.
 *
 * Reads a CSV file from a specified path, parsing its content into an array of
 * objects. The parser supports quoted values, embedded commas and newlines,
 * CRLF line endings, UTF-8 BOMs, and empty lines.
 *
 * @param {string} csv_path - The filesystem path to the CSV file.
 * @returns {Promise<CsvRow[]>} - A promise that resolves to an array of objects,
 *                                each representing a row in the CSV file.
 *
 * ### Example
 * ```typescript
 * csvToJson('/path/to/file.csv').then(data => console.log(data));
 * ```
 */
export const csvToJson = async (csv_path: string): Promise<CsvRow[]> => {
  const { parse } = await import("csv-parse/sync");
  const data = await fs.promises.readFile(csv_path, "utf8");

  return parse(data, {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    relax_column_count: true,
    trim: true,
  }) as CsvRow[];
};

const formatCsvValue = (value: unknown): CsvValue => {
  if (value === null || value === undefined) {
    return "";
  }

  if (value instanceof Date) {
    return value;
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return value as CsvValue;
};

/**
 * ## Asynchronously converts an array of JSON objects to a CSV file.
 *
 * The header row is built from the union of all object keys, so rows with
 * different shapes stay aligned. Values are escaped by `csv-stringify`.
 *
 * @param {any[]} json - An array of JSON objects to be converted into a CSV file.
 * @param {string} name - A base name for the generated CSV file. The name is
 *                        sanitized before use.
 * @param {string} [outputDir=exportPath] - Directory where the file is written.
 * @returns {Promise<string>} - A promise that resolves to the path of the saved
 *                              CSV file, or an empty string for an empty input.
 *
 * ### Example
 * ```typescript
 * jsonToCsv([{ name: 'John', age: 30 }], 'users').then(path => console.log(path));
 * ```
 */
export const jsonToCsv = async (
  json: any[],
  name: string,
  outputDir: string = exportPath
): Promise<string> => {
  const idGenerator = new ID(1);

  if (json.length === 0) {
    return "";
  }

  const { stringify } = await import("csv-stringify/sync");

  const headers = Array.from(
    new Set(json.flatMap((obj) => Object.keys(obj)))
  );

  const rows = json.map((obj) =>
    headers.map((header) => formatCsvValue(obj[header]))
  );

  const csvData = stringify(rows, {
    header: true,
    columns: headers,
    record_delimiter: "\n",
  });

  const fileName = `${sanitizeFileName(name).toUpperCase()}_${idGenerator.getSnowflakeID()}.csv`;
  const targetDir = resolveExportPath(outputDir);

  await fsx.ensureDir(targetDir);

  const filePath = path.join(targetDir, fileName);
  await fsx.writeFile(filePath, csvData, "utf8");

  return filePath;
};
