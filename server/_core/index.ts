import "dotenv/config";
import express from "express";
import { createServer } from "http";
import net from "net";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { registerOAuthRoutes } from "./oauth";
import { appRouter } from "../routers";
import { createContext } from "./context";
import { serveStatic, setupVite } from "./vite";
import multer from "multer";
import { uploadTaskAttachment, fetchAllTasks } from "../clickup";
import { generateExcel, generatePdf } from "../export";

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise(resolve => {
    const server = net.createServer();
    server.listen(port, () => {
      server.close(() => resolve(true));
    });
    server.on("error", () => resolve(false));
  });
}

async function findAvailablePort(startPort: number = 3000): Promise<number> {
  for (let port = startPort; port < startPort + 20; port++) {
    if (await isPortAvailable(port)) {
      return port;
    }
  }
  throw new Error(`No available port found starting from ${startPort}`);
}

async function startServer() {
  const app = express();
  const server = createServer(app);
  // Configure body parser with larger size limit for file uploads
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));
  // OAuth callback under /api/oauth/callback
  registerOAuthRoutes(app);

  // File upload endpoint for ClickUp attachments
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 25 * 1024 * 1024 }, // 25MB limit
    fileFilter: (_req, file, cb) => {
      const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/svg+xml", "image/bmp", "application/pdf"];
      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error("نوع الملف غير مدعوم. يرجى رفع صورة أو ملف PDF."));
      }
    },
  });

  app.post("/api/upload-attachment/:taskId", upload.array("files", 10), async (req, res) => {
    try {
      const { taskId } = req.params;
      const files = req.files as Express.Multer.File[];

      if (!files || files.length === 0) {
        return res.status(400).json({ error: "لم يتم تحديد ملفات للرفع" });
      }

      const results = [];
      for (const file of files) {
        const result = await uploadTaskAttachment(taskId, file.buffer, file.originalname);
        results.push(result);
      }

      return res.json({ success: true, attachments: results });
    } catch (error: any) {
      console.error("Upload error:", error?.response?.data || error.message);
      return res.status(500).json({
        error: error?.response?.data?.err || error.message || "فشل رفع الملف",
      });
    }
  });
  // Excel export endpoint
  app.get("/api/export/excel", async (req, res) => {
    try {
      const statusFilter = req.query.status as string | undefined;
      const tasks = await fetchAllTasks();
      const buffer = await generateExcel(tasks, statusFilter);

      const fileName = statusFilter
        ? `طلبات-${statusFilter}-${new Date().toISOString().slice(0, 10)}.xlsx`
        : `جميع-الطلبات-${new Date().toISOString().slice(0, 10)}.xlsx`;

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
      return res.send(buffer);
    } catch (error: any) {
      console.error("Excel export error:", error.message);
      return res.status(500).json({ error: "فشل تصدير الملف" });
    }
  });

  // PDF export endpoint
  app.get("/api/export/pdf", async (req, res) => {
    try {
      const statusFilter = req.query.status as string | undefined;
      const tasks = await fetchAllTasks();
      const pdfBuffer = await generatePdf(tasks, statusFilter);

      const fileName = statusFilter
        ? `طلبات-${statusFilter}-${new Date().toISOString().slice(0, 10)}.pdf`
        : `جميع-الطلبات-${new Date().toISOString().slice(0, 10)}.pdf`;

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`);
      return res.send(pdfBuffer);
    } catch (error: any) {
      console.error("PDF export error:", error.message);
      return res.status(500).json({ error: "فشل تصدير الملف" });
    }
  });

  // tRPC API
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );
  // development mode uses Vite, production mode uses static files
  if (process.env.NODE_ENV === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const preferredPort = parseInt(process.env.PORT || "3000");
  const port = await findAvailablePort(preferredPort);

  if (port !== preferredPort) {
    console.log(`Port ${preferredPort} is busy, using port ${port} instead`);
  }

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

startServer().catch(console.error);
