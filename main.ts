// news-image-20261127 — entry program.
//
// The entry is a single hand-drawn newspaper front page for Friday
// 27 November 2026: one day's world news (38 stories, 9 regions,
// 17 fields) laid out as a dense 1024x1024 front page — the Kuwait
// drone strike, the EU summit ending with no budget or Ukraine-loan
// deal, and the Thanksgiving storm on the US East Coast lead the page.
//
// This program does exactly one thing: it copies the finished
// front page, entry.png, byte for byte into the output directory
// the harness provides. There is no rendering, no network access,
// no clock and no randomness — the image is already finished, so a
// faithful copy is the whole job. The copy is checked twice: the
// source must be a real PNG, and the bytes written must be identical
// to the bytes read.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// The first eight bytes every PNG file starts with.
const PNG_SIGNATURE = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
]);

// The last twelve bytes every PNG file ends with (IEND chunk).
const PNG_IEND = Buffer.from([
  0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

const SOURCE_NAME = "entry.png";

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function main(): void {
  // The harness hands us the output directory through the
  // environment; fall back to /output when it is not set.
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

  // The source image sits next to this script in the repo. This file
  // runs as an ES module under Node's type stripping, so the script's
  // own location comes from import.meta.url, not __dirname.
  const sourcePath = resolve(
    dirname(fileURLToPath(import.meta.url)),
    SOURCE_NAME,
  );
  const source = readFileSync(sourcePath);

  // Reject anything that is not a complete PNG before we touch the
  // output: it must start with the PNG signature and end with IEND.
  if (source.length < PNG_SIGNATURE.length + PNG_IEND.length) {
    throw new Error(
      `${SOURCE_NAME} is only ${source.length} bytes — too short to be a PNG`,
    );
  }
  if (!source.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error(`${SOURCE_NAME} does not start with the PNG signature`);
  }
  if (!source.subarray(source.length - PNG_IEND.length).equals(PNG_IEND)) {
    throw new Error(`${SOURCE_NAME} does not end with the PNG IEND chunk`);
  }

  // Write the copy, then read it back and verify it twice: every byte
  // must match, and the sha256 digest must match.
  mkdirSync(outputDir, { recursive: true });
  const outputPath = join(resolve(outputDir), SOURCE_NAME);
  writeFileSync(outputPath, source);

  const written = readFileSync(outputPath);
  if (!written.equals(source)) {
    throw new Error(
      `verification failed: ${outputPath} differs from ${sourcePath}`,
    );
  }
  if (sha256(written) !== sha256(source)) {
    throw new Error(
      `verification failed: sha256 of ${outputPath} does not match the source`,
    );
  }

  console.log(
    `wrote ${outputPath} (${source.length} bytes, sha256 ${sha256(source)})`,
  );
}

main();
