import { describe, expect, it } from "vitest";
import { ID } from "../index";

describe("ID machine ID validation", () => {
  it("accepts every integer in the valid range", () => {
    expect(() => new ID(0)).not.toThrow();
    expect(() => new ID(1)).not.toThrow();
    expect(() => new ID(31)).not.toThrow();
  });

  it("rejects non-integer and out-of-range values", () => {
    for (const machineId of [-1, 1.5, 32, Number.NaN, Infinity, -Infinity]) {
      expect(() => new ID(machineId)).toThrow(
        "Machine ID should be an integer between 0 and 31"
      );
    }
  });
});

describe("getSnowflakeID", () => {
  it("returns unique numeric strings", () => {
    const generator = new ID(1);
    const ids = Array.from({ length: 500 }, () =>
      generator.getSnowflakeID()
    );

    expect(new Set(ids).size).toBe(ids.length);

    for (const id of ids) {
      expect(id).toMatch(/^\d+$/);
      expect(() => BigInt(id)).not.toThrow();
      expect(BigInt(id) > BigInt(0)).toBe(true);
    }
  });

  it("keeps IDs unique across multiple instances", () => {
    const first = new ID(1);
    const second = new ID(2);

    expect(first.getSnowflakeID()).not.toBe(second.getSnowflakeID());
  });
});

describe("getUniqueID", () => {
  it("generates alphanumeric IDs with the requested random length", () => {
    const generator = new ID(1);

    expect(generator.getUniqueID(8, false)).toMatch(/^[A-Za-z0-9]{8}$/);
    expect(generator.getUniqueID(8).length).toBeGreaterThanOrEqual(8);
  });

  it("generates unique values", () => {
    const generator = new ID(1);
    const ids = Array.from({ length: 500 }, () => generator.getUniqueID(12));

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("handles zero, negative, and fractional lengths safely", () => {
    const generator = new ID(1);

    expect(generator.getUniqueID(0, false)).toBe("");
    expect(generator.getUniqueID(-5, false)).toBe("");
    expect(generator.getUniqueID(2.9, false)).toMatch(/^[A-Za-z0-9]{2}$/);
  });
});

describe("generateSerialNumber", () => {
  it("uses uppercase characters and digits by default", () => {
    const generator = new ID(1);
    const value = generator.generateSerialNumber({ format: "XXXX-XXXX" });

    expect(value).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });

  it("supports lowercase characters", () => {
    const generator = new ID(1);
    const value = generator.generateSerialNumber({
      format: "XXXX",
      include_small_case: true,
    });

    expect(value).toMatch(/^[A-Za-z0-9]{4}$/);
  });

  it("supports custom prefixes and separators", () => {
    const generator = new ID(1);
    const value = generator.generateSerialNumber({
      format: "XXXX-XXXX",
      separator: "_",
      prefix: "SN-",
    });

    expect(value).toMatch(/^SN-[A-Z0-9]{4}_[A-Z0-9]{4}$/);
  });
});
