import { describe, expect, it } from "vitest";
import {
  adjustDateByDays,
  cChangeDateMonthAndDay,
  cGetMonthBetweenDates,
  cGetYearMonthDetailsBetweenDates,
  cHaveSameYear,
  isValidDate,
  isValidDateTime,
} from "../index";

describe("cHaveSameYear", () => {
  it("returns true for dates in the same year", () => {
    expect(cHaveSameYear("2023-01-01", "2023-12-31")).toBe(true);
  });

  it("returns false for dates in different years", () => {
    expect(cHaveSameYear("2023-12-31", "2024-01-01")).toBe(false);
  });

  it("returns false for invalid dates", () => {
    expect(cHaveSameYear("not-a-date", "2023-12-31")).toBe(false);
  });
});

describe("cGetYearMonthDetailsBetweenDates", () => {
  it("returns every month in the range", () => {
    expect(
      cGetYearMonthDetailsBetweenDates("2022-01-01", "2022-03-01")
    ).toEqual([
      { year: 2022, monthNumber: 1, monthName: "January" },
      { year: 2022, monthNumber: 2, monthName: "February" },
      { year: 2022, monthNumber: 3, monthName: "March" },
    ]);
  });

  it("does not skip February when starting on the 31st", () => {
    expect(
      cGetYearMonthDetailsBetweenDates("2022-01-31", "2022-03-31").map(
        (detail) => detail.monthName
      )
    ).toEqual(["January", "February", "March"]);
  });

  it("spans year boundaries", () => {
    expect(
      cGetYearMonthDetailsBetweenDates("2022-12-15", "2023-02-01")
    ).toEqual([
      { year: 2022, monthNumber: 12, monthName: "December" },
      { year: 2023, monthNumber: 1, monthName: "January" },
      { year: 2023, monthNumber: 2, monthName: "February" },
    ]);
  });

  it("throws for an inverted range", () => {
    expect(() =>
      cGetYearMonthDetailsBetweenDates("2022-03-01", "2022-01-01")
    ).toThrow("Start date must be before end date");
  });

  it("throws for invalid dates", () => {
    expect(() =>
      cGetYearMonthDetailsBetweenDates("not-a-date", "2022-01-01")
    ).toThrow("Invalid date");
  });
});

describe("cGetMonthBetweenDates", () => {
  it("returns month numbers without skipping months", () => {
    expect(cGetMonthBetweenDates("2022-01-31", "2022-03-01")).toEqual([
      "1",
      "2",
      "3",
    ]);
  });

  it("returns month names when requested", () => {
    expect(cGetMonthBetweenDates("2022-01-31", "2022-03-01", true)).toEqual([
      "January",
      "February",
      "March",
    ]);
  });
});

describe("cChangeDateMonthAndDay", () => {
  it("changes the month and keeps the day", () => {
    expect(cChangeDateMonthAndDay("2023-03-15", 2)).toBe("2023-02-15");
  });

  it("changes both the month and day", () => {
    expect(cChangeDateMonthAndDay("2023-03-15", 2, 28)).toBe("2023-02-28");
  });

  it("clamps the day to the last day of a shorter month", () => {
    expect(cChangeDateMonthAndDay("2023-03-31", 2)).toBe("2023-02-28");
    expect(cChangeDateMonthAndDay("2024-01-31", 2)).toBe("2024-02-29");
  });

  it("returns the original value for an invalid day", () => {
    expect(cChangeDateMonthAndDay("2023-03-15", 2, 30)).toBe("2023-03-15");
  });

  it("returns the original value for an invalid month", () => {
    expect(cChangeDateMonthAndDay("2023-03-15", 13)).toBe("2023-03-15");
    expect(cChangeDateMonthAndDay("2023-03-15", 0)).toBe("2023-03-15");
  });

  it("returns the sentinel for an invalid input date", () => {
    expect(cChangeDateMonthAndDay("not-a-date", 2)).toBe("__invalid_date__");
  });
});

describe("isValidDate", () => {
  it("accepts valid strict dates", () => {
    expect(isValidDate("2023-01-01")).toBe(true);
    expect(isValidDate("2024-02-29")).toBe(true);
  });

  it("rejects malformed and impossible dates", () => {
    expect(isValidDate("2023-1-1")).toBe(false);
    expect(isValidDate("2023-02-30")).toBe(false);
    expect(isValidDate("2023-13-01")).toBe(false);
    expect(isValidDate(" 2023-01-01 ")).toBe(false);
    expect(isValidDate("2023-01-01 10:00:00")).toBe(false);
  });

  it("accepts valid Date instances", () => {
    expect(isValidDate(new Date("2023-01-01"))).toBe(true);
    expect(isValidDate(new Date("invalid"))).toBe(false);
  });
});

describe("isValidDateTime", () => {
  it("accepts valid strict date-times", () => {
    expect(isValidDateTime("2023-01-01 00:00:00")).toBe(true);
    expect(isValidDateTime("2023-12-31 23:59:59")).toBe(true);
    expect(isValidDateTime("2023-01-01 24:00:00")).toBe(true);
  });

  it("rejects malformed dates, invalid times, and date-only values", () => {
    expect(isValidDateTime("2023-01-01")).toBe(false);
    expect(isValidDateTime("2023-01-01T10:00:00")).toBe(false);
    expect(isValidDateTime("2023-02-30 10:00:00")).toBe(false);
    expect(isValidDateTime("2023-01-01 24:00:01")).toBe(false);
    expect(isValidDateTime("2023-01-01 25:00:00")).toBe(false);
    expect(isValidDateTime("2023-01-01 10:60:00")).toBe(false);
  });
});

describe("adjustDateByDays", () => {
  it("does not mutate the original date", () => {
    const original = new Date("2023-01-01T12:00:00.000Z");
    const result = adjustDateByDays(original, 5);

    expect(result).not.toBe(original);
    expect(original.toISOString()).toBe("2023-01-01T12:00:00.000Z");
    expect(result.toISOString()).toBe("2023-01-06T12:00:00.000Z");
  });

  it("can subtract days", () => {
    const original = new Date("2023-01-10T12:00:00.000Z");
    const result = adjustDateByDays(original, 5, true);

    expect(result.toISOString()).toBe("2023-01-05T12:00:00.000Z");
    expect(original.toISOString()).toBe("2023-01-10T12:00:00.000Z");
  });
});
