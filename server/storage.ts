import { type QueryProject, type InsertQueryProject } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getQueryProject(id: string): Promise<QueryProject | undefined>;
  createQueryProject(project: InsertQueryProject): Promise<QueryProject>;
  updateQueryProject(id: string, project: Partial<QueryProject>): Promise<QueryProject | undefined>;
  deleteQueryProject(id: string): Promise<boolean>;
  getAllQueryProjects(): Promise<QueryProject[]>;
}

export class MemStorage implements IStorage {
  private queryProjects: Map<string, QueryProject>;

  constructor() {
    this.queryProjects = new Map();
  }

  async getQueryProject(id: string): Promise<QueryProject | undefined> {
    return this.queryProjects.get(id);
  }

  async createQueryProject(insertProject: InsertQueryProject): Promise<QueryProject> {
    const id = randomUUID();
    const project: QueryProject = {
      ...insertProject,
      id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.queryProjects.set(id, project);
    return project;
  }

  async updateQueryProject(id: string, updates: Partial<QueryProject>): Promise<QueryProject | undefined> {
    const existingProject = this.queryProjects.get(id);
    if (!existingProject) {
      return undefined;
    }

    const updatedProject: QueryProject = {
      ...existingProject,
      ...updates,
      updatedAt: new Date(),
    };
    
    this.queryProjects.set(id, updatedProject);
    return updatedProject;
  }

  async deleteQueryProject(id: string): Promise<boolean> {
    return this.queryProjects.delete(id);
  }

  async getAllQueryProjects(): Promise<QueryProject[]> {
    return Array.from(this.queryProjects.values());
  }
}

export const storage = new MemStorage();
