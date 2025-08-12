import type { QueryProject, Column, Transformation, ConnectionConfig } from "@shared/schema";

export function generatePySparkQuery(data: Partial<QueryProject>): string {
  const { connectionType, connectionConfig, selectedColumns, transformations } = data;
  const config = connectionConfig as ConnectionConfig;
  const columns = selectedColumns as Column[] || [];
  const transforms = transformations as Transformation[] || [];
  
  let query = `# Generated PySpark Query for ${data.name || 'Data Processing'}
from pyspark.sql import SparkSession
from pyspark.sql.functions import *

# Initialize Spark Session
spark = SparkSession.builder.appName("${data.name || 'DataProcessing'}").getOrCreate()

`;

  // Add data source reading logic
  if (connectionType === 'database') {
    const dbTypeMap: Record<string, string> = {
      postgresql: 'postgresql',
      mysql: 'mysql',
      oracle: 'oracle',
      sqlserver: 'sqlserver',
      snowflake: 'snowflake'
    };
    
    const jdbcUrl = `jdbc:${dbTypeMap[config.dbType || 'postgresql']}://${config.host}:${config.port}/${config.database}`;
    
    query += `# Read data from database
df = spark.read.format("jdbc") \\
    .option("url", "${jdbcUrl}") \\
    .option("dbtable", "${config.tableName}") \\
    .option("user", "${config.username}") \\
    .option("password", "${config.password}")`;
    
    if (config.schema) {
      query += ` \\
    .option("currentSchema", "${config.schema}")`;
    }
    
    query += ` \\
    .load()

`;
  } else if (connectionType === 'file') {
    const fileExtension = config.filePath?.split('.').pop()?.toLowerCase();
    
    switch (fileExtension) {
      case 'csv':
        query += `# Read data from CSV file
df = spark.read.option("header", "true").option("inferSchema", "true").csv("${config.filePath}")

`;
        break;
      case 'parquet':
        query += `# Read data from Parquet file
df = spark.read.parquet("${config.filePath}")

`;
        break;
      case 'json':
        query += `# Read data from JSON file
df = spark.read.json("${config.filePath}")

`;
        break;
      default:
        query += `# Read data from file
df = spark.read.option("header", "true").option("inferSchema", "true").csv("${config.filePath}")

`;
    }
  } else if (connectionType === 'cloud') {
    query += `# Read data from cloud storage
# Configure your cloud storage credentials and path
df = spark.read.option("header", "true").option("inferSchema", "true").csv("s3a://your-bucket/path/to/file.csv")

`;
  }

  // Add initial data exploration
  query += `# Display basic information about the dataset
print("Dataset shape:", df.count(), "x", len(df.columns))
print("Column names:", df.columns)
df.printSchema()

`;

  // Add column selection
  const selectedCols = columns.filter(col => col.selected);
  if (selectedCols.length > 0 && selectedCols.length < columns.length) {
    const columnSelections = selectedCols.map(col => {
      if (col.alias && col.alias !== col.name) {
        return `col("${col.name}").alias("${col.alias}")`;
      }
      return `"${col.name}"`;
    }).join(', ');
    
    query += `# Select specific columns
df = df.select(${columnSelections})

`;
  } else if (selectedCols.some(col => col.alias && col.alias !== col.name)) {
    // Only add select if there are aliases
    const columnSelections = selectedCols.map(col => {
      if (col.alias && col.alias !== col.name) {
        return `col("${col.name}").alias("${col.alias}")`;
      }
      return `"${col.name}"`;
    }).join(', ');
    
    query += `# Apply column aliases
df = df.select(${columnSelections})

`;
  }

  // Add transformations
  if (transforms.length > 0) {
    query += `# Apply transformations
`;
    
    // Sort transformations by order
    const sortedTransforms = [...transforms].sort((a, b) => a.order - b.order);
    
    sortedTransforms.forEach((transform, index) => {
      switch (transform.type) {
        case 'filter':
          if (transform.config.condition) {
            query += `# Filter ${index + 1}: Apply condition
df = df.filter(${transform.config.condition})

`;
          }
          break;
          
        case 'groupBy':
          if (transform.config.columns && transform.config.aggregation && transform.config.aggregationColumn) {
            const groupCols = Array.isArray(transform.config.columns) ? 
              transform.config.columns.map(c => `"${c}"`).join(', ') : 
              `"${transform.config.columns}"`;
            
            let aggFunction = '';
            switch (transform.config.aggregation) {
              case 'count':
                aggFunction = 'count("*").alias("count")';
                break;
              case 'sum':
                aggFunction = `sum("${transform.config.aggregationColumn}").alias("sum_${transform.config.aggregationColumn}")`;
                break;
              case 'avg':
                aggFunction = `avg("${transform.config.aggregationColumn}").alias("avg_${transform.config.aggregationColumn}")`;
                break;
              case 'min':
                aggFunction = `min("${transform.config.aggregationColumn}").alias("min_${transform.config.aggregationColumn}")`;
                break;
              case 'max':
                aggFunction = `max("${transform.config.aggregationColumn}").alias("max_${transform.config.aggregationColumn}")`;
                break;
            }
            
            query += `# Group By ${index + 1}: Group and aggregate
df = df.groupBy(${groupCols}).agg(${aggFunction})

`;
          }
          break;
          
        case 'orderBy':
          if (transform.config.column) {
            const sortDirection = transform.config.order === 'desc' ? '.desc()' : '.asc()';
            query += `# Order By ${index + 1}: Sort results
df = df.orderBy(col("${transform.config.column}")${sortDirection})

`;
          }
          break;
      }
    });
  }

  // Add results display and export options
  query += `# Display results
print("Final dataset shape:", df.count(), "x", len(df.columns))
df.show(20, truncate=False)

# Optional: Save results to file
# Uncomment and modify the path as needed
# df.write.mode("overwrite").option("header", "true").csv("output/results.csv")
# df.write.mode("overwrite").parquet("output/results.parquet")

# Optional: Create a temporary view for SQL queries
df.createOrReplaceTempView("results")
# spark.sql("SELECT * FROM results LIMIT 10").show()

# Stop Spark session
spark.stop()
`;

  return query;
}
