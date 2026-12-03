/**
 * ## Converts a valid JSON string, object, or array into its corresponding object or array structure.
 * This function is designed to facilitate easy conversion and validation of JSON data by returning
 * the input directly if it's already an object (non-null) or array, or by attempting to parse it if
 * it's a string. If the input cannot be converted, the function throws an error.
 *
 * @param {string | object | Array<any>} input - The input to convert to a JSON object or array. Can be a JSON string, an object, or an array.
 * @returns {object | Array<any>} The parsed object or array if the input is a valid JSON string, or the input itself if it's already an object or array.
 * @throws {Error} Throws an error if the input is not a valid JSON string, object, or array, or if parsing fails. The error message includes a more descriptive message and, optionally, the original error message.
 * @example
 * // returns { a: 1 }
 * cToJson('{"a": 1}');
 *
 * @example
 * // returns [1, 2, 3]
 * cToJson("[1, 2, 3]");
 *
 * @example
 * // throws Error: "The input must be a valid JSON string, object, or array."
 * cToJson(42);
 *
 * @example
 * // returns { b: 2 }
 * cToJson({ b: 2 });
 */
export const cToJson = (
  input: string | object | Array<any>
): object | Array<any> => {
  // Directly return if input is an object (which includes arrays) but not null
  if (typeof input === "object" && input !== null) {
    return input;
  }

  // Attempt to parse if the input is a string
  if (typeof input === "string") {
    let parsed: unknown;

    try {
      parsed = JSON.parse(input);
    } catch (error: unknown) {
      const message = error instanceof Error ? ` ${error.message}` : "";
      throw new Error(`Failed to parse input as JSON.${message}`);
    }

    if (typeof parsed === "object" && parsed !== null) {
      return parsed;
    }

    throw new Error("The input must be a JSON object or array.");
  }

  // If neither an object/array nor a parseable string, throw an error
  throw new Error("The input must be a valid JSON string, object, or array.");
};

/**
 * Produces a deterministic string representation of a value. Object keys are
 * sorted recursively so that logically equal objects always produce the same
 * key, regardless of property order.
 */
const stableStringify = (value: unknown): string => {
  if (value instanceof Date) {
    return `date:${value.toISOString()}`;
  }

  if (typeof value === "number" && !Number.isFinite(value)) {
    return `number:${String(value)}`;
  }

  if (typeof value === "bigint") {
    return `bigint:${value.toString()}`;
  }

  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? String(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }

  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();

  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`)
    .join(",")}}`;
};

/**
 * ## Filters the input list to keep only the unique objects.
 *
 * Objects are compared by value, independent of property order. Dates,
 * non-finite numbers, and bigint values are also handled deterministically.
 *
 * @param inputList - An array of objects to filter for unique objects.
 * @returns An array containing only the unique objects from the input list.
 *
 * @example
 * // Example Usage
 * const inputList = [
 *   { id: 1, name: 'Alice' },
 *   { id: 2, name: 'Bob' },
 *   { id: 1, name: 'Alice' }, // Duplicate object
 * ];
 *
 * const uniqueObjects = cGetUniqueObjects(inputList);
 * console.log(uniqueObjects);
 * // Output: [{ id: 1, name: 'Alice' }, { id: 2, name: 'Bob' }]
 **/
export const cGetUniqueObjects = <T>(inputList: T[]): T[] => {
  const seen = new Set<string>();

  return inputList.filter((item) => {
    const key = stableStringify(item);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};
