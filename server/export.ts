import ExcelJS from "exceljs";
import PDFDocument from "pdfkit";
import type { ClickUpTask } from "./clickup";

// Helper to extract custom field value as string
function getFieldValue(task: ClickUpTask, fieldName: string): string {
  const field = task.custom_fields?.find((f) => f.name === fieldName);
  if (!field || field.value === null || field.value === undefined) return "";

  if (field.type === "labels" && Array.isArray(field.value)) {
    const options = (field.type_config?.options as any[]) || [];
    return field.value
      .map((val: string) => {
        const opt = options.find((o: any) => o.id === val);
        return opt?.label || opt?.name || "";
      })
      .filter(Boolean)
      .join(", ");
  }

  if (field.type === "drop_down") {
    const options = (field.type_config?.options as any[]) || [];
    if (typeof field.value === "string" || typeof field.value === "number") {
      const idx = Number(field.value);
      if (!isNaN(idx) && idx >= 0 && idx < options.length) {
        const opt = options[idx];
        return opt?.name || opt?.label || "";
      }
    }
    return "";
  }

  if (field.type === "users" && Array.isArray(field.value)) {
    return field.value.map((u: any) => u.username || u.email || "").join(", ");
  }

  if (field.type === "phone") {
    return typeof field.value === "object"
      ? (field.value as any)?.phone_number || ""
      : String(field.value);
  }

  if (field.type === "attachment" && Array.isArray(field.value)) {
    return `${field.value.length} attachment(s)`;
  }

  return String(field.value);
}

