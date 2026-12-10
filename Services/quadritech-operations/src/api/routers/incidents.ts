import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq, and, desc, limit, offset } from "drizzle-orm";
import { getDatabase, schema } from "@/db/client";
import { router, workspaceProcedure } from "../trpc";
import {
  CreateIncidentSchema,
  UpdateIncidentSchema,
  ResolveIncidentSchema,
  ListIncidentsFilterSchema,
  AddTimelineEntrySchema,
} from "@/schemas/incidents";
import { logAudit } from "@/utils/audit";
import { logger } from "@/utils/logger";
import { v4 as uuidv4 } from "uuid";

export const incidentsRouter = router({
  list: workspaceProcedure
    .input(ListIncidentsFilterSchema)
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const filters = [eq(schema.incidents.workspaceId, user.workspaceId)];

      if (input.status) {
        filters.push(eq(schema.incidents.status, input.status));
      }

      if (input.severity) {
        filters.push(eq(schema.incidents.severity, input.severity));
      }

      if (input.assignedTo) {
        filters.push(eq(schema.incidents.assignedTo, input.assignedTo));
      }

      const incidents = await db
        .select()
        .from(schema.incidents)
        .where(and(...filters))
        .orderBy(desc(schema.incidents.createdAt))
        .limit(input.limit)
        .offset(input.offset);

      return incidents;
    }),

  create: workspaceProcedure
    .input(CreateIncidentSchema)
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const id = uuidv4();

      await db.insert(schema.incidents).values({
        id,
        workspaceId: user.workspaceId,
        title: input.title,
        description: input.description,
        severity: input.severity,
        createdBy: user.id,
        assignedTo: input.assignedTo,
        status: "open",
      });

      // Add initial timeline entry
      await db.insert(schema.incidentTimeline).values({
        id: uuidv4(),
        incidentId: id,
        eventType: "status_change",
        description: "Incident created",
        actorId: user.id,
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "create",
        resourceType: "incident",
        resourceId: id,
        description: `Created incident: ${input.title} [${input.severity}]`,
      });

      logger.info(
        { incidentId: id, severity: input.severity },
        "Incident created"
      );

      return { id };
    }),

  get: workspaceProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const incident = await db
        .select()
        .from(schema.incidents)
        .where(
          and(
            eq(schema.incidents.id, input.id),
            eq(schema.incidents.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!incident.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident not found",
        });
      }

      return incident[0];
    }),

  update: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        data: UpdateIncidentSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.incidents)
        .where(
          and(
            eq(schema.incidents.id, input.id),
            eq(schema.incidents.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident not found",
        });
      }

      const changes: Record<string, { old: unknown; new: unknown }> = {};
      const updateData: any = { updatedAt: new Date() };

      if (input.data.title && input.data.title !== existing[0].title) {
        changes.title = { old: existing[0].title, new: input.data.title };
        updateData.title = input.data.title;
      }

      if (
        input.data.description &&
        input.data.description !== existing[0].description
      ) {
        changes.description = {
          old: existing[0].description,
          new: input.data.description,
        };
        updateData.description = input.data.description;
      }

      if (
        input.data.severity &&
        input.data.severity !== existing[0].severity
      ) {
        changes.severity = {
          old: existing[0].severity,
          new: input.data.severity,
        };
        updateData.severity = input.data.severity;
      }

      if (input.data.status && input.data.status !== existing[0].status) {
        changes.status = { old: existing[0].status, new: input.data.status };
        updateData.status = input.data.status;

        // Add timeline entry for status change
        await db.insert(schema.incidentTimeline).values({
          id: uuidv4(),
          incidentId: input.id,
          eventType: "status_change",
          description: `Status changed from ${existing[0].status} to ${input.data.status}`,
          actorId: user.id,
        });
      }

      if (input.data.assignedTo !== undefined) {
        const newAssignee = input.data.assignedTo;
        if (newAssignee !== existing[0].assignedTo) {
          changes.assignedTo = {
            old: existing[0].assignedTo,
            new: newAssignee,
          };
          updateData.assignedTo = newAssignee;

          // Add timeline entry for assignment
          if (newAssignee) {
            await db.insert(schema.incidentTimeline).values({
              id: uuidv4(),
              incidentId: input.id,
              eventType: "assignment",
              description: `Assigned to ${newAssignee}`,
              actorId: user.id,
            });
          }
        }
      }

      if (input.data.rootCause) {
        changes.rootCause = {
          old: existing[0].rootCause,
          new: input.data.rootCause,
        };
        updateData.rootCause = input.data.rootCause;
      }

      await db
        .update(schema.incidents)
        .set(updateData)
        .where(eq(schema.incidents.id, input.id));

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "incident",
        resourceId: input.id,
        changes,
      });

      logger.info(
        { incidentId: input.id, changes },
        "Incident updated"
      );

      return { success: true };
    }),

  resolve: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        data: ResolveIncidentSchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      const existing = await db
        .select()
        .from(schema.incidents)
        .where(
          and(
            eq(schema.incidents.id, input.id),
            eq(schema.incidents.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!existing.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident not found",
        });
      }

      const now = new Date();

      await db
        .update(schema.incidents)
        .set({
          status: "resolved",
          rootCause: input.data.rootCause,
          resolvedAt: now,
          updatedAt: now,
        })
        .where(eq(schema.incidents.id, input.id));

      // Add resolution timeline entry
      await db.insert(schema.incidentTimeline).values({
        id: uuidv4(),
        incidentId: input.id,
        eventType: "resolution",
        description: input.data.resolution,
        actorId: user.id,
      });

      await logAudit({
        workspaceId: user.workspaceId,
        actorId: user.id,
        action: "update",
        resourceType: "incident",
        resourceId: input.id,
        changes: {
          status: { old: existing[0].status, new: "resolved" },
          rootCause: { old: existing[0].rootCause, new: input.data.rootCause },
        },
      });

      logger.info(
        { incidentId: input.id },
        "Incident resolved"
      );

      return { success: true };
    }),

  timeline: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        limit: z.number().min(1).max(100).default(50),
        offset: z.number().min(0).default(0),
      })
    )
    .query(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      // Verify incident belongs to workspace
      const incident = await db
        .select()
        .from(schema.incidents)
        .where(
          and(
            eq(schema.incidents.id, input.id),
            eq(schema.incidents.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!incident.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident not found",
        });
      }

      const entries = await db
        .select()
        .from(schema.incidentTimeline)
        .where(eq(schema.incidentTimeline.incidentId, input.id))
        .orderBy(desc(schema.incidentTimeline.timestamp))
        .limit(input.limit)
        .offset(input.offset);

      return entries;
    }),

  addTimelineEntry: workspaceProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        entry: AddTimelineEntrySchema,
      })
    )
    .mutation(async ({ ctx, input }) => {
      const db = getDatabase();
      const { user } = ctx;

      if (!user?.workspaceId) {
        throw new TRPCError({ code: "UNAUTHORIZED" });
      }

      // Verify incident belongs to workspace
      const incident = await db
        .select()
        .from(schema.incidents)
        .where(
          and(
            eq(schema.incidents.id, input.id),
            eq(schema.incidents.workspaceId, user.workspaceId)
          )
        )
        .limit(1);

      if (!incident.length) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Incident not found",
        });
      }

      const entryId = uuidv4();

      await db.insert(schema.incidentTimeline).values({
        id: entryId,
        incidentId: input.id,
        eventType: input.entry.eventType,
        description: input.entry.description,
        actorId: user.id,
        metadata: input.entry.metadata,
      });

      logger.info(
        { incidentId: input.id, eventType: input.entry.eventType },
        "Timeline entry added"
      );

      return { entryId };
    }),
});
