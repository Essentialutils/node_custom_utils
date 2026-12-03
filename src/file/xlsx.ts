import type { CellValue } from "exceljs";
import * as fsx from "fs-extra";
import path from "node:path";
import { ID } from "../id_utils";
import {
  exportPath,
  resolveExportPath,
  sanitizeFileName,
} from "../utils/utils";

/**
 * @interface Data
 * @description Represents a generic data structure where keys are strings and values can be of any type.
 */
interface Data {
  [key: string]: any;
}

type ExcelJSModule = typeof import("exceljs");

/**
 * Loads ExcelJS in both ESM and CommonJS environments. When ExcelJS is loaded
 * through a native dynamic import in CommonJS, its exports are available on
 * `default`.
 */
const loadExcelJS = async (): Promise<ExcelJSModule> => {
  const excelModule = await import("exceljs");
  const defaultExport = (excelModule as { default?: ExcelJSModule }).default;

  return defaultExport ?? (excelModule as ExcelJSModule);
};

const INVALID_SHEET_NAME_CHARS = /[\\/?*[\]:]/g;

/**
 * Sanitizes a name so it can be used as an Excel worksheet name.
 */
const sanitizeSheetName = (name: string): string => {
  const sanitized = name
    .replace(INVALID_SHEET_NAME_CHARS, "_")
    .replace(/^'+|'+$/g, "")
    .trim();

  return (sanitized || "Sheet1").slice(0, 31);
};

const formatExcelValue = (value: unknown): CellValue => {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Date || typeof value !== "object") {
    return value as CellValue;
  }

  return JSON.stringify(value);
};

/**
 * @function jsonToExcel
 * @description Converts JSON data to an Excel file and saves it.
 *
 * The worksheet name is sanitized and truncated to Excel's 31-character limit.
 * Columns are built from the union of all object keys.
 *
 * @param {Data[]} jsonData - An array of objects representing the JSON data to be converted.
 * @param {string} fileName - The base name for the generated Excel file.
 * @param {string} [outputDir=exportPath] - Directory where the file is written.
 * @returns {Promise<string>} - A promise that resolves to the file path of the generated Excel file.
 *
 * @example
 * // Example usage:
 * const data = [
 *   { name: 'John Doe', age: 30, email: 'john@example.com' },
 *   { name: 'Jane Doe', age: 25, email: 'jane@example.com' }
 * ];
 *
 * jsonToExcel(data, 'users').then(filePath => {
 *   console.log('Excel file created at:', filePath);
 * }).catch(error => {
 *   console.error('Error creating Excel file:', error);
 * });
 */
export const jsonToExcel = async (
  jsonData: Data[],
  fileName: string,
  outputDir: string = exportPath
): Promise<string> => {
  const ExcelJS = await loadExcelJS();
  const idGenerator = new ID(1);
  const safeFileName = sanitizeFileName(fileName).toUpperCase();
  const _fileName = `${safeFileName}_${idGenerator.getSnowflakeID()}.xlsx`;

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(sanitizeSheetName(fileName));

  const headers = Array.from(
    new Set(jsonData.flatMap((row) => Object.keys(row)))
  );

  worksheet.columns = headers.map((header) => ({
    header,
    key: header,
    width: 20,
  }));

  if (jsonData.length > 0) {
    worksheet.addRows(
      jsonData.map((row) =>
        headers.reduce<Record<string, CellValue>>((record, header) => {
          record[header] = formatExcelValue(row[header]);
          return record;
        }, {})
      )
    );
  }

  const targetDir = resolveExportPath(outputDir);
  await fsx.ensureDir(targetDir);

  const filePath = path.join(targetDir, _fileName);
  await workbook.xlsx.writeFile(filePath);

  return filePath;
};

/**
 * ## Converts an Excel file to JSON.
 *
 * @description This function reads the specified Excel file, converts the first sheet
 * into JSON format, and returns the resulting data as an array of objects.
 *
 * @param {string} filePath - The path to the Excel file to be converted.
 * @returns {Promise<Data[]>} The JSON representation of the Excel data.
 * @throws Will throw an error if the Excel file has no sheets.
 *
 * @example
 * const jsonData = await excelToJson('/path/to/excel-file.xlsx');
 * console.log(jsonData);
 */
export const excelToJson = async (filePath: string): Promise<Data[]> => {
  const ExcelJS = await loadExcelJS();
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(filePath);

  const worksheet = workbook.worksheets[0];

  if (!worksheet) {
    throw new Error("No sheets found in the Excel file.");
  }

  const headerValues = worksheet.getRow(1).values;
  const headerCells = Array.isArray(headerValues) ? headerValues.slice(1) : [];
  const headers = headerCells.map((value) =>
    value === null || value === undefined ? "" : String(value)
  );

  if (headers.every((header) => header === "")) {
    return [];
  }

  const jsonData: Data[] = [];

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }

    const values = Array.isArray(row.values) ? row.values : [];
    const record: Data = {};
    let hasValue = false;

    headers.forEach((header, index) => {
      if (!header) {
        return;
      }

      const value = values[index + 1] ?? null;

      if (value !== null) {
        hasValue = true;
      }

      record[header] = value;
    });

    if (hasValue) {
      jsonData.push(record);
    }
  });

  return jsonData;
};