function formatDate(timestamp: string | null | undefined): string {
  if (!timestamp) return "";
  const date = new Date(Number(timestamp));
  return date.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// Column definitions for export
const EXPORT_COLUMNS = [
  { header: "رقم الطلب", key: "name", width: 15 },
  { header: "الحالة", key: "status", width: 25 },
  { header: "رقم الهاتف", key: "phone", width: 18 },
  { header: "الكمية", key: "quantity", width: 12 },
  { header: "المقاس", key: "size", width: 15 },
  { header: "النقشة", key: "pattern", width: 20 },
  { header: "حالة الدفع", key: "payment", width: 18 },
  { header: "التوصيل", key: "delivery", width: 18 },
  { header: "كمية 200×75", key: "qty200", width: 15 },
  { header: "كمية 100×75", key: "qty100", width: 15 },
  { header: "صافي الأمتار للتصنيع", key: "meters", width: 22 },
  { header: "أمتار الخياط", key: "metersTailor", width: 18 },
  { header: "أمتار العميل", key: "metersClient", width: 18 },
  { header: "إجمالي الأمتار", key: "metersTotal", width: 18 },
  { header: "وصف المقاس المخصص", key: "sizeDesc", width: 25 },
  { header: "ملاحظات", key: "notes", width: 30 },
  { header: "رُفع بواسطة", key: "uploadedBy", width: 18 },
  { header: "المسؤولون", key: "assignees", width: 20 },
  { header: "تاريخ الإنشاء", key: "dateCreated", width: 20 },
  { header: "آخر تحديث", key: "dateUpdated", width: 20 },
];

function taskToRow(task: ClickUpTask): Record<string, string> {
  return {
    name: task.name || "",
    status: task.status?.status || "",
    phone: getFieldValue(task, "Phone number "),
    quantity: getFieldValue(task, "الكمية"),
    size: getFieldValue(task, "المقاس"),
    pattern: getFieldValue(task, "النقشة"),
    payment: getFieldValue(task, "حالة الدفع"),
    delivery: getFieldValue(task, "التوصيل"),
    qty200: getFieldValue(task, "كمية 200*75 | مقاس ثابت"),
    qty100: getFieldValue(task, "كمية 100*75 | مقاس ثابت"),
    meters: getFieldValue(task, "صافي أمتار الجلسة للتصنيع"),
    metersTailor: getFieldValue(task, "صافي أمتار الجلسة للتصنيع المحسوب على الخياط "),
    metersClient: getFieldValue(task, "صافي أمتار الجلسة للتصنيع المحسوب على العميل"),
    metersTotal: getFieldValue(task, "إجمالي أمتار الجلسة المحسوبة على العميل"),
    sizeDesc: getFieldValue(task, "وصف المقاس المخصص بدقة"),
    notes: getFieldValue(task, "ملاحظات "),
    uploadedBy: getFieldValue(task, "تم رفع الطلب عبر :"),
    assignees: task.assignees?.map((a) => a.username || a.initials).join(", ") || "",
    dateCreated: formatDate(task.date_created),
    dateUpdated: formatDate(task.date_updated),
  };
}

// Status color mapping for Excel
const STATUS_COLORS: Record<string, string> = {
  "طلب جديد": "E0E7FF",
  "قيد التصنيع": "FEF3C7",
  "قيد التوصيل": "E0F2FE",
  "في إنتظار استلام العميل": "D1FAE5",
  "ملغى": "FEE2E2",
  "قيد التعميد مع العميل": "EDE9FE",
  "تم التعميد من العميل": "CCFBF1",
  "تم التوصيل": "DCFCE7",
  "تم الارسال الى المستودع": "E0FFFF",
  "complete": "D1FAE5",
};

export async function generateExcel(tasks: ClickUpTask[], statusFilter?: string): Promise<Buffer> {
  const filteredTasks = statusFilter
    ? tasks.filter((t) => t.status?.status === statusFilter)
    : tasks;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Task Manager";
  workbook.created = new Date();

  const sheetTitle = statusFilter || "All Orders";
  const worksheet = workbook.addWorksheet(sheetTitle, {
    views: [{ rightToLeft: true }],
  });

  // Set columns
  worksheet.columns = EXPORT_COLUMNS.map((col) => ({
    header: col.header,
    key: col.key,
    width: col.width,
  }));

  // Style header row
  const headerRow = worksheet.getRow(1);
  headerRow.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
  headerRow.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF1E40AF" },
  };
  headerRow.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
  headerRow.height = 30;

  // Add data rows
  filteredTasks.forEach((task) => {
    const rowData = taskToRow(task);
    const row = worksheet.addRow(rowData);

    // Color the status cell
    const statusColor = STATUS_COLORS[task.status?.status] || "FFFFFF";
    const statusCell = row.getCell("status");
    statusCell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: `FF${statusColor}` },
    };

    // Style all cells
    row.eachCell((cell) => {
      cell.alignment = { horizontal: "right", vertical: "middle", wrapText: true };
      cell.border = {
        top: { style: "thin", color: { argb: "FFE5E7EB" } },
        bottom: { style: "thin", color: { argb: "FFE5E7EB" } },
        left: { style: "thin", color: { argb: "FFE5E7EB" } },
        right: { style: "thin", color: { argb: "FFE5E7EB" } },
      };
      cell.font = { size: 11 };
    });
  });

  // Add summary row
  worksheet.addRow([]);
  const summaryRow = worksheet.addRow([`Total: ${filteredTasks.length}`]);
  summaryRow.font = { bold: true, size: 12 };

  // Auto-filter
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: filteredTasks.length + 1, column: EXPORT_COLUMNS.length },
  };

  const buffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(buffer);
}

