import { describe, expect, it } from "vitest";
import { cGetUniqueObjects, cToJson } from "../index";

describe("cToJson", () => {
  it("parses JSON objects and arrays", () => {
    expect(cToJson('{"a":1}')).toEqual({ a: 1 });
    expect(cToJson("[1,2,3]")).toEqual([1, 2, 3]);
    expect(cToJson('{"nested":{"value":[1,2]}}')).toEqual({
      nested: { value: [1, 2] },
    });
  });

  it("returns object inputs unchanged", () => {
    const input = { a: 1 };
    const array = [1, 2, 3];

    expect(cToJson(input)).toBe(input);
    expect(cToJson(array)).toBe(array);
  });

  it("throws for malformed JSON", () => {
    expect(() => cToJson("not valid json")).toThrow(
      /Failed to parse input as JSON/
    );
  });

  it("rejects primitive JSON payloads with a clear error", () => {
    for (const input of ["123", "true", "null", '"hello"']) {
      expect(() => cToJson(input)).toThrow(
        "The input must be a JSON object or array."
      );
    }
  });

  it("rejects unsupported runtime inputs", () => {
    expect(() => cToJson(42 as any)).toThrow(
      "The input must be a valid JSON string, object, or array."
    );
  });
});

describe("cGetUniqueObjects", () => {
  it("removes duplicate objects regardless of property order", () => {
    const result = cGetUniqueObjects([
      { id: 1, name: "Alice" },
      { name: "Alice", id: 1 },
      { id: 2, name: "Bob" },
    ]);

    expect(result).toEqual([
      { id: 1, name: "Alice" },
      { id: 2, name: "Bob" },
    ]);
  });

  it("compares nested objects independent of key order", () => {
    const result = cGetUniqueObjects([
      { id: 1, nested: { a: 1, b: 2 } },
      { nested: { b: 2, a: 1 }, id: 1 },
    ]);

    expect(result).toHaveLength(1);
  });

  it("preserves the first occurrence order", () => {
    const first = { id: 2, name: "Bob" };
    const second = { id: 1, name: "Alice" };
    const duplicate = { name: "Bob", id: 2 };

    expect(cGetUniqueObjects([first, second, duplicate])).toEqual([
      first,
      second,
    ]);
  });

  it("handles dates, non-finite numbers, and bigints", () => {
    const date = new Date("2023-01-01T00:00:00.000Z");
    const sameDate = new Date("2023-01-01T00:00:00.000Z");
    const otherDate = new Date("2023-01-02T00:00:00.000Z");

    expect(
      cGetUniqueObjects([
        { value: date },
        { value: sameDate },
        { value: otherDate },
        { value: Number.NaN },
        { value: Number.NaN },
        { value: BigInt(10) },
        { value: BigInt(10) },
      ])
    ).toHaveLength(4);
  });

  it("returns a generically typed array", () => {
    const result: Array<{ id: number }> = cGetUniqueObjects([
      { id: 1 },
      { id: 1 },
      { id: 2 },
    ]);

    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });
});
