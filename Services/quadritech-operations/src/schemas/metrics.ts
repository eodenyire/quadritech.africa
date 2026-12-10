import { z } from "zod";

export const QueryMetricsSchema = z.object({
  metricName: z.string().min(1),
  startTime: z.number().int(),
  endTime: z.number().int(),
  sourceService: z.string().optional(),
  limit: z.number().min(1).max(10000).default(1000),
});

export const RecordMetricSchema = z.object({
  metricName: z.string().min(1).max(255),
  value: z.number(),
  unit: z.string().optional(),
  sourceService: z.string().optional(),
  tags: z.record(z.string()).optional(),
  timestamp: z.number().int().optional(),
});

export type QueryMetrics = z.infer<typeof QueryMetricsSchema>;
export type RecordMetric = z.infer<typeof RecordMetricSchema>;
