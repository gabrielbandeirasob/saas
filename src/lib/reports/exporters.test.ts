import { describe, expect, it } from "vitest";
import { rowsToCsv, rowsToPdf, rowsToXlsx } from "./exporters";

const rows = [
  { protocol: "ATD-1", subject: "Teste", status: "open" },
  { protocol: "ATD-2", subject: "Com, virgula", status: "closed" }
];

describe("report exporters", () => {
  it("exports CSV with selected columns", () => {
    const csv = rowsToCsv(rows, ["protocol", "subject", "status"]);
    expect(csv).toContain("protocol;subject;status");
    expect(csv).toContain('"Com, virgula"');
  });

  it("exports XLSX as a zip package", () => {
    const xlsx = rowsToXlsx(rows, ["protocol", "subject"]);
    expect(xlsx.subarray(0, 4).toString("hex")).toBe("504b0304");
  });

  it("exports PDF document", () => {
    const pdf = rowsToPdf(rows, ["protocol", "subject"], "Relatorio");
    expect(pdf.subarray(0, 8).toString()).toBe("%PDF-1.4");
    expect(pdf.toString()).toContain("xref");
  });
});
