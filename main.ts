const fs = require("fs");
const path = require("path");

const inputDir = process.env.INPUT_DIR || "/input";
const outputDir = process.env.OUTPUT_DIR || "/output";

const names = fs.readdirSync(inputDir);
let inputName = null;
for (const name of names) {
  if (name.endsWith(".in")) {
    inputName = name;
    break;
  }
}
if (inputName === null) {
  throw new Error("no .in file found in " + inputDir);
}
const id = inputName.slice(0, -3);

const buf = fs.readFileSync(path.join(inputDir, inputName));
const len = buf.length;

fs.mkdirSync(outputDir, { recursive: true });
const outputPath = path.join(outputDir, id + ".out");

if (len === 0) {
  fs.writeFileSync(outputPath, Buffer.alloc(0));
} else {
  const endsWithLf = buf[len - 1] === 10;

  // Count LF bytes (0x0A); only LF ends a line, every other byte is content.
  let lfCount = 0;
  for (let i = 0; i < len; i++) {
    if (buf[i] === 10) lfCount++;
  }

  // A trailing LF ends the last line and creates no extra empty line;
  // a last line without LF is still a line.
  const lines = endsWithLf ? lfCount : lfCount + 1;

  // Offset algorithm: record each line's start byte (0, or one past an LF).
  // Walking starts[] backwards then copies each line's bytes — up to but
  // excluding its own LF — into the output followed by a fresh LF, so
  // lines are reversed without decoding text or splitting into strings.
  const starts = new Uint32Array(lines);
  starts[0] = 0;
  let lineIndex = 1;
  for (let i = 0; i < len && lineIndex < lines; i++) {
    if (buf[i] === 10) {
      starts[lineIndex++] = i + 1;
    }
  }

  // Output is the same size, plus one LF if the input's last line lacked one.
  const out = Buffer.allocUnsafe(endsWithLf ? len : len + 1);
  let pos = 0;
  for (let k = lines - 1; k >= 0; k--) {
    const start = starts[k];
    let end;
    if (k + 1 < lines) {
      end = starts[k + 1] - 1; // exclude this line's LF
    } else if (endsWithLf) {
      end = len - 1; // exclude the final LF
    } else {
      end = len;
    }
    if (end > start) {
      buf.copy(out, pos, start, end);
      pos += end - start;
    }
    out[pos++] = 10;
  }

  fs.writeFileSync(outputPath, out);
}
