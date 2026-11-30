// Minimal, dependency-free .xlsx reader: enough for product import sheets.
// Reads the zip container with Node's zlib, then the workbook, shared strings and one sheet.
// Returns rows as arrays of strings (empty cells are "").
import { inflateRawSync } from "node:zlib";

function readZip(buf) {
  // End of central directory record: scan backwards for its signature.
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("Not a valid .xlsx file (zip directory not found).");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Corrupt .xlsx central directory.");
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    files.set(name, { method, compSize, localOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return (name) => {
    const f = files.get(name);
    if (!f) return null;
    const lh = f.localOffset;
    const start = lh + 30 + buf.readUInt16LE(lh + 26) + buf.readUInt16LE(lh + 28);
    const data = buf.subarray(start, start + f.compSize);
    if (f.method === 0) return data.toString("utf8");
    if (f.method === 8) return inflateRawSync(data).toString("utf8");
    throw new Error(`Unsupported zip compression method ${f.method} in ${name}.`);
  };
}

const unescape = (s) =>
  s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, (_, e) => {
    const k = e.toLowerCase();
    if (k === "lt") return "<";
    if (k === "gt") return ">";
    if (k === "amp") return "&";
    if (k === "quot") return '"';
    if (k === "apos") return "'";
    return String.fromCodePoint(k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
  });

const textOf = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescape(m[1])).join("");

function colIndex(ref) {
  const letters = ref.match(/^[A-Z]+/)[0];
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

/** Lists sheet names in workbook order. */
export function sheetNames(buffer) {
  const get = readZip(buffer);
  const wb = get("xl/workbook.xml") ?? "";
  return [...wb.matchAll(/<sheet\b[^>]*\bname="([^"]*)"/g)].map((m) => unescape(m[1]));
}

/**
 * Reads one sheet (by name, or the first one) as an array of rows.
 * Each row is an array of cell strings; row index 0 is Excel row 1.
 */
export function readSheet(buffer, wanted) {
  const get = readZip(buffer);
  const wb = get("xl/workbook.xml");
  if (!wb) throw new Error("Not an Excel workbook (xl/workbook.xml missing).");
  const sheets = [...wb.matchAll(/<sheet\b([^>]*)\/?>/g)].map((m) => ({
    name: unescape((m[1].match(/\bname="([^"]*)"/) ?? [])[1] ?? ""),
    rid: (m[1].match(/\br:id="([^"]*)"/) ?? [])[1],
  }));
  const sheet = wanted ? sheets.find((s) => s.name === wanted) : sheets[0];
  if (!sheet) throw new Error(`Sheet "${wanted}" not found. Sheets: ${sheets.map((s) => s.name).join(", ")}`);

  const rels = get("xl/_rels/workbook.xml.rels") ?? "";
  const rel = [...rels.matchAll(/<Relationship\b([^>]*)\/?>/g)]
    .map((m) => ({ id: (m[1].match(/\bId="([^"]*)"/) ?? [])[1], target: (m[1].match(/\bTarget="([^"]*)"/) ?? [])[1] }))
    .find((r) => r.id === sheet.rid);
  if (!rel) throw new Error(`Could not locate the XML for sheet "${sheet.name}".`);
  const path = rel.target.startsWith("/") ? rel.target.slice(1) : `xl/${rel.target.replace(/^\.\//, "")}`;

  const sstXml = get("xl/sharedStrings.xml") ?? "";
  const shared = [...sstXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]));

  const xml = get(path);
  if (!xml) throw new Error(`Sheet file ${path} missing from the workbook.`);
  const rows = [];
  for (const rm of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b([^>]*)\/>/g)) {
    const attrs = rm[1] ?? rm[3] ?? "";
    const rIdx = Number((attrs.match(/\br="(\d+)"/) ?? [])[1] ?? rows.length + 1) - 1;
    const row = [];
    for (const cm of (rm[2] ?? "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const cAttrs = cm[1];
      const ref = (cAttrs.match(/\br="([A-Z]+\d+)"/) ?? [])[1];
      const type = (cAttrs.match(/\bt="([^"]*)"/) ?? [])[1];
      const inner = cm[2] ?? "";
      let value = "";
      if (type === "inlineStr") value = textOf(inner);
      else {
        const v = (inner.match(/<v>([\s\S]*?)<\/v>/) ?? [])[1];
        if (v !== undefined) value = type === "s" ? (shared[Number(v)] ?? "") : type === "b" ? (v === "1" ? "TRUE" : "FALSE") : unescape(v);
      }
      row[ref ? colIndex(ref) : row.length] = value;
    }
    rows[rIdx] = Array.from(row, (v) => v ?? "");
  }
  return Array.from(rows, (r) => r ?? []);
}
