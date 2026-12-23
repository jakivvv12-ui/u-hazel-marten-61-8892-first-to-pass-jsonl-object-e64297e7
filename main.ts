// JSONL object filter: keep lines that are exactly one RFC 8259 JSON object,
// byte-exact, in order. Lines end at LF only; CR is part of its line.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = readdirSync(inDir).find((f) => f.endsWith(".in")) || "";
const id = name.slice(0, -3);
const data: Buffer = name ? readFileSync(join(inDir, name)) : Buffer.alloc(0);

const kept: Buffer[] = [];
const LF = Buffer.from("\n");
let start = 0;
for (let i = 0; i <= data.length; i++) {
  if (i < data.length && data[i] !== 0x0a) continue;
  if (i === data.length && start === data.length) break; // trailing LF / empty file: no extra line
  const line = data.subarray(start, i);
  start = i + 1;
  // Quick reject: first non-JSON-whitespace byte must be '{'.
  let j = 0;
  while (j < line.length && (line[j] === 0x20 || line[j] === 0x09 || line[j] === 0x0d)) j++;
  if (j >= line.length || line[j] !== 0x7b) continue;
  try {
    const v = JSON.parse(line.toString("utf8"));
    if (v !== null && typeof v === "object" && !Array.isArray(v)) {
      kept.push(line, LF); // view into data; concat copies once at the end
    }
  } catch {
    // malformed line: dropped
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, id + ".out"), Buffer.concat(kept));
