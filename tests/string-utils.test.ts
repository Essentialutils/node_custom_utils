import { describe, expect, it } from "vitest";
import {
  cDecodeFromBase64,
  cEncodeToBase64,
  cGetAllQueryParams,
  cGetQueryParams,
  cIsValidBase64,
  cIsValidColorCode,
  cIsValidUrl,
  cUpdateQueryParam,
  removeText,
} from "../index";

describe("cIsValidUrl", () => {
  it("accepts valid HTTP and HTTPS URLs", () => {
    expect(cIsValidUrl("https://example.com")).toBe(true);
    expect(cIsValidUrl("https://sub.example.com:8080/path")).toBe(true);
    expect(cIsValidUrl("http://localhost:3000")).toBe(true);
    expect(cIsValidUrl("https://example.com?x=1")).toBe(true);
  });

  it("rejects invalid URLs and non-HTTP protocols", () => {
    expect(cIsValidUrl("not a url")).toBe(false);
    expect(cIsValidUrl("http://999.999.999.999")).toBe(false);
    expect(cIsValidUrl("ftp://example.com")).toBe(false);
    expect(cIsValidUrl("mailto:test@example.com")).toBe(false);
  });
});

describe("query parameter helpers", () => {
  it("parses query parameters", () => {
    const params = cGetQueryParams("https://example.com/path?name=John&age=30");

    expect(params.get("name")).toBe("John");
    expect(params.get("age")).toBe("30");
  });

  it("keeps the last duplicate value in cGetQueryParams", () => {
    expect(cGetQueryParams("https://example.com?a=1&a=2").get("a")).toBe("2");
  });

  it("preserves duplicate values in cGetAllQueryParams", () => {
    const params = cGetAllQueryParams(
      "https://example.com?a=1&a=2&b=3"
    );

    expect(params.get("a")).toEqual(["1", "2"]);
    expect(params.get("b")).toEqual(["3"]);
  });

  it("adds and updates query parameters", () => {
    expect(
      cUpdateQueryParam("https://example.com/page?name=John", "age", "30")
    ).toBe("https://example.com/page?name=John&age=30");

    expect(
      cUpdateQueryParam("https://example.com/page?name=John", "name", "Jane")
    ).toBe("https://example.com/page?name=Jane");
  });

  it("supports URLs that only contain a query string", () => {
    expect(cUpdateQueryParam("https://example.com?x=1", "y", "2")).toBe(
      "https://example.com/?x=1&y=2"
    );
  });

  it("returns the original string for invalid URLs", () => {
    expect(cUpdateQueryParam("not a url", "x", "1")).toBe("not a url");
  });

  it("keeps the prototype method working", () => {
    expect("https://example.com?x=1".cUpdateQueryParam("y", "2")).toBe(
      "https://example.com/?x=1&y=2"
    );
  });
});

describe("Base64 helpers", () => {
  it("encodes and decodes ASCII and Unicode text", () => {
    const value = "héllo 🌍";

    expect(cEncodeToBase64(value).cDecodeFromBase64()).toBe(value);
    expect("hello world".cEncodeToBase64()).toBe("aGVsbG8gd29ybGQ=");
    expect("aGVsbG8gd29ybGQ=".cDecodeFromBase64()).toBe("hello world");
  });

  it("validates Base64 strings", () => {
    expect(cIsValidBase64("")).toBe(true);
    expect(cIsValidBase64("aGVsbG8=")).toBe(true);
    expect(cIsValidBase64("aGVsbG8")).toBe(false);
    expect(cIsValidBase64("not base64!")).toBe(false);
  });

  it("throws when decoding malformed Base64", () => {
    expect(() => cDecodeFromBase64("not base64!")).toThrow(
      "Invalid Base64 string."
    );
    expect(() => "not base64!".cDecodeFromBase64()).toThrow(
      "Invalid Base64 string."
    );
  });
});

describe("color code helpers", () => {
  it("validates color codes as functions and prototype methods", () => {
    expect(cIsValidColorCode("#fff")).toBe(true);
    expect(cIsValidColorCode("#123456")).toBe(true);
    expect(cIsValidColorCode("#12345")).toBe(false);
    expect("#fff".cIsValidColorCode()).toBe(true);
    expect("red".cIsValidColorCode()).toBe(false);
  });
});

describe("removeText", () => {
  it("works with strings and numbers", () => {
    expect(removeText(["a", "b", "a"], "a")).toEqual(["b"]);
    expect(removeText([1, 2, 1], 1)).toEqual([2]);
  });

  it("keeps the prototype method generic", () => {
    expect(["a", "b", "a"].removeText("a")).toEqual(["b"]);
    expect([1, 2, 1].removeText(1)).toEqual([2]);
  });
});
