import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Workbook } from "exceljs";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  csvToJson,
  excelToJson,
  jsonToCsv,
  jsonToExcel,
} from "../index";

let tempDir: string;

beforeEach(async () => {
  tempDir = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "node-custom-utils-")
  );
});

afterEach(async () => {
  await fs.promises.rm(tempDir, { recursive: true, force: true });
});

const writeCsv = async (content: string): Promise<string> => {
  const filePath = path.join(tempDir, "input.csv");
  await fs.promises.writeFile(filePath, content, "utf8");
  return filePath;
};

describe("csvToJson", () => {
  it("parses a basic CSV file", async () => {
    const filePath = await writeCsv("name,age\nJohn,30\nJane,25\n");

    await expect(csvToJson(filePath)).resolves.toEqual([
      { name: "John", age: "30" },
      { name: "Jane", age: "25" },
    ]);
  });

  it("handles quoted commas and quotes", async () => {
    const filePath = await writeCsv(
      'name,note\nJohn,"hello, ""world"""\n'
    );

    await expect(csvToJson(filePath)).resolves.toEqual([
      { name: "John", note: 'hello, "world"' },
    ]);
  });

  it("handles embedded newlines, CRLF, BOM, and empty lines", async () => {
    const filePath = await writeCsv(
      "\uFEFFname,note\r\nJohn,\"line1\nline2\"\r\n\r\nJane,ok\r\n"
    );

    await expect(csvToJson(filePath)).resolves.toEqual([
      { name: "John", note: "line1\nline2" },
      { name: "Jane", note: "ok" },
    ]);
  });
});

describe("jsonToCsv", () => {
  it("writes a CSV file and round-trips complex values", async () => {
    const filePath = await jsonToCsv(
      [
        { name: "John", note: 'hello, "world"\nnext' },
        { name: "Jane" },
      ],
      "users",
      tempDir
    );

    await expect(csvToJson(filePath)).resolves.toEqual([
      { name: "John", note: 'hello, "world"\nnext' },
      { name: "Jane", note: "" },
    ]);
  });

  it("uses the union of all object keys for headers", async () => {
    const filePath = await jsonToCsv(
      [{ a: 1 }, { b: 2 }, { a: 3, b: 4 }],
      "mixed",
      tempDir
    );

    await expect(csvToJson(filePath)).resolves.toEqual([
      { a: "1", b: "" },
      { a: "", b: "2" },
      { a: "3", b: "4" },
    ]);
  });

  it("sanitizes file names and stays inside the output directory", async () => {
    const filePath = await jsonToCsv([{ a: 1 }], "../evil/name", tempDir);

    expect(path.dirname(filePath)).toBe(tempDir);
    expect(path.basename(filePath)).toMatch(/^EVIL_NAME_\d+\.csv$/);
  });

  it("returns an empty string for empty input", async () => {
    await expect(jsonToCsv([], "empty", tempDir)).resolves.toBe("");
  });
});

describe("jsonToExcel / excelToJson", () => {
  it("round-trips JSON data through an Excel file", async () => {
    const filePath = await jsonToExcel(
      [
        { name: "John", age: 30, active: true },
        { name: "Jane", age: 25, extra: "x" },
      ],
      "users",
      tempDir
    );

    await expect(excelToJson(filePath)).resolves.toEqual([
      { name: "John", age: 30, active: true, extra: null },
      { name: "Jane", age: 25, active: null, extra: "x" },
    ]);
  });

  it("serializes object values as JSON strings", async () => {
    const filePath = await jsonToExcel(
      [{ name: "John", meta: { role: "admin" } }],
      "objects",
      tempDir
    );

    const [row] = await excelToJson(filePath);
    expect(row?.meta).toBe('{"role":"admin"}');
  });

  it("sanitizes sheet and file names", async () => {
    const filePath = await jsonToExcel(
      [{ a: 1 }],
      "A very long name: with/invalid*chars?[]",
      tempDir
    );

    const workbook = new Workbook();
    await workbook.xlsx.readFile(filePath);

    const sheetName = workbook.worksheets[0]?.name ?? "";
    expect(sheetName.length).toBeLessThanOrEqual(31);
    expect(sheetName).not.toMatch(/[\\/?*[\]:]/);
    expect(path.dirname(filePath)).toBe(tempDir);
    expect(path.basename(filePath)).toMatch(
      /^A_VERY_LONG_NAME_WITH_INVALID_CHARS_?\d*_\d+\.xlsx$/
    );
  });

  it("returns an empty array for an empty worksheet", async () => {
    const filePath = await jsonToExcel([], "empty", tempDir);

    await expect(excelToJson(filePath)).resolves.toEqual([]);
  });

  it("rejects when the Excel file does not exist", async () => {
    await expect(
      excelToJson(path.join(tempDir, "missing.xlsx"))
    ).rejects.toThrow();
  });
});
