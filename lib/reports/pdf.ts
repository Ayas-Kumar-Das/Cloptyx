import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import type { ChartDatum, DashboardSectionModel } from "../graph/types";

const blue: [number, number, number] = [49, 95, 156];
const ink: [number, number, number] = [38, 54, 74];
const muted: [number, number, number] = [82, 101, 123];
const palette: [number, number, number][] = [blue, [22, 128, 63], [249, 115, 22], [198, 45, 61], [100, 116, 139]];

// Flatten nested detail values into readable fields; never serialize raw Graph payloads.
export function reportFields(value: unknown, prefix = ""): string[][] {
  if (value === undefined || value === null || value === "") return [[prefix, "Not reported"]];
  if (Array.isArray(value)) return value.length ? value.flatMap((item, index) => reportFields(item, `${prefix} ${index + 1}`)) : [[prefix, "None reported"]];
  if (typeof value === "object") return Object.entries(value).filter(([key]) => key !== "raw").flatMap(([key, item]) => reportFields(item, prefix ? `${prefix} / ${key}` : key));
  return [[prefix.replace(/([a-z])([A-Z])/g, "$1 $2"), String(value)]];
}

export function createDashboardPdf(model: DashboardSectionModel, tenantName?: string, fonts?: { regular: string; bold: string }) {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const font = fonts ? "Lato" : "helvetica";
  if (fonts) {
    doc.addFileToVFS("lato-regular.ttf", fonts.regular); doc.addFont("lato-regular.ttf", font, "normal");
    doc.addFileToVFS("lato-bold.ttf", fonts.bold); doc.addFont("lato-bold.ttf", font, "bold");
  }
  const width = 178;
  const left = 16;
  let y = 25;
  const text = (value: unknown) => String(value ?? "Not reported").replace(/[\u2010-\u2015]/g, "-").replace(/\u2022/g, "|");
  const ensure = (height: number) => { if (y + height > 277) { doc.addPage(); y = 25; } };
  const heading = (title: string) => {
    doc.setFont(font, "bold"); doc.setFontSize(13); doc.setTextColor(...blue);
    const lines: string[] = doc.splitTextToSize(text(title), width);
    ensure(lines.length * 6 + 25); doc.text(lines, left, y); y += lines.length * 6 + 3;
  };
  const paragraph = (value: string) => {
    doc.setFont(font, "normal"); doc.setFontSize(9); doc.setTextColor(...ink);
    const lines: string[] = doc.splitTextToSize(text(value), width);
    lines.forEach((line) => { ensure(5); doc.text(line, left, y); y += 4.5; });
    y += 4;
  };
  const table = (head: string[], body: unknown[][], columnStyles?: Record<number, { cellWidth: number }>) => {
    if (!body.length) { paragraph("No records were returned."); return; }
    ensure(20);
    let finalY = y;
    autoTable(doc, {
      startY: y, head: [head], body: body.map((row) => row.map(text)),
      margin: { top: 24, bottom: 20, left, right: 16 },
      styles: { font, fontSize: 8, cellPadding: 2.5, overflow: "linebreak", textColor: ink },
      headStyles: { fillColor: blue, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: [237, 245, 252] },
      columnStyles, rowPageBreak: "avoid", showHead: "everyPage",
      didDrawPage: (data) => { finalY = data.cursor?.y ?? 25; },
    });
    y = finalY + 10;
  };
  const bars = (title: string, values: ChartDatum[]) => {
    const data = values.filter((item) => Number.isFinite(item.value) && item.value >= 0);
    if (!data.length) return;
    heading(title);
    const max = Math.max(...data.map((item) => item.value), 1);
    data.forEach((item, index) => {
      doc.setFont(font, "normal"); doc.setFontSize(8);
      const lines: string[] = doc.splitTextToSize(text(item.name), 58);
      const height = Math.max(lines.length * 4, 8);
      ensure(height + 5);
      doc.setTextColor(...ink); doc.text(lines, left, y + 3);
      doc.setFillColor(234, 243, 251); doc.rect(78, y, 96, 5, "F");
      const semanticColor = /^(passed|implemented|success)$/i.test(item.name) ? palette[1] : /^(open|failure|high|critical)$/i.test(item.name) ? palette[3] : /^(partial|medium)$/i.test(item.name) ? palette[2] : palette[index % palette.length];
      doc.setFillColor(...semanticColor); doc.rect(78, y, 96 * item.value / max, 5, "F");
      doc.setTextColor(...ink); doc.text(String(item.value), 191, y + 4, { align: "right" });
      y += height + 4;
    });
    y += 4;
  };
  const history = (values: ChartDatum[]) => {
    const data = values.filter((item) => Number.isFinite(item.value));
    if (data.length < 2) return;
    ensure(85); heading("Microsoft Secure Score history");
    const top = y;
    const max = Math.max(...data.map((item) => item.value), 100);
    doc.setDrawColor(180, 195, 213); doc.setLineWidth(0.3);
    for (let tick = 0; tick <= 4; tick++) {
      const py = top + 40 - tick * 10;
      doc.line(left + 10, py, 194, py); doc.setFontSize(7); doc.setTextColor(...muted); doc.text(String(Math.round(max * tick / 4)), left, py + 1);
    }
    doc.setDrawColor(...blue); doc.setLineWidth(0.8);
    data.forEach((item, index) => {
      const x = left + 10 + index * 168 / (data.length - 1);
      const py = top + 40 - item.value / max * 40;
      if (index) { const previous = data[index - 1]; doc.line(left + 10 + (index - 1) * 168 / (data.length - 1), top + 40 - previous.value / max * 40, x, py); }
      doc.setFillColor(...blue); doc.circle(x, py, 0.7, "F");
    });
    doc.setFontSize(7); doc.setTextColor(...muted); doc.text(text(data[0].name), left + 10, top + 46); doc.text(text(data[data.length - 1].name), 194, top + 46, { align: "right" });
    y += 58;
    table(["Assessment date", "Score (%)"], data.map((item) => [item.name, item.value]));
  };

  doc.setProperties({ title: `Cloptyx ${model.title}`, subject: model.description, creator: "Cloptyx" });
  doc.setFont(font, "bold"); doc.setFontSize(23); doc.setTextColor(...blue); doc.text("Cloptyx", left, y); y += 12;
  heading(model.title);
  paragraph(`${tenantName ? `Tenant: ${tenantName}\n` : ""}Source: ${model.source}\nData collected: ${model.fetchedAt}\nExported: ${new Date().toISOString()}\nState: ${model.state}`);
  paragraph(model.description);
  if (model.message) paragraph(model.message);
  heading("Summary indicators");
  table(["Indicator", "Value", "Context"], model.metrics.map((item) => [item.label, item.value ?? "Unavailable", item.note ?? ""]));
  if (model.charts.donut) bars(model.charts.donut.title, model.charts.donut.data);
  if (model.charts.bar) bars(model.charts.bar.title, model.charts.bar.data);
  if (model.charts.line) history(model.charts.line.data);

  if (model.compliance) {
    const data = model.compliance;
    paragraph(data.sourceNote);
    bars("Technical control status", Object.entries(data.technicalControls.reduce<Record<string, number>>((counts, control) => { counts[control.status] = (counts[control.status] ?? 0) + 1; return counts; }, {})).map(([name, value]) => ({ name, value })));
    bars("Controls by service", data.services);
    bars("Controls by category", data.categories);
    history(data.scoreHistory);
    heading("Evidence sources");
    table(["Source", "State", "Records", "Evidence summary"], data.evidenceSources.map((source) => [source.name, source.state, source.records ?? "Unavailable", source.summary]));
    heading("Framework assessments");
    table(["Framework / version", "Readiness", "Coverage", "Evidence", "Passed / partial / open"], data.frameworks.map((framework) => [framework.name + " / " + framework.version, framework.score === null ? "Unavailable" : `${framework.score}%`, framework.assessmentCoverage === null ? "Unavailable" : `${framework.assessmentCoverage}%`, framework.evidenceCompleteness === null ? "Unavailable" : `${framework.evidenceCompleteness}%`, `${framework.passed} / ${framework.partial} / ${framework.open}`]));
    data.frameworks.forEach((framework) => {
      heading(framework.name);
      paragraph(`${framework.description}\nSource: ${framework.source}\nAvailability: ${framework.availability}`);
      table(["Mapped control", "Status", "Reference / objective"], framework.controls.map((control) => [control.title, control.status, `${control.objective ?? ""}\n${control.references.map((reference) => `${reference.name}${reference.url ? ` - ${reference.url}` : ""}`).join("\n")}`]));
    });
    heading(`Complete technical controls (${data.technicalControls.length})`);
    data.technicalControls.forEach((control, index) => {
      heading(`${index + 1}. ${control.title}`);
      table(["Field", "Detail"], reportFields(control), { 0: { cellWidth: 48 } });
    });
    heading("Manual assessments and Purview");
    paragraph("Manual reviewer assessments and persistent exception workflows are not configured. Purview policy inventories, Compliance Manager assessments, and legal compliance determinations are outside the currently connected data sources. Technical readiness does not represent certification.");
  } else {
    heading(`Complete records (${model.rows.length})`);
    table(["Name / activity", "Details", "Category", "Status", "Date"], model.rows.map((row) => [row.primary, row.secondary, row.category ?? "", row.status, row.timestamp ?? ""]));
    model.rows.filter((row) => row.properties || row.reference).forEach((row) => {
      heading(row.primary);
      table(["Field", "Detail"], reportFields({ ...row.properties, ...(row.reference ? { "Microsoft reference": row.reference } : {}) }), { 0: { cellWidth: 48 } });
    });
    const inventories = [["User inventory", model.users], ["License inventory", model.licences], ["Findings", model.findings], ["Recommendations", model.recommendations]] as const;
    inventories.forEach(([title, items]) => {
      if (!items?.length) return;
      heading(`${title} (${items.length})`);
      items.forEach((item, index) => { heading(`${index + 1}. ${"title" in item ? item.title : "displayName" in item ? item.displayName : item.productName}`); table(["Field", "Detail"], reportFields(item), { 0: { cellWidth: 48 } }); });
    });
  }
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page); doc.setFont(font, "normal"); doc.setFontSize(8); doc.setTextColor(...muted);
    if (page > 1) doc.text(text(`Cloptyx | ${model.title}`), left, 13);
    doc.setDrawColor(210, 223, 237); doc.setLineWidth(0.3); doc.line(left, 282, 194, 282);
    doc.text("Cloptyx | Microsoft 365 assessment", left, 287); doc.text(`${page} / ${pages}`, 194, 287, { align: "right" });
  }
  return doc;
}
