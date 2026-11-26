import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1048576;
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function validatePng(data, sourcePath) {
  if (data.length === 0 || data.length > MAX_BYTES) {
    throw new Error(
      `Invalid image size for ${sourcePath}: ${data.length} bytes (expected 1..${MAX_BYTES})`
    );
  }
  if (data.length < 24 || !data.subarray(0, 8).equals(PNG_MAGIC)) {
    throw new Error(`Invalid PNG magic bytes in ${sourcePath}`);
  }
  const ihdrType = data.subarray(12, 16).toString("ascii");
  if (ihdrType !== "IHDR") {
    throw new Error(`Missing PNG IHDR chunk in ${sourcePath} (got ${ihdrType})`);
  }
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
    throw new Error(
      `Unexpected PNG dimensions in ${sourcePath}: ${width}x${height} (expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT})`
    );
  }
  return { width, height };
}

function main() {
  const rootDir = path.dirname(fileURLToPath(import.meta.url));
  const sourcePath = path.join(rootDir, "entry.png");
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  const targetPath = path.join(outputDir, "entry.png");

  const payload = fs.readFileSync(sourcePath);
  const { width, height } = validatePng(payload, sourcePath);

  fs.mkdirSync(outputDir, { recursive: true, mode: 0o755 });
  fs.writeFileSync(targetPath, payload, { mode: 0o644 });
  fs.chmodSync(outputDir, 0o755);
  fs.chmodSync(targetPath, 0o644);

  const written = fs.readFileSync(targetPath);
  validatePng(written, targetPath);

  console.log(
    `Wrote ${written.length} bytes (${width}x${height} PNG) to ${targetPath} (limit ${MAX_BYTES})`
  );
}

main();
