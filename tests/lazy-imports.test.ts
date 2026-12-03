import { describe, expect, it, vi } from "vitest";

vi.mock("exceljs", () => {
  throw new Error("exceljs was loaded eagerly");
});

vi.mock("@aws-sdk/client-s3", () => {
  throw new Error("@aws-sdk/client-s3 was loaded eagerly");
});

vi.mock("csv-parse/sync", () => {
  throw new Error("csv-parse was loaded eagerly");
});

vi.mock("csv-stringify/sync", () => {
  throw new Error("csv-stringify was loaded eagerly");
});

vi.mock("moment", () => {
  throw new Error("moment was loaded");
});

describe("lazy dependency loading", () => {
  it("imports the package without loading optional dependencies", async () => {
    const pkg = await import("../index");

    expect(typeof pkg.cToJson).toBe("function");
    expect(typeof pkg.excelToJson).toBe("function");
    expect(typeof pkg.FileUploadToSpacesBucket).toBe("function");
    expect(typeof pkg.jsonToCsv).toBe("function");
    expect(typeof pkg.isValidDate).toBe("function");
  });
});
