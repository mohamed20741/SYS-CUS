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
      const rawTasks = await fetchAllTasks();
      // Strip unnecessary fields to reduce payload size (5.4MB -> ~1MB)
      const tasks = rawTasks.map((task: any) => ({
        id: task.id,
        custom_id: task.custom_id,
        name: task.name,
        text_content: task.text_content,
        description: task.description,
        status: task.status ? {
          status: task.status.status,
          color: task.status.color,
          orderindex: task.status.orderindex,
          type: task.status.type,
        } : null,
        orderindex: task.orderindex,
        date_created: task.date_created,
        date_updated: task.date_updated,
        date_closed: task.date_closed,
        due_date: task.due_date,
        archived: task.archived,
        creator: task.creator ? {
          id: task.creator.id,
          username: task.creator.username,
          email: task.creator.email,
          profilePicture: task.creator.profilePicture,
        } : null,
        assignees: (task.assignees || []).map((a: any) => ({
          id: a.id,
          username: a.username,
          email: a.email,
          color: a.color,
          initials: a.initials,
          profilePicture: a.profilePicture,
        })),
        url: task.url,
        priority: task.priority,
        tags: task.tags,
        custom_fields: (task.custom_fields || []).map((cf: any) => ({
          id: cf.id,
          name: cf.name,
          type: cf.type,
          value: cf.type === 'attachment' ? (Array.isArray(cf.value) ? cf.value.map((att: any) => ({
            id: att.id,
            title: att.title,
            url: att.url,
            url_w_query: att.url_w_query,
            thumbnail_small: att.thumbnail_small,
            thumbnail_medium: att.thumbnail_medium,
            mimetype: att.mimetype,
            extension: att.extension,
          })) : cf.value) : cf.value,
        })),
      }));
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
