import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export class PdfError extends Error {
  code: "INVALID_FILE_TYPE" | "ENCRYPTED_PDF";
  constructor(code: "INVALID_FILE_TYPE" | "ENCRYPTED_PDF") {
    super(code);
    this.code = code;
  }
}

export async function inspectPdf(path: string): Promise<{ pages: number }> {
  const result = await run("pdfinfo", [path], { timeout: 10_000 }).catch((e) => {
    if (String(e.stderr).includes("Incorrect password")) throw new PdfError("ENCRYPTED_PDF");
    throw new PdfError("INVALID_FILE_TYPE");
  });
  const match = result.stdout.match(/^Pages:\s+(\d+)/m);
  if (!match) throw new PdfError("INVALID_FILE_TYPE");
  return { pages: Number(match[1]) };
}

export async function renderThumbnail(path: string, dir: string): Promise<Buffer> {
  const out = join(dir, "thumb");
  await run(
    "pdftoppm",
    [
      "-png",
      "-f",
      "1",
      "-l",
      "1",
      "-scale-to-x",
      "640",
      "-scale-to-y",
      "-1",
      "-singlefile",
      path,
      out,
    ],
    { timeout: 30_000 },
  );
  return readFile(`${out}.png`);
}
