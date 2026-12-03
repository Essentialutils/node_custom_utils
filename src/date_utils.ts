const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/**
 * Parses a date string and throws a descriptive error when it is invalid.
 */
const parseDate = (value: string): Date => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid date: ${value}`);
  }

  return date;
};

/**
 * Returns the first day of the month for a date, using UTC so that local
 * timezones cannot shift the month.
 */
const firstDayOfMonthUtc = (date: Date): Date =>
  new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));

/**
 * ## Checks if two dates fall within the same calendar year.
 *
 * This function takes two date strings as input and compares the calendar years
 * they fall in. It returns true if both dates are within the same year, and false otherwise.
 * The function is tolerant of date string formats, as long as they are recognizable
 * by the JavaScript Date object.
 *
 * @param {string} startDateStr - The start date in string format.
 * Must be a format recognized by the JavaScript Date constructor.
 * @param {string} endDateStr - The end date in string format.
 * Must be a format recognized by the JavaScript Date constructor.
 * @returns {boolean} - Returns true if both dates are within the same calendar year, otherwise false.
 *
 * ---
 *
 * ```typescript
 * cHaveSameYear('2023-01-01', '2023-12-31');
 * // Returns true
 *
 * cHaveSameYear('2023-12-31', '2024-01-01');
 * // Returns false
 * ```
 */
export const cHaveSameYear = (
  startDateStr: string,
  endDateStr: string
): boolean => {
  const startDate = new Date(startDateStr);
  const endDate = new Date(endDateStr);

  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    return false;
  }

  return startDate.getUTCFullYear() === endDate.getUTCFullYear();
};

/**
 * ## Generates an array of objects, each representing a distinct month (and year) within a specified date range.
 * Each object includes the year, month number, and month name.
 *
 * @param {string} startDateStr - The start date of the period in ISO format (YYYY-MM-DD).
 * @param {string} endDateStr - The end date of the period in ISO format (YYYY-MM-DD).
 * @returns {{ year: number; monthNumber: number; monthName: string }[]} An array of objects with year, monthNumber, and monthName.
 * @throws {Error} If either date is invalid or the start date is after the end date.
 *
 * @example
 * // Get year, month number, and month name from January 2022 to March 2022
 * const details = cGetYearMonthDetailsBetweenDates("2022-01-01", "2022-03-01");
 * console.log(details);
 * // Output:
 * // [
 * //   { year: 2022, monthNumber: 1, monthName: "January" },
 * //   { year: 2022, monthNumber: 2, monthName: "February" },
 * //   { year: 2022, monthNumber: 3, monthName: "March" }
 * // ]
 */
export const cGetYearMonthDetailsBetweenDates = (
  startDateStr: string,
  endDateStr: string
): { year: number; monthNumber: number; monthName: string }[] => {
  const startDate = firstDayOfMonthUtc(parseDate(startDateStr));
  const endDate = firstDayOfMonthUtc(parseDate(endDateStr));

  if (startDate > endDate) {
    throw new Error("Start date must be before end date");
  }

  const details: { year: number; monthNumber: number; monthName: string }[] =
    [];
  const currentDate = new Date(startDate);

  while (currentDate <= endDate) {
    const year = currentDate.getUTCFullYear();
    const monthNumber = currentDate.getUTCMonth() + 1; // Get month number (1-12)
    const monthName = MONTH_NAMES[monthNumber - 1] ?? "Unknown";

    details.push({ year, monthNumber, monthName });

    // Iterate on the first day of each month so short months cannot be skipped.
    currentDate.setUTCMonth(currentDate.getUTCMonth() + 1);
  }

  return details;
};

/**
 * ## Changes the month and optionally the day of a given date string.
 *
 * This function takes a date string, a new month, and an optional new day,
 * then returns a new date string with the updated month and day. The function
 * validates that the new date is valid. If the requested day does not exist
 * in the target month, the original date string is returned. If the day is
 * omitted and the original day does not exist in the target month, the last
 * day of the target month is used.
 *
 * @param {string} dateStr - The original date string in ISO format (YYYY-MM-DD).
 * @param {number} newMonth - The new month as a number (1-12).
 * @param {number} [newDay] - The optional new day as a number. If not provided,
 *                            the day of the month from the original date is retained
 *                            when possible, otherwise the last day of the month is used.
 * @returns {string} The new date in ISO format (YYYY-MM-DD) if the operation is successful,
 *                   the original date string when the requested month/day is invalid,
 *                   or `__invalid_date__` when the input date cannot be parsed.
 *
 * ```typescript
 * // Change the month of March 15, 2023, to February
 * cChangeDateMonthAndDay("2023-03-15", 2);
 * // Returns "2023-02-15"
 *
 * // Change the month and day of March 15, 2023, to February 28
 * cChangeDateMonthAndDay("2023-03-15", 2, 28);
 * // Returns "2023-02-28"
 *
 * // Attempt to set an invalid date (February 30th)
 * cChangeDateMonthAndDay("2023-03-15", 2, 30);
 * // Returns "2023-03-15"
 *
 * // Clamp March 31 to the last valid day of February
 * cChangeDateMonthAndDay("2023-03-31", 2);
 * // Returns "2023-02-28"
 * ```
 */
export const cChangeDateMonthAndDay = (
  dateStr: string,
  newMonth: number,
  newDay?: number
): string => {
  const date = new Date(dateStr);

  if (Number.isNaN(date.getTime())) {
    return "__invalid_date__";
  }

  if (!Number.isInteger(newMonth) || newMonth < 1 || newMonth > 12) {
    return dateStr;
  }

  const year = date.getUTCFullYear();
  const originalDay = date.getUTCDate();
  const daysInNewMonth = new Date(Date.UTC(year, newMonth, 0)).getUTCDate();

  if (
    newDay !== undefined &&
    (!Number.isInteger(newDay) || newDay < 1 || newDay > daysInNewMonth)
  ) {
    return dateStr;
  }

  const day = newDay ?? Math.min(originalDay, daysInNewMonth);
  const updatedDate = new Date(Date.UTC(year, newMonth - 1, day));

  return updatedDate.toISOString().split("T")[0] ?? "__invalid_date__";
};

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/;

/**
 * Returns true when the year/month/day combination exists in the calendar.
 */
const isValidCalendarDate = (
  year: number,
  month: number,
  day: number
): boolean => {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }

  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
};

/**
 * Checks if a given value is a valid date based on the `YYYY-MM-DD` format.
 *
 * Invalid calendar dates such as `2023-02-30` are rejected.
 *
 * @param {any} v - The value to be checked for validity as a date.
 * @returns {boolean} Returns true if the value is a valid date, false otherwise.
 */
export const isValidDate = (v: any): boolean => {
  if (v instanceof Date) {
    return !Number.isNaN(v.getTime());
  }

  if (typeof v !== "string") {
    return false;
  }

  const match = DATE_PATTERN.exec(v);

  if (!match) {
    return false;
  }

  return isValidCalendarDate(
    Number(match[1]),
    Number(match[2]),
    Number(match[3])
  );
};

/**
 * Checks if a given value is a valid date and time based on the
 * `YYYY-MM-DD HH:mm:ss` format.
 *
 * Invalid calendar dates and out-of-range times are rejected. `24:00:00` is
 * accepted to match the previous behavior.
 *
 * @param {any} v - The value to be checked for validity as a date and time.
 * @returns {boolean} Returns true if the value is a valid date and time, false otherwise.
 */
export const isValidDateTime = (v: any): boolean => {
  if (v instanceof Date) {
    return !Number.isNaN(v.getTime());
  }

  if (typeof v !== "string") {
    return false;
  }

  const match = DATE_TIME_PATTERN.exec(v);

  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hours = Number(match[4]);
  const minutes = Number(match[5]);
  const seconds = Number(match[6]);

  if (!isValidCalendarDate(year, month, day)) {
    return false;
  }

  if (hours === 24) {
    return minutes === 0 && seconds === 0;
  }

  return (
    hours >= 0 &&
    hours <= 23 &&
    minutes >= 0 &&
    minutes <= 59 &&
    seconds >= 0 &&
    seconds <= 59
  );
};

/**
 * Adjusts a given date by a specified number of days.
 *
 * The original date is not mutated; a new Date object is returned.
 *
 * @param date - The date to be adjusted.
 * @param dayCount - The number of days to add or subtract (default is 1).
 * @param subtract - If true, subtracts the specified days; otherwise, adds them (default is false).
 * @returns A new Date object representing the adjusted date.
 */
export const adjustDateByDays = (
  date: Date,
  dayCount = 1,
  subtract = false
): Date => {
  const adjustedDate = new Date(date);
  adjustedDate.setDate(
    adjustedDate.getDate() + (subtract ? -dayCount : dayCount)
  );
  return adjustedDate;
};