// PDF generation using PDFKit
export async function generatePdf(tasks: ClickUpTask[], statusFilter?: string): Promise<Buffer> {
  const filteredTasks = statusFilter
    ? tasks.filter((t) => t.status?.status === statusFilter)
    : tasks;

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margins: { top: 50, bottom: 40, left: 30, right: 30 },
      bufferPages: true,
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    // Title
    const title = statusFilter ? `Report - ${statusFilter}` : "All Orders Report";
    const subtitle = `Total: ${filteredTasks.length} orders`;
    const dateStr = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

    doc.fontSize(18).font("Helvetica-Bold").text(title, { align: "center" });
    doc.moveDown(0.3);
    doc.fontSize(10).font("Helvetica").text(subtitle, { align: "center" });
    doc.fontSize(8).text(dateStr, { align: "center" });
    doc.moveDown(0.5);

    // Status summary
    const statusSummary: Record<string, number> = {};
    filteredTasks.forEach((t) => {
      const s = t.status?.status || "Unknown";
      statusSummary[s] = (statusSummary[s] || 0) + 1;
    });

    doc.fontSize(12).font("Helvetica-Bold").text("Status Summary", { align: "left" });
    doc.moveDown(0.3);

    Object.entries(statusSummary).forEach(([status, count]) => {
      doc.fontSize(10).font("Helvetica")
        .text(`${status}: ${count}`, { align: "left", indent: 20 });
    });
    doc.moveDown(0.5);

    // Table
    const pdfCols = [
      { header: "Order #", key: "name", width: 60 },
      { header: "Status", key: "status", width: 80 },
      { header: "Phone", key: "phone", width: 85 },
      { header: "Qty", key: "quantity", width: 35 },
      { header: "Size", key: "size", width: 70 },
      { header: "Pattern", key: "pattern", width: 70 },
      { header: "Payment", key: "payment", width: 65 },
      { header: "Notes", key: "notes", width: 100 },
      { header: "Updated", key: "dateUpdated", width: pageWidth - 565 > 50 ? pageWidth - 565 : 80 },
    ];

    // Recalculate widths to fit page
    const totalWidth = pdfCols.reduce((sum, c) => sum + c.width, 0);
    const scale = pageWidth / totalWidth;
    pdfCols.forEach(c => { c.width = Math.floor(c.width * scale); });

    const rowHeight = 18;
    const headerHeight = 22;
    let y = doc.y;

    // Draw header
    function drawTableHeader(yPos: number) {
      let x = doc.page.margins.left;
      doc.rect(x, yPos, pageWidth, headerHeight).fill("#1E40AF");
      pdfCols.forEach((col) => {
        doc.fontSize(7).font("Helvetica-Bold").fillColor("#FFFFFF")
          .text(col.header, x + 3, yPos + 5, { width: col.width - 6, align: "center", lineBreak: false });
        x += col.width;
      });
      doc.fillColor("#000000");
      return yPos + headerHeight;
    }

    y = drawTableHeader(y);

    // Draw rows
    filteredTasks.forEach((task, idx) => {
      if (y + rowHeight > doc.page.height - doc.page.margins.bottom - 20) {
        doc.addPage();
        y = doc.page.margins.top;
        y = drawTableHeader(y);
      }

      const row = taskToRow(task);
      const bgColor = idx % 2 === 0 ? "#FFFFFF" : "#F9FAFB";
      let x = doc.page.margins.left;

      doc.rect(x, y, pageWidth, rowHeight).fill(bgColor);

      pdfCols.forEach((col) => {
        const cellValue = row[col.key] || "";
        // Highlight status cell
        if (col.key === "status") {
          const statusHex = STATUS_COLORS[task.status?.status] ? `#${STATUS_COLORS[task.status?.status]}` : bgColor;
          doc.rect(x, y, col.width, rowHeight).fill(statusHex);
        }
        doc.fontSize(6.5).font("Helvetica").fillColor("#1F2937")
          .text(cellValue, x + 2, y + 4, { width: col.width - 4, align: "center", lineBreak: false });
        x += col.width;
      });

      // Draw row border
      doc.rect(doc.page.margins.left, y, pageWidth, rowHeight).stroke("#E5E7EB");
      y += rowHeight;
    });

    // Add page numbers
    const pages = doc.bufferedPageRange();
    for (let i = pages.start; i < pages.start + pages.count; i++) {
      doc.switchToPage(i);
      doc.fontSize(7).font("Helvetica").fillColor("#6B7280")
        .text(`Page ${i + 1} of ${pages.count}`, 0, doc.page.height - 30, { align: "center" });
    }

    doc.end();
  });
}

export { EXPORT_COLUMNS, taskToRow, getFieldValue, formatDate };
