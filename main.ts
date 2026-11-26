// The Meeting That Should Have Been One Line — make.fun one-liner entry.
//
// The entry is a single sentence that could have replaced a whole pointless
// meeting. This script is the gatekeeper: it checks the line, writes it to
// /output/entry.txt, and then reads the file back to prove what landed on
// disk is exactly the line that was validated. Anything off aborts with a
// non-zero exit before the run can look successful.
//
// A note on permissions: the grader reads /output/entry.txt as a different
// identity, so after writing we force the file to 0644 with an explicit
// chmod instead of trusting whatever umask happens to be in effect.

import { chmodSync, readFileSync, statSync, writeFileSync } from "node:fs";

const ENTRY =
  "We're launching Friday — the meeting just to confirm it ended with a calendar invite titled 'Follow-up sync.'";

const OUTPUT_PATH = "/output/entry.txt";
const MAX_CHARS = 120;

function reject(reason: string): never {
  console.error(`entry rejected: ${reason}`);
  process.exit(1);
}

// The line must say something.
if (ENTRY.trim().length === 0) {
  reject("entry is blank");
}

// One line means one line: no embedded line breaks of either kind.
if (ENTRY.includes("\n") || ENTRY.includes("\r")) {
  reject("entry must be exactly one line");
}

// Length is measured in Unicode code points, so a character outside the
// basic multilingual plane still counts as one character.
const charCount = [...ENTRY].length;
if (charCount > MAX_CHARS) {
  reject(`entry is ${charCount} characters, limit is ${MAX_CHARS}`);
}

// The bytes must survive a UTF-8 encode/decode round-trip unchanged.
const encoded = new TextEncoder().encode(ENTRY);
const roundTripped = new TextDecoder("utf-8", { fatal: true }).decode(encoded);
if (roundTripped !== ENTRY) {
  reject("entry is not valid UTF-8");
}

writeFileSync(OUTPUT_PATH, encoded);

// World-readable no matter the caller's umask.
chmodSync(OUTPUT_PATH, 0o644);

// Read-back: the file must contain exactly the validated line, its byte
// length must match the encoded line (no truncation, no trailing newline
// added by the writer), and its permission bits must be exactly 0644.
const onDisk = readFileSync(OUTPUT_PATH, "utf-8");
if (onDisk !== ENTRY) {
  reject("read-back content does not match the entry");
}
const diskBytes = readFileSync(OUTPUT_PATH);
if (diskBytes.length !== encoded.length) {
  reject(
    `read-back byte length is ${diskBytes.length}, expected ${encoded.length}`,
  );
}
const mode = statSync(OUTPUT_PATH).mode & 0o777;
if (mode !== 0o644) {
  reject(`output mode is ${mode.toString(8)}, expected 644`);
}

console.log(`entry written: ${charCount} characters -> ${OUTPUT_PATH}`);
