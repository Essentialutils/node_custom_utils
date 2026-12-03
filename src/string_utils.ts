/**
 * ## Parses the query parameters from a given URL string and returns them as a Map.
 *
 * When a key appears more than once, the last value wins. Use
 * `cGetAllQueryParams` when duplicate values must be preserved.
 *
 * @param {string} urlString - The URL string from which to extract query parameters.
 * @returns {Map<string, string>} A Map containing the query parameters as key-value pairs.
 * @throws {TypeError} Will throw an error if the input is not a valid URL string.
 *
 * @example
 * const urlString = 'https://example.com/path?name=John&age=30';
 * const queryParams = cGetQueryParams(urlString);
 * console.log(queryParams.get('name')); // Output: 'John'
 * console.log(queryParams.get('age'));  // Output: '30'
 */
export const cGetQueryParams = (urlString: string): Map<string, string> => {
  const url = new URL(urlString);
  const params = new Map<string, string>();

  url.searchParams.forEach((value, key) => {
    params.set(key, value);
  });

  return params;
};

/**
 * ## Parses all query parameters from a given URL string, preserving duplicates.
 *
 * @param {string} urlString - The URL string from which to extract query parameters.
 * @returns {Map<string, string[]>} A Map where each key maps to every value in the URL.
 * @throws {TypeError} Will throw an error if the input is not a valid URL string.
 *
 * @example
 * const params = cGetAllQueryParams('https://example.com?tag=a&tag=b');
 * console.log(params.get('tag')); // Output: ['a', 'b']
 */
export const cGetAllQueryParams = (
  urlString: string
): Map<string, string[]> => {
  const url = new URL(urlString);
  const params = new Map<string, string[]>();

  for (const [key, value] of url.searchParams) {
    const existing = params.get(key);

    if (existing) {
      existing.push(value);
    } else {
      params.set(key, [value]);
    }
  }

  return params;
};

/**
 * ## Validates an HTTP or HTTPS URL string.
 *
 * @param {string} url - The URL string to be validated.
 * @returns {boolean} - True if the input URL is valid, false otherwise.
 *
 * @example
 * const isValid = cIsValidUrl('https://www.example.com');
 * console.log(isValid); // Output: true
 */
export const cIsValidUrl = (url: string): boolean => {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:";
  } catch {
    return false;
  }
};

/**
 * ## Updates or adds a query parameter to a URL string.
 *
 * @param url - The URL to update.
 * @param key - The query parameter key.
 * @param value - The new value for the query parameter.
 * @returns The updated URL string, or the original string when the URL is invalid.
 */
export const cUpdateQueryParam = (
  url: string,
  key: string,
  value: string
): string => {
  if (!cIsValidUrl(url)) {
    return url;
  }

  const urlObject = new URL(url);
  urlObject.searchParams.set(key, value);
  return urlObject.toString();
};

/**
 * Removes the specified text from an array.
 *
 * @param {T[]} array - The array to filter.
 * @param {T} textToRemove - The value to be removed from the array.
 * @returns {T[]} A new array with the value removed.
 * @example
 * const array = ['hello', 'world', 'hello'];
 * const result = removeText(array, 'hello');
 * console.log(result); // Output: ['world']
 */
export const removeText = <T>(array: T[], textToRemove: T): T[] =>
  array.filter((item) => item !== textToRemove);

/**
 * ## Extends the String prototype to add a method for updating or adding query parameters.
 * @param key - The query parameter key.
 * @param value - The new value for the query parameter.
 * @returns The updated URL string with the modified query parameter.
 */
String.prototype.cUpdateQueryParam = function (
  key: string,
  value: string
): string {
  return cUpdateQueryParam(this.toString(), key, value);
};

/**
 * Removes the specified text from the array.
 *
 * @method removeText
 * @memberof Array.prototype
 * @param {T} textToRemove - The value to be removed from the array.
 * @returns {T[]} A new array with the value removed.
 * @example
 * const array = ['hello', 'world', 'hello'];
 * const result = array.removeText('hello');
 * console.log(result); // Output: ['world']
 */
Array.prototype.removeText = function (
  this: any[],
  textToRemove: any
): any[] {
  return removeText(this, textToRemove);
};
