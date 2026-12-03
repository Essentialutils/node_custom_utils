const COLOR_CODE_PATTERN = /^#([0-9A-Fa-f]{3}){1,2}$/;

/**
 * ## Checks if the given string represents a valid hexadecimal color code.
 *
 * @param {string} value - The string to validate.
 * @returns {boolean} `true` if the string is a valid color code, `false` otherwise.
 *
 * @example
 * cIsValidColorCode("#123"); // true
 * cIsValidColorCode("#12345"); // false
 * cIsValidColorCode("red"); // false
 */
export const cIsValidColorCode = (value: string): boolean =>
  COLOR_CODE_PATTERN.test(value);

String.prototype.cIsValidColorCode = function (): boolean {
  return cIsValidColorCode(this.toString());
};
