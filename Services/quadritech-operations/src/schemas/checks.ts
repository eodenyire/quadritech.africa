import { z } from "zod";

export const CreateCheckSchema = z.object({
  checkType: z.enum(["http", "database", "service", "disk", "memory"]),
  name: z.string().min(1).max(255),
  config: z.object({
    url: z.string().url().optional(),
    method: z.enum(["GET", "POST", "PUT", "DELETE"]).optional(),
    headers: z.record(z.string()).optional(),
    body: z.unknown().optional(),
    timeout: z.number().min(100).max(60000).optional(),
    expectedStatus: z.number().optional(),
    connectionString: z.string().optional(),
    query: z.string().optional(),
    service: z.string().optional(),
    path: z.string().optional(),
    threshold: z.number().optional(),
  }),
  intervalSeconds: z.number().min(10).max(86400).default(300),
});

export const UpdateCheckSchema = CreateCheckSchema.partial();

export const ListCheckResultsSchema = z.object({
  limit: z.number().min(1).max(1000).default(100),
  offset: z.number().min(0).default(0),
});

export type CreateCheck = z.infer<typeof CreateCheckSchema>;
export type UpdateCheck = z.infer<typeof UpdateCheckSchema>;
export type ListCheckResults = z.infer<typeof ListCheckResultsSchema>;
