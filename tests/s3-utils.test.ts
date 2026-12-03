import { createHash } from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("@aws-sdk/client-s3", () => {
  class S3Client {
    send = sendMock;
  }

  class PutObjectCommand {
    input: unknown;

    constructor(input: unknown) {
      this.input = input;
    }
  }

  class DeleteObjectCommand {
    input: unknown;

    constructor(input: unknown) {
      this.input = input;
    }
  }

  return { S3Client, PutObjectCommand, DeleteObjectCommand };
});

import {
  DeleteFileSpacesBucket,
  DeleteLocalServerFile,
  FileUploadToLocalServer,
  FileUploadToSpacesBucket,
  getContentType,
  sanitizeUploadPath,
} from "../index";

let tempDir: string;

const md5 = (data: Buffer): string =>
  createHash("md5").update(data).digest("hex");

const createUploadedFile = (
  overrides: Record<string, unknown> = {}
): any => {
  const data = Buffer.from("hello world");

  return {
    name: "photo.png",
    data,
    size: data.length,
    encoding: "7bit",
    tempFilePath: "",
    mimetype: "image/png",
    md5: md5(data),
    mv: vi.fn(async (destination: string) => {
      await fs.promises.writeFile(destination, data);
    }),
    ...overrides,
  };
};

const createRequest = (file: any): any => ({ files: { img: file } });

const getSentInput = (): Record<string, unknown> => {
  const call = sendMock.mock.calls[0];

  if (!call) {
    throw new Error("S3 client send was not called");
  }

  return (call[0] as { input: Record<string, unknown> }).input;
};

beforeEach(async () => {
  tempDir = await fs.promises.mkdtemp(
    path.join(os.tmpdir(), "node-custom-utils-s3-")
  );
  process.env.DEBUG = "test";
  process.env.CDN_BASE_URL = "https://cdn.example.com";
  process.env.CDN_ENDPOINT = "https://nyc3.digitaloceanspaces.com";
  process.env.CDN_ACCESS_KEY_ID = "access-key";
  process.env.CDN_SECRET_ACCESS_KEY = "secret-key";
  process.env.CDN_BUCKET = "my-bucket";
  process.env.CDN_REGION = "nyc3";
  sendMock.mockReset();
});

afterEach(async () => {
  await fs.promises.rm(tempDir, { recursive: true, force: true });
  delete process.env.CDN_BASE_URL;
  delete process.env.CDN_ENDPOINT;
  delete process.env.CDN_ACCESS_KEY_ID;
  delete process.env.CDN_SECRET_ACCESS_KEY;
  delete process.env.CDN_BUCKET;
  delete process.env.CDN_REGION;
  delete process.env.PUBLIC_DIR;
});

describe("upload helpers", () => {
  it("returns the correct MIME types", () => {
    expect(getContentType(".jpg")).toBe("image/jpeg");
    expect(getContentType(".JPEG")).toBe("image/jpeg");
    expect(getContentType(".png")).toBe("image/png");
    expect(getContentType(".webp")).toBe("image/webp");
    expect(getContentType(".unknown")).toBe("application/octet-stream");
  });

  it("strips traversal segments from upload paths", () => {
    expect(sanitizeUploadPath("../../evil")).toBe("evil");
    expect(sanitizeUploadPath("/etc//passwd")).toBe("etc/passwd");
    expect(sanitizeUploadPath("a/./b/../c")).toBe("a/b/c");
  });
});

