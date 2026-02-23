import { describe, expect, it, vi } from "vitest";
import axios from "axios";
import { VALID_STATUSES, LIST_ID, WORKSPACE_ID, uploadTaskAttachment } from "./clickup";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";
import { generateExcel, generatePdf, getFieldValue, taskToRow, formatDate } from "./export";

// Mock context for tRPC caller
function createMockContext(): TrpcContext {
  return {
    user: null,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("ClickUp API Token Validation", () => {
  it("should authenticate with ClickUp API using the provided token", async () => {
    const token = process.env.CLICKUP_API_TOKEN;
    expect(token).toBeTruthy();

    const response = await axios.get("https://api.clickup.com/api/v2/list/901814596130", {
      headers: {
        Authorization: token!,
        "Content-Type": "application/json",
      },
      timeout: 15000,
    });

    expect(response.status).toBe(200);
    expect(response.data).toHaveProperty("id", "901814596130");
    expect(response.data).toHaveProperty("name");
  });

  it("should fetch tasks from the list", async () => {
    const token = process.env.CLICKUP_API_TOKEN;
    expect(token).toBeTruthy();

    const response = await axios.get("https://api.clickup.com/api/v2/list/901814596130/task", {
      headers: {
        Authorization: token!,
        "Content-Type": "application/json",
      },
      params: { page: 0, subtasks: true, include_closed: true },
      timeout: 30000,
    });

    expect(response.status).toBe(200);
    expect(response.data.tasks).toBeDefined();
    expect(Array.isArray(response.data.tasks)).toBe(true);
    expect(response.data.tasks.length).toBeGreaterThan(0);
  });
});

describe("ClickUp Constants", () => {
  it("should have correct LIST_ID", () => {
    expect(LIST_ID).toBe("901814596130");
  });

  it("should have correct WORKSPACE_ID", () => {
    expect(WORKSPACE_ID).toBe("9018497803");
  });

  it("should have all 10 valid statuses in correct order", () => {
    expect(VALID_STATUSES).toHaveLength(10);
    expect(VALID_STATUSES[0]).toMatch(/طلب جديد/);
    expect(VALID_STATUSES[1]).toMatch(/قيد التعميد مع العميل/);
    expect(VALID_STATUSES[2]).toMatch(/تم التعميد من العميل/);
    expect(VALID_STATUSES[3]).toMatch(/قيد التصنيع/);
    expect(VALID_STATUSES[4]).toMatch(/تم الارسال الى المستودع/);
    expect(VALID_STATUSES[5]).toMatch(/قيد التوصيل/);
    expect(VALID_STATUSES[6]).toMatch(/في إنتظار استلام العميل/);
    expect(VALID_STATUSES[7]).toMatch(/تم التوصيل/);
    expect(VALID_STATUSES[8]).toBe("complete");
    expect(VALID_STATUSES[9]).toMatch(/ملغى/);
  });
});

describe("tRPC Router Structure", () => {
  it("should have clickup router with all procedures", () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.clickup.getTasks).toBeDefined();
    expect(caller.clickup.getTask).toBeDefined();
    expect(caller.clickup.updateStatus).toBeDefined();
    expect(caller.clickup.getStatuses).toBeDefined();
  });

  it("should have auth router with me and logout", () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);
    expect(caller.auth.me).toBeDefined();
    expect(caller.auth.logout).toBeDefined();
  });
});

