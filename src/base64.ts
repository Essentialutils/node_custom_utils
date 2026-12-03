const BASE64_PATTERN =
  /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

/**
 * Checks whether a string is valid standard Base64.
 *
 * @param {string} value - The string to validate.
 * @returns {boolean} `true` when the value is valid Base64, otherwise `false`.
 */
export const cIsValidBase64 = (value: string): boolean =>
  value.length % 4 === 0 && BASE64_PATTERN.test(value);

/**
 * ## Encodes a string into Base64 format.
 *
 * This function encodes a regular string into Base64 using Node.js's Buffer.
 *
 * @param {string} value - The string to encode.
 * @returns {string} The Base64 encoded string.
 */
export const cEncodeToBase64 = (value: string): string =>
  Buffer.from(value).toString("base64");

/**
 * ## Decodes a Base64 encoded string.
 *
 * @param {string} value - The Base64 string to decode.
 * @returns {string} The decoded string.
 * @throws {Error} If the input is not valid Base64.
 */
export const cDecodeFromBase64 = (value: string): string => {
  if (!cIsValidBase64(value)) {
    throw new Error("Invalid Base64 string.");
  }

  return Buffer.from(value, "base64").toString();
};

String.prototype.cEncodeToBase64 = function (): string {
  return cEncodeToBase64(this.toString());
};

String.prototype.cDecodeFromBase64 = function (): string {
  return cDecodeFromBase64(this.toString());
};