describe("FileUploadToLocalServer", () => {
  it("stores the file under the public directory and returns a URL path", async () => {
    const file = createUploadedFile();
    const result = await FileUploadToLocalServer({
      req: createRequest(file),
      pathToUpload: "avatars",
      publicDir: tempDir,
    });

    expect(result).toBe(`/test/avatars/${file.md5}.png`);

    const stored = path.join(tempDir, result);
    await expect(fs.promises.readFile(stored, "utf8")).resolves.toBe(
      "hello world"
    );
  });

  it("prevents path traversal outside the public directory", async () => {
    const file = createUploadedFile();
    const result = await FileUploadToLocalServer({
      req: createRequest(file),
      pathToUpload: "../../escape",
      publicDir: tempDir,
    });

    expect(result).toBe(`/test/escape/${file.md5}.png`);

    const stored = path.join(tempDir, result);
    expect(stored.startsWith(path.resolve(tempDir))).toBe(true);
    expect(path.dirname(stored)).toBe(
      path.join(path.resolve(tempDir), "test", "escape")
    );
  });

  it("computes an MD5 checksum when express-fileupload does not provide one", async () => {
    const file = createUploadedFile({ md5: undefined });
    const result = await FileUploadToLocalServer({
      req: createRequest(file),
      pathToUpload: "avatars",
      publicDir: tempDir,
    });

    expect(result).toBe(`/test/avatars/${md5(file.data)}.png`);
  });

  it("rejects unsupported file types and missing files", async () => {
    await expect(
      FileUploadToLocalServer({
        req: { files: {} } as any,
        pathToUpload: "avatars",
        publicDir: tempDir,
      })
    ).rejects.toThrow("no file has been uploaded");

    const file = createUploadedFile({ name: "script.exe" });

    await expect(
      FileUploadToLocalServer({
        req: createRequest(file),
        pathToUpload: "avatars",
        publicDir: tempDir,
      })
    ).rejects.toThrow("not compatible");
  });

  it("rejects duplicate uploads", async () => {
    const file = createUploadedFile();
    const options = {
      req: createRequest(file),
      pathToUpload: "avatars",
      publicDir: tempDir,
    };

    await FileUploadToLocalServer(options);

    await expect(FileUploadToLocalServer(options)).rejects.toThrow(
      "already present"
    );
  });

  it("deletes local files and ignores traversal attempts", async () => {
    const file = createUploadedFile();
    const result = await FileUploadToLocalServer({
      req: createRequest(file),
      pathToUpload: "avatars",
      publicDir: tempDir,
    });

    const stored = path.join(tempDir, result);
    expect(fs.existsSync(stored)).toBe(true);

    DeleteLocalServerFile(result, tempDir);
    expect(fs.existsSync(stored)).toBe(false);

    expect(() => DeleteLocalServerFile("../../etc/passwd", tempDir)).not.toThrow();
  });
});

describe("FileUploadToSpacesBucket", () => {
  it("uploads directly from the file buffer with the correct metadata", async () => {
    sendMock.mockResolvedValue({});
    const data = Buffer.from("abc");
    const file = createUploadedFile({
      name: "photo.jpg",
      data,
      md5: undefined,
    });

    const key = await FileUploadToSpacesBucket({
      req: createRequest(file),
      pathToUpload: "avatars",
    });

    expect(key).toBe(`test/avatars/${md5(data)}.jpg`);
    expect(sendMock).toHaveBeenCalledTimes(1);

    expect(getSentInput()).toMatchObject({
      Bucket: "my-bucket",
      Key: key,
      ACL: "public-read",
      ContentType: "image/jpeg",
      Body: data,
    });
  });

  it("sanitizes the upload path", async () => {
    sendMock.mockResolvedValue({});
    const file = createUploadedFile({ name: "photo.webp" });

    const key = await FileUploadToSpacesBucket({
      req: createRequest(file),
      pathToUpload: "../../nested//folder",
    });

    expect(key).toBe(`test/nested/folder/${file.md5}.webp`);
  });

  it("reads the file from tempFilePath when no buffer is available", async () => {
    sendMock.mockResolvedValue({});
    const data = Buffer.from("from temp file");
    const tempFilePath = path.join(tempDir, "upload.tmp");
    await fs.promises.writeFile(tempFilePath, data);

    const file = createUploadedFile({
      name: "photo.png",
      data: undefined,
      tempFilePath,
      md5: undefined,
    });

    const key = await FileUploadToSpacesBucket({
      req: createRequest(file),
      pathToUpload: "avatars",
    });

    expect(key).toBe(`test/avatars/${md5(data)}.png`);
    expect(getSentInput().Body).toEqual(data);
  });
});

describe("DeleteFileSpacesBucket", () => {
  it("deletes a file from the bucket", async () => {
    sendMock.mockResolvedValue({});

    await expect(DeleteFileSpacesBucket("test/avatars/a.png")).resolves.toBe(
      true
    );
    expect(getSentInput()).toMatchObject({
      Bucket: "my-bucket",
      Key: "test/avatars/a.png",
    });
  });

  it("propagates network and configuration errors", async () => {
    sendMock.mockRejectedValueOnce(new Error("network down"));

    await expect(DeleteFileSpacesBucket("test/avatars/a.png")).rejects.toThrow(
      "network down"
    );

    await expect(DeleteFileSpacesBucket()).rejects.toThrow("Undefined Key");
  });
});
