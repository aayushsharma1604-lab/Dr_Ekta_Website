import { readSheet } from "read-excel-file/browser";
import { unzipSync, strFromU8 } from "fflate";

export const PATIENT_FILE_TYPES = ".csv,.xlsx,.ods,.odt";

const toCsv = (rows: unknown[][]) =>
  rows
    .map((row) =>
      row
        .map((value) => {
          const text = value instanceof Date ? value.toISOString().slice(0, 10) : String(value ?? "");
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(","),
    )
    .join("\n");

/** Text of one OpenDocument cell; numbers and dates use the stored value, not the formatting */
function cellText(cell: Element) {
  const type = cell.getAttribute("office:value-type");
  if (type === "date") return cell.getAttribute("office:date-value")?.slice(0, 10) ?? "";
  if (type === "float") return cell.getAttribute("office:value") ?? "";
  return Array.from(cell.getElementsByTagName("text:p"), (p) => p.textContent ?? "").join(" ");
}

/** Rows of the first table in an .ods sheet or an .odt document */
export function openDocumentRows(xml: string): string[][] {
  const table = new DOMParser().parseFromString(xml, "application/xml").getElementsByTagName("table:table")[0];
  if (!table) throw new Error("No table found. Put the patients in a table with Name and Phone columns");

  const rows: string[][] = [];
  for (const row of Array.from(table.getElementsByTagName("table:table-row"))) {
    const cells: string[] = [];
    let blanks = 0; // Sheets pad rows with thousands of empty cells, so add them only when needed
    for (const cell of Array.from(row.children)) {
      const repeat = Number(cell.getAttribute("table:number-columns-repeated") || 1);
      const text = cellText(cell);
      if (!text) { blanks += repeat; continue; }
      for (; blanks > 0 && cells.length < 50; blanks--) cells.push("");
      for (let i = 0; i < repeat && cells.length < 50; i++) cells.push(text);
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

/** Every supported file is turned into CSV, so the server checks them all the same way */
export async function patientFileToCsv(file: File): Promise<string> {
  const type = file.name.split(".").pop()?.toLowerCase();
  if (type === "csv") return file.text();
  if (type === "xlsx") return toCsv(await readSheet(file));
  if (type === "ods" || type === "odt") {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const content = unzipSync(bytes, { filter: (entry) => entry.name === "content.xml" })["content.xml"];
    if (!content) throw new Error("This file could not be read");
    return toCsv(openDocumentRows(strFromU8(content)));
  }
  throw new Error("Choose a .csv, .xlsx, .ods or .odt file (save older .xls files as .xlsx)");
}
