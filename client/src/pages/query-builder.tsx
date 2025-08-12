import { useState, useEffect } from "react";
import { useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Download, HelpCircle, Bolt } from "lucide-react";
import StepSidebar from "@/components/step-sidebar";
import DataSourceStep from "@/components/data-source-step";
import ColumnSelectionStep from "@/components/column-selection-step";
import TransformationsStep from "@/components/transformations-step";
import PreviewExportStep from "@/components/preview-export-step";
import type { QueryProject, ConnectionConfig, Column, Transformation } from "@shared/schema";

export default function QueryBuilder() {
  const { id } = useParams<{ id?: string }>();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [projectData, setProjectData] = useState<Partial<QueryProject>>({
    name: "New Query Project",
    connectionType: "database",
    connectionConfig: {},
    selectedColumns: [],
    transformations: [],
  });

  const { data: project, isLoading } = useQuery({
    queryKey: ["/api/projects", id],
    enabled: !!id,
  });

  const createProjectMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("POST", "/api/projects", data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Project saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
    },
    onError: () => {
      toast({ title: "Failed to save project", variant: "destructive" });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const response = await apiRequest("PATCH", `/api/projects/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Project updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/projects", id] });
    },
    onError: () => {
      toast({ title: "Failed to update project", variant: "destructive" });
    },
  });

  const downloadQueryMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const response = await fetch(`/api/generate-query/${projectId}`, {
        method: 'POST',
        credentials: 'include',
      });
      
      if (!response.ok) {
        throw new Error('Failed to generate query');
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${projectData.name?.replace(/\s+/g, '_')}_query.py`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    onSuccess: () => {
      toast({ title: "Query downloaded successfully" });
    },
    onError: () => {
      toast({ title: "Failed to download query", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (project) {
      setProjectData(project);
    }
  }, [project]);

  const handleStepChange = (step: number) => {
    setCurrentStep(step);
  };

  const handleDataChange = (data: Partial<QueryProject>) => {
    setProjectData(prev => ({ ...prev, ...data }));
  };

  const handleSave = async () => {
    if (id) {
      updateProjectMutation.mutate({ id, data: projectData });
    } else {
      createProjectMutation.mutate(projectData);
    }
  };

  const handleDownload = () => {
    if (id) {
      downloadQueryMutation.mutate(id);
    } else {
      toast({ 
        title: "Please save the project first", 
        description: "You need to save your query before downloading",
        variant: "destructive" 
      });
    }
  };

  const getStepStats = () => {
    const tableCount = projectData.connectionConfig && 
      (projectData.connectionConfig as ConnectionConfig).tableName ? 1 : 0;
    const columnCount = (projectData.selectedColumns as Column[])?.filter(c => c.selected).length || 0;
    const operationCount = (projectData.transformations as Transformation[])?.length || 0;
    
    return { tableCount, columnCount, operationCount };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-inter">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Bolt className="text-white w-4 h-4" />
              </div>
              <h1 className="text-xl font-semibold text-gray-900">PySpark Query Builder</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="ghost" size="sm">
                <HelpCircle className="w-4 h-4" />
              </Button>
              <Button
                onClick={handleDownload}
                disabled={downloadQueryMutation.isPending}
                className="bg-primary text-white hover:bg-blue-700"
              >
                <Download className="w-4 h-4 mr-2" />
                {downloadQueryMutation.isPending ? "Generating..." : "Export Query"}
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-12 gap-8">
          {/* Sidebar */}
          <div className="col-span-3">
            <StepSidebar
              currentStep={currentStep}
              onStepChange={handleStepChange}
              stats={getStepStats()}
            />
          </div>

          {/* Main Content */}
          <div className="col-span-9">
            <Card className="p-8">
              {currentStep === 1 && (
                <DataSourceStep
                  data={projectData}
                  onChange={handleDataChange}
                  onNext={() => handleStepChange(2)}
                />
              )}
              {currentStep === 2 && (
                <ColumnSelectionStep
                  data={projectData}
                  onChange={handleDataChange}
                  onNext={() => handleStepChange(3)}
                  onPrevious={() => handleStepChange(1)}
                />
              )}
              {currentStep === 3 && (
                <TransformationsStep
                  data={projectData}
                  onChange={handleDataChange}
                  onNext={() => handleStepChange(4)}
                  onPrevious={() => handleStepChange(2)}
                />
              )}
              {currentStep === 4 && (
                <PreviewExportStep
                  data={projectData}
                  onPrevious={() => handleStepChange(3)}
                  onSave={handleSave}
                  onDownload={handleDownload}
                  isSaving={createProjectMutation.isPending || updateProjectMutation.isPending}
                  isDownloading={downloadQueryMutation.isPending}
                />
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
