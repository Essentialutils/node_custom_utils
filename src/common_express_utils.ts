import type { Request, Response } from "express";
import { isDeepStrictEqual } from "node:util";
import { ID } from "./id_utils";

const id = new ID(1);

export const commonDateFormat = "YYYY-MM-DD";
export const commonDateTimeFormat = "YYYY-MM-DD HH:mm:ss";

/**
 * Formats the current date similarly to Moment's `LLLL` token without adding a
 * runtime dependency.
 */
const formatInstanceTimestamp = (): string => {
  const now = new Date();
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(now);
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(now);

  return `${date} ${time}`;
};

/**
 * Represents a JSON response object with optional properties.
 */
interface JsonResponse {
  /**
   * The data contained in the JSON response.
   */
  data?: any;

  /**
   * Indicates whether the operation was successful.
   */
  success?: boolean;

  /**
   * A message associated with the response.
   */
  message?: string;

  /**
   * An instance identifier or reference.
   */
  instance?: string;
}

/**
 * Retrieves the API key from the request's "Authorization" header.
 *
 * @param {Request} req - The incoming request object containing headers.
 * @returns {string} Returns the API key extracted from the "Authorization" header, or an empty string if not found.
 */
export const getApiKey = (req: Request): string => {
  // Get the value of the "Authorization" header from the request.
  // If the header is not present, return an empty string.
  const authorization = req.get("Authorization") ?? "";
  const bearerMatch = /^Bearer\s+(.+)$/i.exec(authorization.trim());

  // Return the token when a Bearer header is used, otherwise return the raw value.
  return bearerMatch?.[1] ?? authorization;
};

/**
 * ## Constructs a JSON response to be sent to the client.
 *
 * @param {Response} res - The response object to send the JSON response to.
 * @param {object} options - An object containing response data and optional metadata.
 * @param {*} options.data - The data to be included in the response.
 * @param {string} options.message - A message describing the response, defaults to a success message.
 * @param {boolean} options.success - Indicates the success status of the operation, defaults to true.
 * @param {string} options.instance - An instance identifier for tracking purposes, includes project name, IDs, and timestamp.
 */
export const toJson = (
  res: Response,
  {
    data,
    message = "The operation has been completed successfully.",
    success = true,
    instance = `${
      process.env.PRJ_NAME || "PRJ_NAME"
    } ➜ ${id.getSnowflakeID()}:${id.getUniqueID()} ➜ ${formatInstanceTimestamp()}`,
  }: JsonResponse
) => {
  // Create a base JSON response object with provided or default values.
  const jsonResponse: JsonResponse = {
    success,
    message,
    instance,
  };

  // Include explicitly provided data, including falsy values such as 0, false,
  // an empty string, or null.
  if (data !== undefined) {
    jsonResponse.data = data;
  }

  // Send the JSON response using the provided response object.
  return res.json(jsonResponse);
};

/**
 * ## Constructs an error response to be sent to the client.
 *
 * @param {Response} res - The response object to send the error response to.
 * @param {any} error - The error object or message to be included in the response.
 */
const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === "string") {
    return error;
  }

  if (error === null || error === undefined) {
    return "Unknown error";
  }

  try {
    const serialized = JSON.stringify(error);
    return serialized ?? String(error);
  } catch {
    return String(error);
  }
};

export const errorResponse = (res: Response, error: unknown) => {
  try {
    // Convert the error information into a JSON response with a 'success' status of false.
    return toJson(res, {
      success: false,
      message: getErrorMessage(error),
    });
  } catch {
    // If an error occurs during the conversion process, send a generic error response.
    return toJson(res, {
      success: false,
      message: "Server crashed ",
    });
  }
};

/**
 * ## Checks whether a given value has data or not.
 * @param v - The value to be checked.
 * @returns `true` if the value has data, otherwise `false`.
 */
export const hasData = (v: unknown): boolean => {
  // Check if the value is undefined or null
  if (v === undefined || v === null) {
    return false;
  }

  // If the value is a string
  if (typeof v === "string") {
    // Trim the string to remove leading and trailing spaces
    const trimmedValue = v.trim();

    // Check if the trimmed value is not empty and not equal to "null" or "undefined"
    return (
      trimmedValue !== "" &&
      trimmedValue !== "null" &&
      trimmedValue !== "undefined"
    );
  }

  // For non-string values, consider them as having data
  return true;
};

/**
 * ## Checks if an array contains any duplicate elements.
 *
 * @param {any[]} arr - The input array to be checked for duplicates.
 * @returns {boolean} Returns true if duplicates are found, false otherwise.
 */
export const hasDuplicates = (arr: any[]): boolean => {
  // Compare the length of the array with the size of a Set created from the array.
  // If the sizes are different, there are duplicates.
  return arr.length !== new Set(arr).size;
};

/**
 * ## Checks if a given string contains the character ':'.
 *
 * @param {string} value - The input string to be checked for the presence of ':'.
 * @returns {boolean} Returns true if the input string contains ':', false otherwise.
 */
export const containAppChars = (value: string): boolean => {
  // Define a regular expression to match the ':' character.
  const regex = /:/;

  // Test if the input string matches the regular expression.
  return regex.test(value);
};

export const getImg = (v?: unknown): string => {
  if (hasData(v)) return String(v);
  return "https://via.placeholder.com/500";
};

/**
 * ## Compare two JSON objects for deep equality.
 *
 * @param obj1 - The first JSON object.
 * @param obj2 - The second JSON object.
 * @returns True if the objects are deeply equal, false otherwise.
 */
export const compareJSONObjects = (obj1: unknown, obj2: unknown): boolean =>
  isDeepStrictEqual(obj1, obj2);

export const convertNumberToStringOrEmpty = (result: number): string => {
  return result === 0 ? "" : result.toString();
};
