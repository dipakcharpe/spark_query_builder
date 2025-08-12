import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertQueryProjectSchema } from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['text/csv', 'application/json'];
    const allowedExtensions = ['.csv', '.json', '.parquet'];
    const fileExtension = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(file.mimetype) || allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only CSV, JSON, and Parquet files are allowed.'));
    }
  },
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all query projects
  app.get("/api/projects", async (req, res) => {
    try {
      const projects = await storage.getAllQueryProjects();
      res.json(projects);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  // Get single query project
  app.get("/api/projects/:id", async (req, res) => {
    try {
      const project = await storage.getQueryProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Create new query project
  app.post("/api/projects", async (req, res) => {
    try {
      const validatedData = insertQueryProjectSchema.parse(req.body);
      const project = await storage.createQueryProject(validatedData);
      res.status(201).json(project);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid project data", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  // Update query project
  app.patch("/api/projects/:id", async (req, res) => {
    try {
      const updates = req.body;
      const project = await storage.updateQueryProject(req.params.id, updates);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  // Delete query project
  app.delete("/api/projects/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteQueryProject(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json({ message: "Project deleted successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  // Test database connection
  app.post("/api/test-connection", async (req, res) => {
    try {
      const { connectionConfig } = req.body;
      // In a real implementation, this would test the actual connection
      // For now, we'll simulate a connection test
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate network delay
      
      const isValid = connectionConfig.host && connectionConfig.database && connectionConfig.username;
      
      if (isValid) {
        res.json({ 
          success: true, 
          message: "Connection successful",
          tableCount: Math.floor(Math.random() * 20) + 5 // Mock table count
        });
      } else {
        res.json({ 
          success: false, 
          message: "Connection failed: Missing required fields" 
        });
      }
    } catch (error) {
      res.status(500).json({ message: "Connection test failed" });
    }
  });

  // Get table schema/columns
  app.post("/api/table-schema", async (req, res) => {
    try {
      const { connectionConfig, tableName } = req.body;
      
      // If it's a file connection, analyze the uploaded file
      if (connectionConfig.filePath && fs.existsSync(connectionConfig.filePath)) {
        const fileExtension = path.extname(connectionConfig.filePath).toLowerCase();
        let columns: Array<{name: string, type: string, selected: boolean}> = [];

        if (fileExtension === '.csv') {
          const fileContent = fs.readFileSync(connectionConfig.filePath, 'utf-8');
          const lines = fileContent.split('\n').filter(line => line.trim());
          
          if (lines.length > 0) {
            const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
            const sampleRow = lines.length > 1 ? lines[1].split(',').map(v => v.trim().replace(/"/g, '')) : [];
            
            columns = headers.map((header, index) => {
              const sampleValue = sampleRow[index] || '';
              let type = 'string';
              
              // Simple type inference
              if (!isNaN(Number(sampleValue)) && sampleValue !== '') {
                type = sampleValue.includes('.') ? 'double' : 'integer';
              } else if (sampleValue.toLowerCase() === 'true' || sampleValue.toLowerCase() === 'false') {
                type = 'boolean';
              } else if (new Date(sampleValue).toString() !== 'Invalid Date' && sampleValue.includes('-')) {
                type = 'timestamp';
              }
              
              return {
                name: header,
                type: type,
                selected: false
              };
            });
          }
        } else if (fileExtension === '.json') {
          const fileContent = fs.readFileSync(connectionConfig.filePath, 'utf-8');
          const jsonData = JSON.parse(fileContent);
          
          // Handle both array of objects and single object
          const sampleObject = Array.isArray(jsonData) ? jsonData[0] : jsonData;
          
          if (sampleObject && typeof sampleObject === 'object') {
            columns = Object.keys(sampleObject).map(key => {
              const value = sampleObject[key];
              let type = 'string';
              
              if (typeof value === 'number') {
                type = Number.isInteger(value) ? 'integer' : 'double';
              } else if (typeof value === 'boolean') {
                type = 'boolean';
              } else if (value instanceof Date || (typeof value === 'string' && new Date(value).toString() !== 'Invalid Date')) {
                type = 'timestamp';
              }
              
              return {
                name: key,
                type: type,
                selected: false
              };
            });
          }
        }
        
        return res.json({ columns });
      }
      
      // Mock table schema for database connections - in real implementation, this would query the actual database
      const mockColumns = [
        { name: 'id', type: 'integer', selected: false },
        { name: 'user_name', type: 'string', selected: false },
        { name: 'email', type: 'string', selected: false },
        { name: 'created_at', type: 'timestamp', selected: false },
        { name: 'updated_at', type: 'timestamp', selected: false },
        { name: 'age', type: 'integer', selected: false },
        { name: 'status', type: 'string', selected: false },
      ];

      res.json({ columns: mockColumns });
    } catch (error) {
      console.error('Schema analysis error:', error);
      res.status(500).json({ message: "Failed to fetch table schema" });
    }
  });

  // File upload endpoint
  app.post("/api/upload-file", upload.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "No file uploaded" });
      }

      // Rename file with original extension
      const originalExtension = path.extname(req.file.originalname);
      const newFilename = req.file.filename + originalExtension;
      const newFilePath = path.join(uploadDir, newFilename);
      
      fs.renameSync(req.file.path, newFilePath);

      // Read first few lines to validate file format
      let fileInfo = {};
      if (originalExtension === '.csv') {
        const fileContent = fs.readFileSync(newFilePath, 'utf-8');
        const lines = fileContent.split('\n').slice(0, 5);
        fileInfo = {
          format: 'CSV',
          preview: lines,
          hasHeader: lines.length > 0 && lines[0].includes(','),
        };
      } else if (originalExtension === '.json') {
        try {
          const fileContent = fs.readFileSync(newFilePath, 'utf-8');
          JSON.parse(fileContent); // Validate JSON
          fileInfo = { format: 'JSON', valid: true };
        } catch (error) {
          fs.unlinkSync(newFilePath); // Clean up invalid file
          return res.status(400).json({ message: "Invalid JSON file" });
        }
      }

      res.json({ 
        filePath: newFilePath,
        originalName: req.file.originalname,
        size: req.file.size,
        mimeType: req.file.mimetype,
        fileInfo
      });
    } catch (error) {
      console.error('Upload error:', error);
      res.status(500).json({ message: "File upload failed" });
    }
  });

  // Generate and download PySpark query
  app.post("/api/generate-query/:id", async (req, res) => {
    try {
      const project = await storage.getQueryProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      // Generate PySpark query based on project configuration
      const query = generatePySparkQuery(project);
      
      // Update project with generated query
      await storage.updateQueryProject(req.params.id, { generatedQuery: query });

      res.setHeader('Content-Type', 'application/x-python');
      res.setHeader('Content-Disposition', `attachment; filename="${project.name}_query.py"`);
      res.send(query);
    } catch (error) {
      res.status(500).json({ message: "Failed to generate query" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

function generatePySparkQuery(project: any): string {
  const { connectionConfig, selectedColumns, transformations } = project;
  
  let query = `# Generated PySpark Query for ${project.name}
from pyspark.sql import SparkSession
from pyspark.sql.functions import *

# Initialize Spark Session
spark = SparkSession.builder.appName("${project.name}").getOrCreate()

`;

  // Add data source reading logic
  if (project.connectionType === 'database') {
    query += `# Read data from database
df = spark.read.format("jdbc") \\
    .option("url", "jdbc:${connectionConfig.dbType}://${connectionConfig.host}:${connectionConfig.port}/${connectionConfig.database}") \\
    .option("dbtable", "${connectionConfig.tableName}") \\
    .option("user", "${connectionConfig.username}") \\
    .option("password", "${connectionConfig.password}") \\
    .load()

`;
  } else if (project.connectionType === 'file') {
    query += `# Read data from file
df = spark.read.option("header", "true").csv("${connectionConfig.filePath}")

`;
  }

  // Add column selection
  if (selectedColumns && selectedColumns.length > 0) {
    const columns = selectedColumns
      .filter((col: any) => col.selected)
      .map((col: any) => col.alias ? `col("${col.name}").alias("${col.alias}")` : `"${col.name}"`)
      .join(', ');
    
    query += `# Select specific columns
df = df.select(${columns})

`;
  }

  // Add transformations
  if (transformations && transformations.length > 0) {
    query += `# Apply transformations
`;
    transformations.forEach((transform: any) => {
      switch (transform.type) {
        case 'filter':
          query += `df = df.filter(${transform.config.condition})
`;
          break;
        case 'groupBy':
          query += `df = df.groupBy(${transform.config.columns.map((c: string) => `"${c}"`).join(', ')}).agg(${transform.config.aggregations.join(', ')})
`;
          break;
        case 'orderBy':
          query += `df = df.orderBy(${transform.config.columns.map((c: string) => `"${c}"`).join(', ')})
`;
          break;
      }
    });
    query += '\n';
  }

  query += `# Show results
df.show()

# Save results (uncomment as needed)
# df.write.mode("overwrite").parquet("output_path")

# Stop Spark session
spark.stop()
`;

  return query;
}