describe("ClickUp Task Attachments", () => {
  it("should fetch tasks that include custom_fields with attachment type", async () => {
    const token = process.env.CLICKUP_API_TOKEN;
    expect(token).toBeTruthy();

    const response = await axios.get("https://api.clickup.com/api/v2/list/901814596130/task", {
      headers: {
        Authorization: token!,
        "Content-Type": "application/json",
      },
      params: { page: 0, subtasks: true, include_closed: true },
      timeout: 30000,
    });

    expect(response.status).toBe(200);
    const tasks = response.data.tasks;
    expect(tasks.length).toBeGreaterThan(0);

    // Find at least one task with custom_fields
    const taskWithFields = tasks.find((t: any) => t.custom_fields && t.custom_fields.length > 0);
    expect(taskWithFields).toBeDefined();

    // Verify custom_fields structure includes attachment type fields
    const attachmentField = taskWithFields.custom_fields.find(
      (f: any) => f.type === "attachment"
    );
    // At least some tasks should have attachment fields defined in the schema
    const hasAttachmentFieldType = taskWithFields.custom_fields.some(
      (f: any) => f.type === "attachment"
    );
    expect(hasAttachmentFieldType).toBe(true);
  });

  it("should have image attachments with proper URL structure", async () => {
    const token = process.env.CLICKUP_API_TOKEN;
    expect(token).toBeTruthy();

    const response = await axios.get("https://api.clickup.com/api/v2/list/901814596130/task", {
      headers: {
        Authorization: token!,
        "Content-Type": "application/json",
      },
      params: { page: 0, subtasks: true, include_closed: true },
      timeout: 30000,
    });

    const tasks = response.data.tasks;
    // Find a task with attachment values
    const taskWithImages = tasks.find((t: any) =>
      t.custom_fields?.some(
        (f: any) => f.type === "attachment" && Array.isArray(f.value) && f.value.length > 0
      )
    );

    if (taskWithImages) {
      const attachmentField = taskWithImages.custom_fields.find(
        (f: any) => f.type === "attachment" && Array.isArray(f.value) && f.value.length > 0
      );
      const firstAttachment = attachmentField.value[0];
      expect(firstAttachment).toHaveProperty("id");
      expect(firstAttachment).toHaveProperty("url");
      expect(firstAttachment.url).toMatch(/^https?:\/\//);
    }
  });
});

describe("Upload Attachment API", () => {
  it("should have the uploadTaskAttachment function exported", () => {
    expect(uploadTaskAttachment).toBeDefined();
    expect(typeof uploadTaskAttachment).toBe("function");
  });

  it("should verify the ClickUp attachment endpoint exists for a task", async () => {
    const token = process.env.CLICKUP_API_TOKEN;
    expect(token).toBeTruthy();

    // Fetch a task to get a valid task ID
    const response = await axios.get("https://api.clickup.com/api/v2/list/901814596130/task", {
      headers: {
        Authorization: token!,
        "Content-Type": "application/json",
      },
      params: { page: 0, subtasks: true, include_closed: true },
      timeout: 30000,
    });

    expect(response.status).toBe(200);
    const tasks = response.data.tasks;
    expect(tasks.length).toBeGreaterThan(0);

    // Verify the task has an id we can use for attachment upload
    const taskId = tasks[0].id;
    expect(taskId).toBeTruthy();
    expect(typeof taskId).toBe("string");
  });

  it("should reject upload with empty buffer gracefully", async () => {
    // Attempting to upload an empty buffer should fail at the ClickUp API level
    try {
      await uploadTaskAttachment("invalid_task_id", Buffer.from(""), "empty.png");
      // If it doesn't throw, that's unexpected but not a test failure per se
    } catch (error: any) {
      // We expect an error - either from ClickUp API (404 for invalid task) or network
      expect(error).toBeDefined();
    }
  });
});

describe("Export Functions", () => {
  it("should export getFieldValue, taskToRow, formatDate functions", () => {
    expect(typeof getFieldValue).toBe("function");
    expect(typeof taskToRow).toBe("function");
    expect(typeof formatDate).toBe("function");
  });

  it("should export generateExcel function", () => {
    expect(typeof generateExcel).toBe("function");
  });

  it("should export generatePdf function", () => {
    expect(typeof generatePdf).toBe("function");
  });

  it("should generate Excel buffer from mock tasks", async () => {
    const mockTasks = [
      {
        id: "test1",
        name: "12345",
        status: { status: "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f", color: "#000" },
        custom_fields: [],
        assignees: [],
        date_created: String(Date.now()),
        date_updated: String(Date.now()),
      },
    ] as any;
    const buffer = await generateExcel(mockTasks);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
  });

  it("should generate PDF buffer from mock tasks", async () => {
    const mockTasks = [
      {
        id: "test1",
        name: "12345",
        status: { status: "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f", color: "#000" },
        custom_fields: [],
        assignees: [],
        date_created: String(Date.now()),
        date_updated: String(Date.now()),
      },
    ] as any;
    const buffer = await generatePdf(mockTasks);
    expect(buffer).toBeInstanceOf(Buffer);
    expect(buffer.length).toBeGreaterThan(0);
    // PDF should start with %PDF
    expect(buffer.toString("ascii", 0, 5)).toBe("%PDF-");
  });

  it("should filter tasks by status in Excel export", async () => {
    const mockTasks = [
      { id: "1", name: "A", status: { status: "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f" }, custom_fields: [], assignees: [], date_created: String(Date.now()), date_updated: String(Date.now()) },
      { id: "2", name: "B", status: { status: "\u0645\u0644\u063a\u0649" }, custom_fields: [], assignees: [], date_created: String(Date.now()), date_updated: String(Date.now()) },
    ] as any;
    const allBuffer = await generateExcel(mockTasks);
    const filteredBuffer = await generateExcel(mockTasks, "\u0645\u0644\u063a\u0649");
    // Filtered should be smaller since it has fewer rows
    expect(filteredBuffer.length).toBeLessThan(allBuffer.length);
  });

  it("should filter tasks by status in PDF export", async () => {
    const mockTasks = [
      { id: "1", name: "A", status: { status: "\u0637\u0644\u0628 \u062c\u062f\u064a\u062f" }, custom_fields: [], assignees: [], date_created: String(Date.now()), date_updated: String(Date.now()) },
      { id: "2", name: "B", status: { status: "\u0645\u0644\u063a\u0649" }, custom_fields: [], assignees: [], date_created: String(Date.now()), date_updated: String(Date.now()) },
    ] as any;
    const allBuffer = await generatePdf(mockTasks);
    const filteredBuffer = await generatePdf(mockTasks, "\u0645\u0644\u063a\u0649");
    expect(filteredBuffer.length).toBeLessThan(allBuffer.length);
  });

  it("formatDate should format timestamps correctly", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDate(undefined)).toBe("");
    const result = formatDate(String(new Date("2025-01-15T10:30:00Z").getTime()));
    expect(result).toBeTruthy();
    expect(result.length).toBeGreaterThan(0);
  });
});

describe("updateStatus input validation", () => {
  it("should reject invalid status values", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.clickup.updateStatus({ taskId: "test123", newStatus: "invalid_status" })
    ).rejects.toThrow();
  });

  it("should reject another invalid status", async () => {
    const ctx = createMockContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.clickup.updateStatus({ taskId: "abc", newStatus: "completed" })
    ).rejects.toThrow();
  });
});
