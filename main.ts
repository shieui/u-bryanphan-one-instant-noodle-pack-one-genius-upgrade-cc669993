// One Instant Noodle Pack, One Genius Upgrade
// Writes a single plain-text sentence to /output/entry.txt (or
// $MAKEFUN_OUTPUT_DIR/entry.txt): the single best real-world upgrade
// that turns a packet of instant noodles into a restaurant-grade bowl.
// Node 22 stdlib only. No network, no child processes, no file reads.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { isAbsolute, join, resolve } from "node:path";

const LINE =
  "Swirl a beaten egg into the bubbling broth so it sets into silky golden ribbons — suddenly the cheap packet tastes rich, velvety, and like a ramen shop bowl.";

const MAX_CHARS = 180;

function fail(message: string): never {
  console.error(`error: ${message}`);
  process.exit(1);
}

function main(): void {
  // Strict content validation: exactly one line, 1-180 chars, no control
  // characters, and valid UTF-8 that round-trips byte-identically.
  if (LINE.length === 0 || LINE.trim().length === 0) {
    fail("entry line is empty or whitespace-only");
  }
  if (LINE.length > MAX_CHARS) {
    fail(
      `entry line is ${LINE.length} characters, over the ${MAX_CHARS}-character limit`,
    );
  }
  if (/[\r\n]/.test(LINE)) {
    fail("entry line must be a single line");
  }
  if (/[\u0000-\u001f\u007f]/.test(LINE)) {
    fail("entry line contains a control character");
  }
  if (Buffer.from(LINE, "utf8").toString("utf8") !== LINE) {
    fail("entry line is not valid UTF-8 text");
  }

  // Strict output-directory validation: honour MAKEFUN_OUTPUT_DIR, but
  // refuse an empty or NUL-containing value instead of silently writing
  // somewhere unexpected; resolve it so a relative value is unambiguous.
  const rawOutDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (rawOutDir !== undefined && rawOutDir.trim().length === 0) {
    fail("MAKEFUN_OUTPUT_DIR is set but empty");
  }
  if (rawOutDir !== undefined && rawOutDir.includes("\u0000")) {
    fail("MAKEFUN_OUTPUT_DIR contains a NUL byte");
  }
  const outDir = resolve(rawOutDir ?? "/output");
  if (!isAbsolute(outDir)) {
    fail(`output directory is not absolute after resolving: ${outDir}`);
  }

  const outPath = join(outDir, "entry.txt");
  const expected = Buffer.from(LINE + "\n", "utf8");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, expected);

  // Read the file back and verify byte identity before exiting: what is
  // on disk must be exactly the bytes we intended to write.
  const actual = readFileSync(outPath);
  if (!actual.equals(expected)) {
    fail(`verification failed: ${outPath} does not match the expected bytes`);
  }
  const text = actual.toString("utf8");
  if (text !== LINE + "\n") {
    fail(`verification failed: ${outPath} does not decode to the entry line`);
  }
  // Re-validate the character count from what is actually on disk, so a
  // write that silently changed the content cannot slip through.
  const writtenChars = text.endsWith("\n") ? text.length - 1 : text.length;
  if (writtenChars < 1 || writtenChars > MAX_CHARS) {
    fail(
      `verification failed: written entry is ${writtenChars} characters, expected 1-${MAX_CHARS}`,
    );
  }
  console.log(`wrote ${LINE.length} characters to ${outPath}`);
}

main();
