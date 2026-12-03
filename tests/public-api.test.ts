import { describe, expect, it } from "vitest";
import {
  ID,
  cConvertDoubleToInt,
  cGetQueryParams,
  cGetUniqueObjects,
  cSha256,
  cToBooleanSafe,
  cToJson,
  cIsValidUrl,
} from "../index";
import "../index";

describe("public API exports", () => {
  it("exports the main classes and functions", () => {
    expect(typeof ID).toBe("function");
    expect(typeof cSha256).toBe("function");
    expect(typeof cToBooleanSafe).toBe("function");
  });
});

describe("ID", () => {
  it("generates numeric snowflake IDs", () => {
    const generator = new ID(1);
    const first = generator.getSnowflakeID();
    const second = generator.getSnowflakeID();

    expect(first).toMatch(/^\d+$/);
    expect(second).toMatch(/^\d+$/);
    expect(first).not.toBe(second);
  });

  it("rejects machine IDs outside the valid range", () => {
    expect(() => new ID(-1)).toThrow();
    expect(() => new ID(32)).toThrow();
  });

  it("generates unique IDs with the requested random length", () => {
    const generator = new ID(1);
    const value = generator.getUniqueID(8);

    expect(value.length).toBeGreaterThanOrEqual(8);
    expect(value).toMatch(/^[a-z0-9]+$/i);
  });

  it("generates serial numbers from the requested format", () => {
    const generator = new ID(1);
    const value = generator.generateSerialNumber({ format: "XXXX-XXXX" });

    expect(value).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });
});

describe("string and prototype helpers", () => {
  it("validates hexadecimal color codes", () => {
    expect("#fff".cIsValidColorCode()).toBe(true);
    expect("#123456".cIsValidColorCode()).toBe(true);
    expect("#12345".cIsValidColorCode()).toBe(false);
    expect("red".cIsValidColorCode()).toBe(false);
  });

  it("round-trips Base64 strings", () => {
    const encoded = "hello world".cEncodeToBase64();
    expect(encoded).toBe("aGVsbG8gd29ybGQ=");
    expect(encoded.cDecodeFromBase64()).toBe("hello world");
  });

  it("removes matching text from an array", () => {
    expect(["hello", "world", "hello"].removeText("hello")).toEqual(["world"]);
  });

  it("parses query parameters into a Map", () => {
    const params = cGetQueryParams("https://example.com/path?name=John&age=30");

    expect(params.get("name")).toBe("John");
    expect(params.get("age")).toBe("30");
  });

  it("validates URLs", () => {
    expect(cIsValidUrl("https://www.example.com")).toBe(true);
    expect(cIsValidUrl("not a url")).toBe(false);
  });
});

describe("JSON helpers", () => {
  it("parses JSON strings and returns objects unchanged", () => {
    expect(cToJson('{"a":1}')).toEqual({ a: 1 });
    expect(cToJson({ b: 2 })).toEqual({ b: 2 });
  });

  it("removes duplicate objects", () => {
    expect(
      cGetUniqueObjects([
        { id: 1, name: "Alice" },
        { id: 2, name: "Bob" },
        { id: 1, name: "Alice" },
      ])
    ).toEqual([
      { id: 1, name: "Alice" },
      { id: 2, name: "Bob" },
    ]);
  });
});

describe("primitive helpers", () => {
  it("converts values to booleans safely", () => {
    expect(cToBooleanSafe(true)).toBe(true);
    expect(cToBooleanSafe(" TRUE ")).toBe(true);
    expect(cToBooleanSafe(1)).toBe(true);
    expect(cToBooleanSafe("false")).toBe(false);
    expect(cToBooleanSafe(0)).toBe(false);
    expect(cToBooleanSafe(null)).toBe(false);
    expect(cToBooleanSafe(undefined)).toBe(false);
  });

  it("rounds numbers to two decimal places as integers", () => {
    expect(cConvertDoubleToInt(123.456)).toBe(12346);
    expect(cConvertDoubleToInt(1)).toBe(100);
    expect(cConvertDoubleToInt(Number.NaN)).toBe(0);
  });

  it("computes SHA-256 hashes", () => {
    expect(cSha256("abc")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
    );
  });
});
