import { describe, it, expect } from "vitest";
import { zipSync, strToU8 } from "fflate";
import { openDocumentRows, patientFileToCsv } from "../src/app/leads/patientFile";

const ns = 'xmlns:office="o" xmlns:table="t" xmlns:text="x"';
const text = (value: string) => `<table:table-cell office:value-type="string"><text:p>${value}</text:p></table:table-cell>`;
const xml = `<office:document-content ${ns}><office:body><table:table>
<table:table-header-rows><table:table-row>${text("Name")}${text("Phone")}${text("Date")}${text("Notes")}</table:table-row></table:table-header-rows>
<table:table-row>${text("Asha")}<table:table-cell office:value-type="float" office:value="9000000001"><text:p>9,00,00,00,001</text:p></table:table-cell><table:table-cell office:value-type="date" office:date-value="2026-12-05"><text:p>05/12/26</text:p></table:table-cell><table:table-cell table:number-columns-repeated="1000"/></table:table-row>
<table:table-row>${text("Ravi")}${text("9000000002")}<table:table-cell/>${text("has, comma")}</table:table-row>
<table:table-row table:number-rows-repeated="100000"><table:table-cell table:number-columns-repeated="1000"/></table:table-row>
</table:table></office:body></office:document-content>`;

describe("patient file import", () => {
  it("reads the table of an OpenDocument file", () => {
    expect(openDocumentRows(xml)).toEqual([
      ["Name", "Phone", "Date", "Notes"],
      ["Asha", "9000000001", "2026-12-05"],
      ["Ravi", "9000000002", "", "has, comma"],
    ]);
  });

  it("converts .odt and .ods to CSV", async () => {
    const zipped = zipSync({ "content.xml": strToU8(xml) });
    for (const name of ["a.odt", "a.ods"]) {
      const file = { name, arrayBuffer: async () => zipped.slice().buffer } as unknown as File;
      expect(await patientFileToCsv(file)).toContain('"Ravi","9000000002","","has, comma"');
    }
  });

  it("explains unsupported files and documents without a table", async () => {
    await expect(patientFileToCsv({ name: "a.xls" } as File)).rejects.toThrow(/\.xlsx/);
    expect(() => openDocumentRows(`<office:document-content ${ns}/>`)).toThrow(/No table/);
  });
});
