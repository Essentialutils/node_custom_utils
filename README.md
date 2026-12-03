[![npm](https://img.shields.io/npm/v/node_custom_utils.svg)](https://www.npmjs.org/package/node_custom_utils)
[![downloads per month](http://img.shields.io/npm/dm/node_custom_utils.svg)](https://www.npmjs.org/package/node_custom_utils)

# node_custom_utils

A collection of Node.js utilities for IDs, dates, strings, URLs, JSON, CSV/Excel files, Express responses, and file uploads.

## Installation

```bash
npm install node_custom_utils
```

## Requirements

- **Node.js 20 or newer** at runtime. The S3 helpers use AWS SDK v3, which requires Node.js 20+.
- **Node.js 22.12 or newer** to run the development test suite.
- TypeScript declarations are included for both CommonJS and ESM.

## Quick start

```typescript
import { ID, cToBooleanSafe, cToJson } from "node_custom_utils";

const idGenerator = new ID(1);

const snowflakeId = idGenerator.getSnowflakeID();
const uniqueId = idGenerator.getUniqueID(12);
const serialNumber = idGenerator.generateSerialNumber({
  format: "XXXX-XXXX",
  prefix: "SN-",
});

cToJson('{"name":"Ada"}'); // { name: "Ada" }
cToBooleanSafe("true"); // true
```

CommonJS:

```javascript
const { ID, cToJson } = require("node_custom_utils");
```

## Importing and prototype extensions

The root entry point exports every helper and also installs a few backward-compatible prototype methods:

- `String.prototype.cEncodeToBase64()`
- `String.prototype.cDecodeFromBase64()`
- `String.prototype.cIsValidColorCode()`
- `String.prototype.cUpdateQueryParam(key, value)`
- `Array.prototype.removeText(value)`

Importing the package therefore has side effects. Standalone alternatives are exported for new code:

```typescript
import {
  cEncodeToBase64,
  cDecodeFromBase64,
  cIsValidColorCode,
  cUpdateQueryParam,
  removeText,
} from "node_custom_utils";

cEncodeToBase64("hello");
cDecodeFromBase64("aGVsbG8=");
cIsValidColorCode("#123abc");
cUpdateQueryParam("https://example.com", "page", "2");
removeText(["a", "b", "a"], "a");
```

## Breaking changes and behavior corrections

Review these before upgrading from `0.3.x`:

- **`excelToJson` is now async.** Use `await excelToJson(path)`.
- **`adjustDateByDays` no longer mutates its input.** It returns a new `Date`.
- **`cChangeDateMonthAndDay` clamps omitted days.** For example, March 31 changed to February returns February 28/29. An explicitly invalid day returns the original input string.
- **`cDecodeFromBase64` throws on malformed Base64.** It no longer returns decoded garbage.
- **`getApiKey` extracts Bearer tokens.** `Bearer abc123` returns `abc123`; other schemes return the raw header value.
- **`DeleteFileSpacesBucket` throws on failure.** It no longer silently returns `false`.
- **`cIsValidUrl` is stricter.** Only valid `http:` and `https:` URLs are accepted.
- **`compareJSONObjects` uses deep strict equality.** It now handles `null`, arrays, dates, `NaN`, key order, and circular references correctly.
- **`toJson` includes falsy data.** `0`, `false`, `""`, and `null` are included; only `undefined` is omitted.
- **`moment` has been removed.** Date validation is dependency-free and strict.
- **Month names are always English.** Range helpers no longer depend on the host locale.
- **`cGetYearMonthDetailsBetweenDates` throws for invalid dates.** It also throws when the start date is after the end date.
- **CSV and Excel exports sanitize names and use a configurable output directory.**
- **Spaces uploads no longer create temporary local files.**

## API reference

### IDs

#### `new ID(machineId)`

Creates an ID generator. `machineId` must be an integer from `0` to `31`.

Snowflake IDs are unique within a process. When multiple processes or worker threads generate IDs, each one must use a different machine ID.

```typescript
const id = new ID(1);
```

#### `getSnowflakeID(): string`

Returns a numeric Snowflake ID as a string.

```typescript
id.getSnowflakeID(); // "123456789012345678"
```

#### `getUniqueID(length = 4, timeStamp = true): string`

Returns a random alphanumeric ID. Random characters use `crypto.randomInt`.

```typescript
id.getUniqueID(); // timestamp + 4 random characters
id.getUniqueID(12, false); // 12 random characters only
```

#### `generateSerialNumber(options): string`

```typescript
id.generateSerialNumber({
  format: "XXXX-XXXX",
  include_small_case: false,
  separator: "-",
  prefix: "SN-",
});
```

- `format`: `X` characters are replaced with random uppercase letters/digits.
- `include_small_case`: includes lowercase letters.
- `separator`: replaces `-` in the format.
- `prefix`: prepended to the result.

### Dates and times

#### `cHaveSameYear(startDateStr, endDateStr): boolean`

Returns `false` for invalid dates or dates in different UTC years.

```typescript
cHaveSameYear("2023-01-01", "2023-12-31"); // true
cHaveSameYear("2023-12-31", "2024-01-01"); // false
```

#### `cGetYearMonthDetailsBetweenDates(startDateStr, endDateStr)`

Returns every month in the inclusive range. Iteration is UTC-based and cannot skip short months.

```typescript
cGetYearMonthDetailsBetweenDates("2022-01-31", "2022-03-31");
// [
//   { year: 2022, monthNumber: 1, monthName: "January" },
//   { year: 2022, monthNumber: 2, monthName: "February" },
//   { year: 2022, monthNumber: 3, monthName: "March" }
// ]
```

Throws for invalid dates or when the start date is after the end date.

#### `cChangeDateMonthAndDay(dateStr, newMonth, newDay?)`

Changes the month and optional day of an ISO date string.

- Invalid month or explicitly invalid day: returns the original string.
- Unparseable input: returns `"__invalid_date__"`.
- Omitted day that does not exist in the target month: clamps to the last valid day.

```typescript
cChangeDateMonthAndDay("2023-03-15", 2); // "2023-02-15"
cChangeDateMonthAndDay("2023-03-31", 2); // "2023-02-28"
cChangeDateMonthAndDay("2023-03-15", 2, 30); // "2023-03-15"
```

#### `isValidDate(value): boolean`

Strictly validates the `YYYY-MM-DD` format. Invalid calendar dates such as `2023-02-30` are rejected. Valid `Date` instances are accepted.

#### `isValidDateTime(value): boolean`

Strictly validates the `YYYY-MM-DD HH:mm:ss` format. `24:00:00` is accepted.

```typescript
isValidDate("2024-02-29"); // true
isValidDate("2023-02-30"); // false
isValidDateTime("2023-01-01 10:30:00"); // true
```

#### `adjustDateByDays(date, dayCount = 1, subtract = false): Date`

Returns a new `Date` adjusted by a number of calendar days. The original date is not mutated.

```typescript
const tomorrow = adjustDateByDays(new Date(), 1);
const yesterday = adjustDateByDays(new Date(), 1, true);
```

#### Constants

- `commonDateFormat` → `"YYYY-MM-DD"`
- `commonDateTimeFormat` → `"YYYY-MM-DD HH:mm:ss"`

### Deprecated date and URL helpers

These remain exported for compatibility:

- `addOneDay(dateString)` — use `adjustDateByDays()`.
- `cGetMonthBetweenDates(start, end, returnAsName)` — use `cGetYearMonthDetailsBetweenDates()`.
- `cAddOrUpdateQueryParam(url, key, value)` — use `cUpdateQueryParam()`.

### Strings, URLs, and query parameters

#### `cIsValidUrl(url): boolean`

Accepts only valid `http:` and `https:` URLs.

```typescript
cIsValidUrl("https://example.com?x=1"); // true
cIsValidUrl("http://999.999.999.999"); // false
cIsValidUrl("ftp://example.com"); // false
```

#### `cGetQueryParams(urlString): Map<string, string>`

Returns query parameters. When a key appears multiple times, the last value wins.

```typescript
const params = cGetQueryParams("https://example.com?name=Ada&age=36");
params.get("name"); // "Ada"
```

#### `cGetAllQueryParams(urlString): Map<string, string[]>`

Preserves every value for duplicate keys.

```typescript
cGetAllQueryParams("https://example.com?tag=a&tag=b").get("tag");
// ["a", "b"]
```

#### `cUpdateQueryParam(url, key, value): string`

Adds or updates a query parameter. Returns the original string for invalid URLs.

```typescript
cUpdateQueryParam("https://example.com?x=1", "y", "2");
// "https://example.com/?x=1&y=2"
```

Prototype form: `"https://example.com".cUpdateQueryParam("y", "2")`.

#### `removeText(array, value): T[]`

Returns a new array without matching values. Works with any type.

```typescript
removeText(["a", "b", "a"], "a"); // ["b"]
removeText([1, 2, 1], 1); // [2]
```

Prototype form: `["a", "b", "a"].removeText("a")`.

### Base64

```typescript
cEncodeToBase64("hello"); // "aGVsbG8="
cDecodeFromBase64("aGVsbG8="); // "hello"
cIsValidBase64("aGVsbG8="); // true
```

- `cEncodeToBase64(value): string`
- `cDecodeFromBase64(value): string` — throws `"Invalid Base64 string."` for malformed input.
- `cIsValidBase64(value): boolean`

Prototype forms: `"hello".cEncodeToBase64()` and `"aGVsbG8=".cDecodeFromBase64()`.

### Color codes

#### `cIsValidColorCode(value): boolean`

Accepts 3-digit or 6-digit hexadecimal color codes with a leading `#`.

```typescript
cIsValidColorCode("#fff"); // true
cIsValidColorCode("#123456"); // true
cIsValidColorCode("#12345"); // false
```

Prototype form: `"#fff".cIsValidColorCode()`.

### JSON

#### `cToJson(input)`

Parses a JSON string containing an object or array, or returns an object/array unchanged.

```typescript
cToJson('{"a":1}'); // { a: 1 }
cToJson("[1,2,3]"); // [1, 2, 3]
```

Throws for malformed JSON, primitive JSON values such as `"123"`, and unsupported runtime types.

#### `cGetUniqueObjects(inputList): T[]`

Removes duplicate objects by value. Key order inside nested objects does not matter. `Date`, `NaN`/`Infinity`, `bigint`, and `undefined` values are handled deterministically.

```typescript
cGetUniqueObjects([
  { id: 1, name: "Ada" },
  { name: "Ada", id: 1 },
  { id: 2, name: "Grace" },
]);
// [{ id: 1, name: "Ada" }, { id: 2, name: "Grace" }]
```

### Express helpers

#### `toJson(res, options)`

Sends a JSON response with `success`, `message`, `instance`, and optional `data`.

```typescript
toJson(res, { data: 0 });
// { success: true, message: "...", instance: "...", data: 0 }
```

Only `undefined` data is omitted. `0`, `false`, `""`, and `null` are included.

#### `errorResponse(res, error)`

Sends `{ success: false, message }`. Handles `Error`, strings, objects, `null`, and `undefined`.

```typescript
errorResponse(res, new Error("Not found"));
```

#### `getApiKey(req): string`

Extracts the token from a `Bearer` authorization header. Other schemes return the raw header value.

```typescript
getApiKey(req); // "abc123" for "Bearer abc123"
```

#### `hasData(value): boolean`

Returns `false` for `null`, `undefined`, empty/whitespace strings, `"null"`, and `"undefined"`. Non-string values are considered present.

#### `hasDuplicates(array): boolean`

```typescript
hasDuplicates([1, 2, 2]); // true
```

#### `containAppChars(value): boolean`

Returns `true` when the string contains `:`.

#### `getImg(value): string`

Returns the provided value as a string, or `"https://via.placeholder.com/500"` when empty.

#### `compareJSONObjects(a, b): boolean`

Deep strict equality using `node:util.isDeepStrictEqual`.

```typescript
compareJSONObjects({ a: null }, { a: null }); // true
compareJSONObjects({ a: 1 }, { a: "1" }); // false
```

#### `convertNumberToStringOrEmpty(value): string`

Returns `""` for `0`; otherwise returns the number as a string.

### CSV and Excel

#### `csvToJson(csvPath): Promise<Record<string, string>[]>`

Parses a CSV file with support for quoted values, embedded commas/newlines, CRLF, UTF-8 BOMs, and empty lines.

```typescript
const rows = await csvToJson("./users.csv");
```

#### `jsonToCsv(json, name, outputDir?): Promise<string>`

Writes a CSV file and returns its path. Headers are the union of all object keys. Returns `""` for empty input.

```typescript
const csvPath = await jsonToCsv(rows, "users");
```

#### `jsonToExcel(jsonData, fileName, outputDir?): Promise<string>`

Writes an `.xlsx` file and returns its path. Worksheet names are sanitized and truncated to Excel’s 31-character limit. Object values are stored as JSON strings.

```typescript
const excelPath = await jsonToExcel(rows, "users");
```

#### `excelToJson(filePath): Promise<Record<string, any>[]>`

Reads the first worksheet and returns row objects. This function is **async**.

```typescript
const rows = await excelToJson("./users.xlsx");
```

#### Output location

Both `jsonToCsv` and `jsonToExcel` accept an optional `outputDir`:

```typescript
await jsonToCsv(rows, "users", "./tmp/exports");
```

Default: `EXPORT_PATH` environment variable, or `download/export`.

Generated filenames use the sanitized uppercase base name plus a Snowflake ID.

### File uploads

#### Local uploads

```typescript
const filePath = await FileUploadToLocalServer({
  req,
  pathToUpload: "avatars",
  imageKeyWord: "img",
  fileTypes: [".png", ".jpg", ".jpeg", ".webp"],
  publicDir: "./public",
});

DeleteLocalServerFile(filePath, "./public");
```

- Uploads are stored under `<publicDir>/<test|live>/<pathToUpload>/<md5><extension>`.
- `DEBUG=false` selects the `live` folder; any other value selects `test`.
- `publicDir` defaults to `PUBLIC_DIR`, then `./public`.
- Upload paths are sanitized to prevent `../` traversal.
- An MD5 checksum is generated when `express-fileupload` does not provide one.

#### S3 / DigitalOcean Spaces uploads

Required environment variables:

| Variable | Purpose |
| --- | --- |
| `CDN_BASE_URL` | Public base URL for uploaded assets |
| `CDN_ENDPOINT` | Spaces endpoint, e.g. `https://nyc3.digitaloceanspaces.com` |
| `CDN_ACCESS_KEY_ID` | Spaces access key |
| `CDN_SECRET_ACCESS_KEY` | Spaces secret key |
| `CDN_BUCKET` | Bucket name |
| `CDN_REGION` | Optional region; defaults to `us-east-1` |

```typescript
const key = await FileUploadToSpacesBucket({
  req,
  pathToUpload: "avatars",
  imageKeyWord: "img",
  fileTypes: [".jpg", ".png", ".jpeg"],
});

const publicUrl = `${process.env.CDN_BASE_URL}/${key}`;
```

`FileUploadToSpacesBucket` uploads directly from the uploaded file buffer or temporary file path. It returns the object key, including the `test`/`live` folder.

```typescript
const deleted = await DeleteFileSpacesBucket(key);
```

`DeleteFileSpacesBucket` returns `true` on success and throws on invalid keys, configuration errors, or network failures.

#### Upload configuration helpers

These are exported for advanced use:

- `ALLOWED_EXTENSIONS` — `[".png", ".jpg", ".jpeg", ".webp"]`
- `getContentType(extension)` — MIME type lookup
- `sanitizeUploadPath(value)` — removes traversal/empty/current-directory segments
- `getUploadFolder()` — `"live"` or `"test"`
- `getPublicDir(publicDir?)` — resolves the local upload root
- `getFileMd5(uploadedFile)` — checksum helper
- `getUploadedFileBuffer(uploadedFile)` — buffer helper
- `getSpacesConfig()` — validates and returns Spaces configuration
- `envValidator()` — validates Spaces environment variables
- `IFileUploadToLocalServer` — upload options interface
- `ISpacesConfig` — Spaces configuration interface

### Miscellaneous

#### `cToBooleanSafe(value): boolean`

Converts `true`/`false`, `1`/`0`, and their string forms to booleans. Unknown values return `false`.

```typescript
cToBooleanSafe("TRUE"); // true
cToBooleanSafe("0"); // false
cToBooleanSafe("maybe"); // false
```

#### `cConvertDoubleToInt(value): number`

Multiplies by 100 and rounds to the nearest integer. Non-numeric input is treated as `0`.

```typescript
cConvertDoubleToInt(123.456); // 12346
cConvertDoubleToInt(NaN); // 0
```

#### `cSha256(message): string`

Returns a hexadecimal SHA-256 digest.

```typescript
cSha256("hello");
```

#### `cGetIpDetails(ip): Promise<any>`

Fetches IP details from `https://ipwho.is`.

```typescript
const details = await cGetIpDetails("8.8.8.8");
```

## Environment variables

| Variable | Used by | Description |
| --- | --- | --- |
| `EXPORT_PATH` | CSV / Excel exports | Default export directory |
| `PUBLIC_DIR` | Local uploads | Default local upload root |
| `DEBUG` | Local and S3 uploads | `"false"` selects the `live` folder; anything else selects `test` |
| `PRJ_NAME` | `toJson` | Included in the default `instance` string |
| `CDN_BASE_URL` | Spaces | Public asset base URL |
| `CDN_ENDPOINT` | Spaces | Spaces endpoint |
| `CDN_ACCESS_KEY_ID` | Spaces | Access key |
| `CDN_SECRET_ACCESS_KEY` | Spaces | Secret key |
| `CDN_BUCKET` | Spaces | Bucket name |
| `CDN_REGION` | Spaces | Optional region, default `us-east-1` |

## Security notes

- Upload paths and export filenames are sanitized, but you should still validate user-supplied names and extensions.
- The local upload helper prevents `../` traversal and writes only under the resolved public directory.
- Spaces uploads use `forcePathStyle`, a cached client, and explicit MIME types. Uploaded objects are marked `public-read`; change this if your bucket policy requires private objects.
- `DeleteFileSpacesBucket` no longer hides failures. Callers should handle rejected promises.
- `cGetIpDetails` sends the supplied IP address to an external service.
- The root import installs prototype methods for backward compatibility. Prefer the standalone helpers in new code, and avoid relying on prototype extensions in shared environments.

## Development

```bash
npm install
npm run typecheck
npm test
npm run test:coverage
npm run build
```

`prepublishOnly` runs type checking, the full test suite, and the build before publishing.

### Releasing

Releases are published automatically when a version tag is pushed. **The tag is the source of truth:** the workflow stamps the tag version into `package.json` and `package-lock.json` before building and publishing, so `v0.4.1` publishes `0.4.1` even if the committed version is still `0.4.0`.

```bash
git tag v0.4.1
git push origin v0.4.1
```

If you also want the committed version kept in sync, bump it first and use `npm run release`, which tags and pushes the current package version:

```bash
npm version patch   # or minor / major
npm run release
```

The `Release` workflow will:

- validate the tag as semver and use it to override the package version
- install dependencies
- run type checking, tests, and the build
- publish to npm with provenance
- create a GitHub release from the tag

Prerelease versions such as `v0.4.0-beta.1` are published under the `next` dist-tag so they do not become `latest`.

The workflow requires an `NPM_TOKEN` repository secret with permission to publish the package.

## License

MIT
