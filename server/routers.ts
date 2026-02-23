import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { fetchAllTasks, getTaskById, updateTaskStatus, getListStatuses, VALID_STATUSES } from "./clickup";
import { insertStatusChangeLog, getStatusChangeLogs } from "./db";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  clickup: router({
    getTasks: publicProcedure.query(async () => {
      const tasks = await fetchAllTasks();
      return { tasks, total: tasks.length, fetchedAt: Date.now() };
    }),

    getTask: publicProcedure
      .input(z.object({ taskId: z.string() }))
      .query(async ({ input }) => {
        const task = await getTaskById(input.taskId);
        return task;
      }),

    updateStatus: publicProcedure
      .input(
        z.object({
          taskId: z.string(),
          taskName: z.string().optional(),
          oldStatus: z.string().optional(),
          newStatus: z.string().refine(
            (s) => VALID_STATUSES.includes(s),
            { message: "\u0627\u0644\u062d\u0627\u0644\u0629 \u063a\u064a\u0631 \u0635\u0627\u0644\u062d\u0629" }
          ),
          changedBy: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const updatedTask = await updateTaskStatus(input.taskId, input.newStatus);

        // Log the status change
        try {
          const userName = ctx.user?.name || input.changedBy || "Anonymous";
          const userEmail = ctx.user?.email || null;
          const ip = ctx.req?.headers?.["x-forwarded-for"] as string || ctx.req?.headers?.["x-real-ip"] as string || "unknown";

          await insertStatusChangeLog({
            taskId: input.taskId,
            taskName: input.taskName || updatedTask.name || input.taskId,
            oldStatus: input.oldStatus || "unknown",
            newStatus: input.newStatus,
            changedBy: userName,
            changedByEmail: userEmail,
            ipAddress: typeof ip === "string" ? ip.split(",")[0].trim() : "unknown",
          });
        } catch (logError) {
          console.error("[Logs] Failed to log status change:", logError);
          // Don't fail the status update if logging fails
        }

        return { success: true, task: updatedTask };
      }),

    getStatuses: publicProcedure.query(async () => {
      const statuses = await getListStatuses();
      return statuses;
    }),
  }),

  logs: router({
    getStatusChangeLogs: publicProcedure
      .input(
        z.object({
          page: z.number().optional().default(0),
          limit: z.number().optional().default(50),
          search: z.string().optional(),
          dateFrom: z.string().optional(),
          dateTo: z.string().optional(),
          changedBy: z.string().optional(),
        })
      )
      .query(async ({ input }) => {
        return getStatusChangeLogs(input);
      }),
  }),
});

export type AppRouter = typeof appRouter;
