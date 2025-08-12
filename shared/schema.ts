import { sql } from "drizzle-orm";
import { pgTable, text, varchar, jsonb, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const queryProjects = pgTable("query_projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  connectionType: text("connection_type").notNull(),
  connectionConfig: jsonb("connection_config").notNull(),
  selectedColumns: jsonb("selected_columns").notNull().default('[]'),
  transformations: jsonb("transformations").notNull().default('[]'),
  generatedQuery: text("generated_query"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertQueryProjectSchema = createInsertSchema(queryProjects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertQueryProject = z.infer<typeof insertQueryProjectSchema>;
export type QueryProject = typeof queryProjects.$inferSelect;

// Data source schemas
export const connectionConfigSchema = z.object({
  dbType: z.string().optional(),
  host: z.string().optional(),
  port: z.number().optional(),
  database: z.string().optional(),
  schema: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  tableName: z.string().optional(),
  filePath: z.string().optional(),
  cloudConfig: z.record(z.any()).optional(),
});

export const columnSchema = z.object({
  name: z.string(),
  type: z.string(),
  selected: z.boolean().default(false),
  alias: z.string().optional(),
});

export const transformationSchema = z.object({
  id: z.string(),
  type: z.enum(['filter', 'select', 'join', 'groupBy', 'orderBy', 'aggregate']),
  config: z.record(z.any()),
  order: z.number(),
});

export type ConnectionConfig = z.infer<typeof connectionConfigSchema>;
export type Column = z.infer<typeof columnSchema>;
export type Transformation = z.infer<typeof transformationSchema>;
