import axios from "axios";
import FormData from "form-data";

const CLICKUP_API_BASE = "https://api.clickup.com/api/v2";
const LIST_ID = "901814596130";
const WORKSPACE_ID = "9018497803";

function getApiToken() {
  const token = process.env.CLICKUP_API_TOKEN;
  if (!token) throw new Error("CLICKUP_API_TOKEN is not set");
  return token;
}

function getHeaders() {
  return {
    Authorization: getApiToken(),
    "Content-Type": "application/json",
  };
}

export interface ClickUpTask {
  id: string;
  name: string;
  status: {
    status: string;
    color: string;
    orderindex: number;
    type: string;
  };
  assignees: Array<{
    id: number;
    username: string;
    email: string;
    color: string | null;
    initials: string;
    profilePicture: string | null;
  }>;
  url: string;
  date_created: string;
  date_updated: string;
  due_date: string | null;
  custom_fields: Array<{
    id: string;
    name: string;
    type: string;
    value: unknown;
    type_config?: Record<string, unknown>;
  }>;
  description?: string;
  priority?: {
    id: string;
    priority: string;
    color: string;
  } | null;
  tags?: Array<{
    name: string;
    tag_fg: string;
    tag_bg: string;
  }>;
}

export async function fetchAllTasks(): Promise<ClickUpTask[]> {
  const allTasks: ClickUpTask[] = [];
  let page = 0;
  let hasMore = true;

  while (hasMore) {
    const response = await axios.get(`${CLICKUP_API_BASE}/list/${LIST_ID}/task`, {
      headers: getHeaders(),
      params: {
        page,
        subtasks: true,
        include_closed: true,
        order_by: "updated",
        reverse: true,
      },
      timeout: 30000,
    });

    const tasks = response.data.tasks || [];
    allTasks.push(...tasks);

    if (tasks.length < 100) {
      hasMore = false;
    } else {
      page++;
    }
  }

  return allTasks;
}

export async function getTaskById(taskId: string): Promise<ClickUpTask> {
  const response = await axios.get(`${CLICKUP_API_BASE}/task/${taskId}`, {
    headers: getHeaders(),
    params: {
      include_subtasks: true,
    },
    timeout: 15000,
  });
  return response.data;
}

export async function updateTaskStatus(taskId: string, newStatus: string): Promise<ClickUpTask> {
  const response = await axios.put(
    `${CLICKUP_API_BASE}/task/${taskId}`,
    { status: newStatus },
    {
      headers: getHeaders(),
      timeout: 15000,
    }
  );
  return response.data;
}

export async function getListStatuses(): Promise<Array<{ status: string; color: string; orderindex: number; type: string }>> {
  const response = await axios.get(`${CLICKUP_API_BASE}/list/${LIST_ID}`, {
    headers: getHeaders(),
    timeout: 15000,
  });
  return response.data.statuses || [];
}

export const VALID_STATUSES = [
  "طلب جديد",
  "قيد التعميد مع العميل",
  "تم التعميد من العميل",
  "قيد التصنيع",
  "تم الارسال الى المستودع",
  "قيد التوصيل",
  "في إنتظار استلام العميل",
  "تم التوصيل",
  "complete",
  "ملغى",
];

export async function uploadTaskAttachment(
  taskId: string,
  fileBuffer: Buffer,
  fileName: string
): Promise<{ id: string; url: string; title: string }> {
  const form = new FormData();
  form.append("attachment", fileBuffer, {
    filename: fileName,
    contentType: getMimeType(fileName),
  });

  const response = await axios.post(
    `${CLICKUP_API_BASE}/task/${taskId}/attachment`,
    form,
    {
      headers: {
        Authorization: getApiToken(),
        ...form.getHeaders(),
      },
      timeout: 60000,
      maxContentLength: 50 * 1024 * 1024,
      maxBodyLength: 50 * 1024 * 1024,
    }
  );

  return response.data;
}

function getMimeType(fileName: string): string {
  const ext = fileName.toLowerCase().split(".").pop();
  const mimeMap: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    svg: "image/svg+xml",
    bmp: "image/bmp",
    pdf: "application/pdf",
  };
  return mimeMap[ext || ""] || "application/octet-stream";
}

export { LIST_ID, WORKSPACE_ID };
