import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Database, FileText, Cloud, ArrowRight, Plug, Upload, X, CheckCircle } from "lucide-react";
import type { QueryProject, ConnectionConfig } from "@shared/schema";

interface DataSourceStepProps {
  data: Partial<QueryProject>;
  onChange: (data: Partial<QueryProject>) => void;
  onNext: () => void;
}

const connectionSchema = z.object({
  connectionType: z.enum(["database", "file", "cloud"]),
  dbType: z.string().optional(),
  host: z.string().optional(),
  port: z.coerce.number().optional(),
  database: z.string().optional(),
  schema: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
  tableName: z.string().optional(),
  filePath: z.string().optional(),
});

type ConnectionFormData = z.infer<typeof connectionSchema>;

export default function DataSourceStep({ data, onChange, onNext }: DataSourceStepProps) {
  const { toast } = useToast();
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const form = useForm<ConnectionFormData>({
    resolver: zodResolver(connectionSchema),
    defaultValues: {
      connectionType: (data.connectionType as any) || "database",
      ...(data.connectionConfig as ConnectionConfig),
    },
  });

  const testConnectionMutation = useMutation({
    mutationFn: async (config: ConnectionConfig) => {
      const response = await apiRequest("POST", "/api/test-connection", { connectionConfig: config });
      return response.json();
    },
    onSuccess: (result) => {
      if (result.success) {
        setConnectionStatus('success');
        toast({ title: "Connection successful", description: `Found ${result.tableCount} tables` });
      } else {
        setConnectionStatus('error');
        toast({ title: "Connection failed", description: result.message, variant: "destructive" });
      }
    },
    onError: () => {
      setConnectionStatus('error');
      toast({ title: "Connection test failed", variant: "destructive" });
    },
  });

  const connectionType = form.watch("connectionType");

  const handleTestConnection = () => {
    const formData = form.getValues();
    setConnectionStatus('testing');
    testConnectionMutation.mutate(formData);
  };

  const processFile = async (file: File) => {
    const allowedTypes = ['text/csv', 'application/json'];
    const allowedExtensions = ['.csv', '.json', '.parquet'];
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();

    if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExtension)) {
      toast({
        title: "Invalid file type",
        description: "Please upload a CSV, JSON, or Parquet file",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/upload-file', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Upload failed');
      }

      const result = await response.json();
      setUploadedFile(file);
      form.setValue('filePath', result.filePath);
      
      toast({
        title: "File uploaded successfully",
        description: `${file.name} has been uploaded and is ready to use`
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload file. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    await processFile(file);
  };

  const handleRemoveFile = () => {
    setUploadedFile(null);
    form.setValue('filePath', '');
    // Reset file input
    const fileInput = document.getElementById('fileUpload') as HTMLInputElement;
    if (fileInput) fileInput.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      const file = files[0];
      // Process the dropped file directly
      processFile(file);
    }
  };

  const handleNext = () => {
    const formData = form.getValues();
    onChange({
      connectionType: formData.connectionType,
      connectionConfig: formData,
    });
    onNext();
  };

  const isFormValid = () => {
    const formData = form.getValues();
    if (formData.connectionType === 'database') {
      return formData.host && formData.database && formData.username && formData.tableName;
    }
    if (formData.connectionType === 'file') {
      return formData.filePath || uploadedFile;
    }
    return true;
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Configure Data Source</h2>
        <p className="text-gray-600">Connect to your database or specify data source details</p>
      </div>

      {/* Connection Type Selection */}
      <div className="mb-8">
        <Label className="text-sm font-medium text-gray-900 mb-4 block">Connection Type</Label>
        <RadioGroup
          value={connectionType}
          onValueChange={(value) => form.setValue("connectionType", value as any)}
          className="grid grid-cols-3 gap-4"
        >
          <div className="relative">
            <RadioGroupItem value="database" id="database" className="peer sr-only" />
            <Label
              htmlFor="database"
              className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary transition-colors peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-blue-50"
            >
              <Database className="w-8 h-8 text-gray-400 mb-3 peer-data-[state=checked]:text-primary" />
              <span className="font-medium text-gray-900">Database</span>
              <span className="text-sm text-gray-500 text-center mt-1">Connect to SQL database</span>
            </Label>
          </div>
          <div className="relative">
            <RadioGroupItem value="file" id="file" className="peer sr-only" />
            <Label
              htmlFor="file"
              className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary transition-colors peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-blue-50"
            >
              <FileText className="w-8 h-8 text-gray-400 mb-3" />
              <span className="font-medium text-gray-900">File</span>
              <span className="text-sm text-gray-500 text-center mt-1">Upload CSV/Parquet file</span>
            </Label>
          </div>
          <div className="relative">
            <RadioGroupItem value="cloud" id="cloud" className="peer sr-only" />
            <Label
              htmlFor="cloud"
              className="flex flex-col items-center p-6 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary transition-colors peer-data-[state=checked]:border-primary peer-data-[state=checked]:bg-blue-50"
            >
              <Cloud className="w-8 h-8 text-gray-400 mb-3" />
              <span className="font-medium text-gray-900">Cloud Storage</span>
              <span className="text-sm text-gray-500 text-center mt-1">S3, Azure, GCS</span>
            </Label>
          </div>
        </RadioGroup>
      </div>

      {/* Database Connection Form */}
      {connectionType === "database" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label htmlFor="dbType">Database Type</Label>
              <Select value={form.watch("dbType")} onValueChange={(value) => form.setValue("dbType", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select database type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="postgresql">PostgreSQL</SelectItem>
                  <SelectItem value="mysql">MySQL</SelectItem>
                  <SelectItem value="oracle">Oracle</SelectItem>
                  <SelectItem value="sqlserver">SQL Server</SelectItem>
                  <SelectItem value="snowflake">Snowflake</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="host">Host</Label>
              <Input
                id="host"
                placeholder="localhost"
                {...form.register("host")}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6">
            <div>
              <Label htmlFor="port">Port</Label>
              <Input
                id="port"
                type="number"
                placeholder="5432"
                {...form.register("port")}
              />
            </div>
            <div>
              <Label htmlFor="database">Database</Label>
              <Input
                id="database"
                placeholder="my_database"
                {...form.register("database")}
              />
            </div>
            <div>
              <Label htmlFor="schema">Schema (Optional)</Label>
              <Input
                id="schema"
                placeholder="public"
                {...form.register("schema")}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                placeholder="username"
                {...form.register("username")}
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                {...form.register("password")}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="tableName">Table Name</Label>
            <Input
              id="tableName"
              placeholder="Enter table name"
              {...form.register("tableName")}
            />
          </div>

          {/* Test Connection */}
          <Card className="p-4 bg-gray-50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  connectionStatus === 'success' ? 'bg-green-100' :
                  connectionStatus === 'error' ? 'bg-red-100' :
                  'bg-yellow-100'
                }`}>
                  <Plug className={`w-4 h-4 ${
                    connectionStatus === 'success' ? 'text-green-600' :
                    connectionStatus === 'error' ? 'text-red-600' :
                    'text-yellow-600'
                  }`} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">Connection Status</p>
                  <p className="text-sm text-gray-600">
                    {connectionStatus === 'success' ? 'Connected successfully' :
                     connectionStatus === 'error' ? 'Connection failed' :
                     'Test your connection before proceeding'}
                  </p>
                </div>
              </div>
              <Button
                onClick={handleTestConnection}
                disabled={testConnectionMutation.isPending}
                variant="secondary"
                className="bg-accent text-white hover:bg-orange-600"
              >
                <Plug className="w-4 h-4 mr-2" />
                {testConnectionMutation.isPending ? "Testing..." : "Test Connection"}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* File Upload Form */}
      {connectionType === "file" && (
        <div className="space-y-6">
          <div>
            <Label className="text-sm font-medium text-gray-900 mb-4 block">Upload Data File</Label>
            
            {!uploadedFile ? (
              <div 
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                  isDragging 
                    ? 'border-primary bg-blue-50' 
                    : 'border-gray-300 hover:border-primary'
                }`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
              >
                <Upload className={`mx-auto h-12 w-12 mb-4 ${isDragging ? 'text-primary' : 'text-gray-400'}`} />
                <div className="space-y-2">
                  <h3 className="text-lg font-medium text-gray-900">
                    {isDragging ? 'Drop your file here' : 'Upload your data file'}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {isDragging ? 'Release to upload' : 'Drag and drop or click to browse'}
                  </p>
                </div>
                <input
                  id="fileUpload"
                  type="file"
                  accept=".csv,.json,.parquet"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4"
                  onClick={() => document.getElementById('fileUpload')?.click()}
                  disabled={isUploading}
                >
                  <Upload className="w-4 h-4 mr-2" />
                  {isUploading ? "Uploading..." : "Choose File"}
                </Button>
                <p className="mt-2 text-xs text-gray-500">
                  Supported formats: CSV, JSON, Parquet (max 10MB)
                </p>
              </div>
            ) : (
              <Card className="p-4 bg-green-50 border-green-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <h3 className="font-medium text-gray-900">{uploadedFile.name}</h3>
                      <p className="text-sm text-gray-600">
                        {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB • Uploaded successfully
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveFile}
                    className="text-gray-500 hover:text-red-600"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            )}
          </div>

          {/* Alternative: Manual file path input */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-gray-300" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="bg-white px-2 text-gray-500">Or enter file path manually</span>
            </div>
          </div>

          <div>
            <Label htmlFor="filePath">File Path (Optional)</Label>
            <Input
              id="filePath"
              placeholder="/path/to/your/file.csv"
              {...form.register("filePath")}
              disabled={!!uploadedFile}
            />
            <p className="mt-2 text-sm text-gray-500">
              Use this if your file is already on the server or in cloud storage
            </p>
          </div>
        </div>
      )}

      {/* Cloud Storage Form */}
      {connectionType === "cloud" && (
        <div>
          <p className="text-gray-500">Cloud storage configuration coming soon...</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
        <Button variant="ghost" disabled>
          Previous
        </Button>
        <Button
          onClick={handleNext}
          disabled={!isFormValid()}
          className="bg-primary text-white hover:bg-blue-700"
        >
          Continue to Column Selection
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
