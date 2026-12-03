import { describe, expect, it } from "vitest";
import {
  compareJSONObjects,
  containAppChars,
  errorResponse,
  getApiKey,
  getImg,
  hasData,
  hasDuplicates,
  toJson,
} from "../index";

type JsonBody = Record<string, unknown>;

const createResponse = () => {
  let body: JsonBody | undefined;

  const res = {
    json: (value: JsonBody) => {
      body = value;
      return value;
    },
  };

  return {
    res: res as any,
    getBody: () => body,
  };
};

const createRequest = (authorization?: string) =>
  ({
    get: () => authorization,
  }) as any;

describe("toJson", () => {
  it("includes falsy data values", () => {
    for (const value of [0, false, "", null]) {
      const { res, getBody } = createResponse();
      toJson(res, { data: value });

      expect(getBody()).toHaveProperty("data", value);
    }
  });

  it("omits data when it is undefined", () => {
    const { res, getBody } = createResponse();
    toJson(res, {});

    expect(getBody()).not.toHaveProperty("data");
  });

  it("uses the provided success and message values", () => {
    const { res, getBody } = createResponse();
    toJson(res, { success: false, message: "failed" });

    expect(getBody()).toMatchObject({ success: false, message: "failed" });
  });
});

describe("errorResponse", () => {
  it("uses the message from Error instances", () => {
    const { res, getBody } = createResponse();
    errorResponse(res, new Error("boom"));

    expect(getBody()).toMatchObject({ success: false, message: "boom" });
  });

  it("handles strings, objects, null, and undefined", () => {
    const cases: Array<[unknown, string]> = [
      ["plain error", "plain error"],
      [{ code: 500 }, '{"code":500}'],
      [null, "Unknown error"],
      [undefined, "Unknown error"],
    ];

    for (const [error, expected] of cases) {
      const { res, getBody } = createResponse();
      errorResponse(res, error);

      expect(getBody()).toMatchObject({ success: false, message: expected });
    }
  });
});

describe("getApiKey", () => {
  it("extracts a Bearer token", () => {
    expect(getApiKey(createRequest("Bearer abc123"))).toBe("abc123");
    expect(getApiKey(createRequest("bearer   abc123"))).toBe("abc123");
  });

  it("returns non-Bearer authorization values unchanged", () => {
    expect(getApiKey(createRequest("Basic abc123"))).toBe("Basic abc123");
  });

  it("returns an empty string when the header is missing", () => {
    expect(getApiKey(createRequest())).toBe("");
  });
});

describe("hasData", () => {
  it("rejects null, undefined, empty, and sentinel strings", () => {
    expect(hasData(null)).toBe(false);
    expect(hasData(undefined)).toBe(false);
    expect(hasData("")).toBe(false);
    expect(hasData("   ")).toBe(false);
    expect(hasData("null")).toBe(false);
    expect(hasData("undefined")).toBe(false);
  });

  it("accepts meaningful strings and non-string values", () => {
    expect(hasData("value")).toBe(true);
    expect(hasData(0)).toBe(true);
    expect(hasData(false)).toBe(true);
    expect(hasData([])).toBe(true);
    expect(hasData({})).toBe(true);
  });
});

describe("getImg", () => {
  it("returns the provided value when present", () => {
    expect(getImg("https://example.com/image.png")).toBe(
      "https://example.com/image.png"
    );
  });

  it("returns the placeholder for empty values", () => {
    expect(getImg("")).toBe("https://via.placeholder.com/500");
    expect(getImg(undefined)).toBe("https://via.placeholder.com/500");
  });
});

describe("compareJSONObjects", () => {
  it("compares nested objects regardless of key order", () => {
    expect(
      compareJSONObjects(
        { a: 1, b: { c: 2, d: 3 } },
        { b: { d: 3, c: 2 }, a: 1 }
      )
    ).toBe(true);
  });

  it("handles null values and arrays", () => {
    expect(compareJSONObjects({ a: null }, { a: null })).toBe(true);
    expect(compareJSONObjects([1, 2, 3], [1, 2, 3])).toBe(true);
    expect(compareJSONObjects([1, 2, 3], [3, 2, 1])).toBe(false);
  });

  it("handles dates and NaN", () => {
    expect(
      compareJSONObjects(new Date("2023-01-01"), new Date("2023-01-01"))
    ).toBe(true);
    expect(compareJSONObjects(Number.NaN, Number.NaN)).toBe(true);
  });

  it("handles circular references", () => {
    const first: Record<string, unknown> = { value: 1 };
    const second: Record<string, unknown> = { value: 1 };
    first.self = first;
    second.self = second;

    expect(compareJSONObjects(first, second)).toBe(true);
  });

  it("returns false for different structures", () => {
    expect(compareJSONObjects({ a: 1 }, { a: 2 })).toBe(false);
    expect(compareJSONObjects({ a: 1 }, { b: 1 })).toBe(false);
  });
});

describe("hasDuplicates and containAppChars", () => {
  it("detects duplicate values", () => {
    expect(hasDuplicates([1, 2, 3])).toBe(false);
    expect(hasDuplicates([1, 2, 2])).toBe(true);
  });

  it("detects the ':' character", () => {
    expect(containAppChars("a:b")).toBe(true);
    expect(containAppChars("ab")).toBe(false);
  });
});
