import { initTRPC } from "@trpc/server";
import {
  CreateDataSourceSchema,
  UpdateDataSourceSchema,
  CreateDataPipelineSchema,
  UpdateDataPipelineSchema,
  CreateDashboardSchema,
  UpdateDashboardSchema,
  CreateDashboardWidgetSchema,
  UpdateDashboardWidgetSchema,
  CreateReportSchema,
  UpdateReportSchema,
  CreateReportScheduleSchema,
  UpdateReportScheduleSchema,
  CreateTransformationRuleSchema,
  UpdateTransformationRuleSchema,
  QueryExecutionSchema,
  CreateWarehouseTableSchema,
  CreateAuditLogSchema,
} from "../schemas/index.js";
import * as sourcesService from "../services/sources.js";
import * as pipelinesService from "../services/pipelines.js";
import * as warehouseService from "../services/warehouse.js";
import * as dashboardsService from "../services/dashboards.js";
import * as reportsService from "../services/reports.js";
import * as qualityService from "../services/quality.js";
import * as transformationsService from "../services/transformations.js";
import { z } from "zod";

const t = initTRPC.create();

export const router = t.router({
  // Data Sources
  sources: t.router({
    list: t.procedure
      .input(z.object({ isActive: z.boolean().optional() }).optional())
      .query(async ({ input }) => sourcesService.listDataSources(input)),

    create: t.procedure
      .input(CreateDataSourceSchema)
      .mutation(async ({ input }) =>
        sourcesService.createDataSource(input, "user-id")
      ),

    get: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input }) => sourcesService.getDataSource(input.id)),

    update: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          data: UpdateDataSourceSchema,
        })
      )
      .mutation(async ({ input }) =>
        sourcesService.updateDataSource(input.id, input.data, "user-id")
      ),

    delete: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        sourcesService.deleteDataSource(input.id, "user-id")
      ),

    testConnection: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        sourcesService.testDataSourceConnection(input.id, "user-id")
      ),
  }),

  // Pipelines
  pipelines: t.router({
    list: t.procedure
      .input(
        z
          .object({
            sourceId: z.string().uuid().optional(),
            status: z.string().optional(),
            isActive: z.boolean().optional(),
          })
          .optional()
      )
      .query(async ({ input }) => pipelinesService.listDataPipelines(input)),

    create: t.procedure
      .input(CreateDataPipelineSchema)
      .mutation(async ({ input }) =>
        pipelinesService.createDataPipeline(input, "user-id")
      ),

    get: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input }) => pipelinesService.getDataPipeline(input.id)),

    update: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          data: UpdateDataPipelineSchema,
        })
      )
      .mutation(async ({ input }) =>
        pipelinesService.updateDataPipeline(input.id, input.data, "user-id")
      ),

    delete: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        pipelinesService.deleteDataPipeline(input.id, "user-id")
      ),

    schedule: t.procedure
      .input(
        z.object({ id: z.string().uuid(), schedule: z.string() })
      )
      .mutation(async ({ input }) =>
        pipelinesService.schedulePipeline(input.id, input.schedule, "user-id")
      ),

    pause: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        pipelinesService.pausePipeline(input.id, "user-id")
      ),

    resume: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        pipelinesService.resumePipeline(input.id, "user-id")
      ),

    // Pipeline Runs
    runs: t.router({
      list: t.procedure
        .input(
          z.object({
            pipelineId: z.string().uuid(),
            status: z.string().optional(),
            limit: z.number().optional(),
          })
        )
        .query(async ({ input }) =>
          pipelinesService.listPipelineRuns(
            input.pipelineId,
            input
          )
        ),

      get: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ input }) => pipelinesService.getPipelineRun(input.id)),

      stats: t.procedure
        .input(z.object({ pipelineId: z.string().uuid() }))
        .query(async ({ input }) =>
          pipelinesService.getPipelineRunsStats(input.pipelineId)
        ),
    }),
  }),

  // Warehouse
  warehouse: t.router({
    tables: t.router({
      list: t.procedure
        .input(
          z
            .object({
              schema: z.string().optional(),
              isPublic: z.boolean().optional(),
            })
            .optional()
        )
        .query(async ({ input }) => warehouseService.listWarehouseTables(input)),

      create: t.procedure
        .input(CreateWarehouseTableSchema)
        .mutation(async ({ input }) =>
          warehouseService.createWarehouseTable(input, "user-id")
        ),

      get: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ input }) =>
          warehouseService.getWarehouseTable(input.id)
        ),

      update: t.procedure
        .input(
          z.object({
            id: z.string().uuid(),
            data: CreateWarehouseTableSchema.partial(),
          })
        )
        .mutation(async ({ input }) =>
          warehouseService.updateWarehouseTable(
            input.id,
            input.data,
            "user-id"
          )
        ),

      delete: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ input }) =>
          warehouseService.deleteWarehouseTable(input.id, "user-id")
        ),

      stats: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ input }) =>
          warehouseService.getTableStats(input.id)
        ),

      refreshStats: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ input }) =>
          warehouseService.refreshTableStats(input.id, "user-id")
        ),
    }),

    query: t.procedure
      .input(QueryExecutionSchema)
      .query(async ({ input }) =>
        warehouseService.executeQuery(input, "user-id")
      ),
  }),

  // Dashboards
  dashboards: t.router({
    list: t.procedure
      .input(
        z
          .object({
            ownerId: z.string().uuid().optional(),
            isPublic: z.boolean().optional(),
            limit: z.number().optional(),
          })
          .optional()
      )
      .query(async ({ input }) => dashboardsService.listDashboards(input)),

    create: t.procedure
      .input(CreateDashboardSchema)
      .mutation(async ({ input }) =>
        dashboardsService.createDashboard(input, "user-id")
      ),

    get: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input }) => dashboardsService.getDashboard(input.id)),

    update: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          data: UpdateDashboardSchema,
        })
      )
      .mutation(async ({ input }) =>
        dashboardsService.updateDashboard(input.id, input.data, "user-id")
      ),

    delete: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        dashboardsService.deleteDashboard(input.id, "user-id")
      ),

    share: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          userIds: z.array(z.string().uuid()),
        })
      )
      .mutation(async ({ input }) =>
        dashboardsService.shareDashboard(input.id, input.userIds, "user-id")
      ),

    unshare: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          userId: z.string().uuid(),
        })
      )
      .mutation(async ({ input }) =>
        dashboardsService.unshareDashboardFromUser(
          input.id,
          input.userId,
          "user-id"
        )
      ),

    // Widgets
    widgets: t.router({
      list: t.procedure
        .input(z.object({ dashboardId: z.string().uuid() }))
        .query(async ({ input }) =>
          dashboardsService.listWidgets(input.dashboardId)
        ),

      create: t.procedure
        .input(CreateDashboardWidgetSchema)
        .mutation(async ({ input }) =>
          dashboardsService.createWidget(input, "user-id")
        ),

      get: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ input }) => dashboardsService.getWidget(input.id)),

      update: t.procedure
        .input(
          z.object({
            id: z.string().uuid(),
            data: UpdateDashboardWidgetSchema,
          })
        )
        .mutation(async ({ input }) =>
          dashboardsService.updateWidget(input.id, input.data, "user-id")
        ),

      delete: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ input }) =>
          dashboardsService.deleteWidget(input.id, "user-id")
        ),
    }),
  }),

  // Reports
  reports: t.router({
    list: t.procedure
      .input(
        z
          .object({
            dashboardId: z.string().uuid().optional(),
            status: z.string().optional(),
            createdBy: z.string().uuid().optional(),
            limit: z.number().optional(),
          })
          .optional()
      )
      .query(async ({ input }) => reportsService.listReports(input)),

    create: t.procedure
      .input(CreateReportSchema)
      .mutation(async ({ input }) =>
        reportsService.createReport(input, "user-id")
      ),

    get: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input }) => reportsService.getReport(input.id)),

    update: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          data: UpdateReportSchema,
        })
      )
      .mutation(async ({ input }) =>
        reportsService.updateReport(input.id, input.data, "user-id")
      ),

    delete: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        reportsService.deleteReport(input.id, "user-id")
      ),

    generate: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        reportsService.generateReport(input.id, "user-id")
      ),

    // Report Schedules
    schedules: t.router({
      list: t.procedure
        .input(
          z
            .object({
              reportId: z.string().uuid().optional(),
              isActive: z.boolean().optional(),
            })
            .optional()
        )
        .query(async ({ input }) =>
          reportsService.listReportSchedules(input)
        ),

      create: t.procedure
        .input(CreateReportScheduleSchema)
        .mutation(async ({ input }) =>
          reportsService.createReportSchedule(input, "user-id")
        ),

      get: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .query(async ({ input }) =>
          reportsService.getReportSchedule(input.id)
        ),

      update: t.procedure
        .input(
          z.object({
            id: z.string().uuid(),
            data: UpdateReportScheduleSchema,
          })
        )
        .mutation(async ({ input }) =>
          reportsService.updateReportSchedule(
            input.id,
            input.data,
            "user-id"
          )
        ),

      delete: t.procedure
        .input(z.object({ id: z.string().uuid() }))
        .mutation(async ({ input }) =>
          reportsService.deleteReportSchedule(input.id, "user-id")
        ),
    }),
  }),

  // Data Quality
  quality: t.router({
    check: t.procedure
      .input(
        z.object({
          tableId: z.string().uuid(),
          metricType: z.enum([
            "null_count",
            "duplicate_count",
            "pattern_violation",
            "range_violation",
            "referential_integrity",
          ]),
          value: z.number(),
          threshold: z.number().optional(),
        })
      )
      .mutation(async ({ input }) =>
        qualityService.checkDataQuality(input, "user-id")
      ),

    getMetrics: t.procedure
      .input(
        z.object({
          tableId: z.string().uuid(),
          metricType: z.string().optional(),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input }) =>
        qualityService.getTableQualityMetrics(input.tableId, input)
      ),

    getScore: t.procedure
      .input(z.object({ tableId: z.string().uuid() }))
      .query(async ({ input }) =>
        qualityService.getTableQualityScore(input.tableId)
      ),

    getReport: t.procedure
      .input(z.object({ tableId: z.string().uuid() }))
      .query(async ({ input }) =>
        qualityService.getDataQualityReport(input.tableId)
      ),

    autoCheck: t.procedure
      .input(
        z.object({
          tableId: z.string().uuid(),
          nullThreshold: z.number().optional(),
          duplicateThreshold: z.number().optional(),
          patternThreshold: z.number().optional(),
          rangeThreshold: z.number().optional(),
        })
      )
      .mutation(async ({ input }) =>
        qualityService.autoCheckTableQuality(input, "user-id")
      ),
  }),

  // Transformations
  transformations: t.router({
    list: t.procedure
      .input(
        z
          .object({
            ruleType: z.string().optional(),
            isActive: z.boolean().optional(),
            limit: z.number().optional(),
          })
          .optional()
      )
      .query(async ({ input }) =>
        transformationsService.listTransformationRules(input)
      ),

    create: t.procedure
      .input(CreateTransformationRuleSchema)
      .mutation(async ({ input }) =>
        transformationsService.createTransformationRule(input, "user-id")
      ),

    get: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .query(async ({ input }) =>
        transformationsService.getTransformationRule(input.id)
      ),

    update: t.procedure
      .input(
        z.object({
          id: z.string().uuid(),
          data: UpdateTransformationRuleSchema,
        })
      )
      .mutation(async ({ input }) =>
        transformationsService.updateTransformationRule(
          input.id,
          input.data,
          "user-id"
        )
      ),

    delete: t.procedure
      .input(z.object({ id: z.string().uuid() }))
      .mutation(async ({ input }) =>
        transformationsService.deleteTransformationRule(input.id, "user-id")
      ),

    apply: t.procedure
      .input(
        z.object({
          ruleId: z.string().uuid(),
          data: z.array(z.record(z.any())),
        })
      )
      .mutation(async ({ input }) =>
        transformationsService.applyTransformationRule(
          input.ruleId,
          input.data,
          "user-id"
        )
      ),

    applyChain: t.procedure
      .input(
        z.object({
          ruleIds: z.array(z.string().uuid()),
          data: z.array(z.record(z.any())),
        })
      )
      .mutation(async ({ input }) =>
        transformationsService.applyRuleChain(
          input.ruleIds,
          input.data,
          "user-id"
        )
      ),
  }),

  // Health Check
  health: t.procedure.query(() => ({ status: "ok" })),
});

export type Router = typeof router;
