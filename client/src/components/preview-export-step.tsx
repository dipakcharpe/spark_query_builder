import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import QueryPreview from "./query-preview";
import { ArrowLeft, Save, Download, CheckCircle } from "lucide-react";
import type { QueryProject, Column, Transformation } from "@shared/schema";

interface PreviewExportStepProps {
  data: Partial<QueryProject>;
  onPrevious: () => void;
  onSave: () => void;
  onDownload: () => void;
  isSaving: boolean;
  isDownloading: boolean;
}

export default function PreviewExportStep({ 
  data, 
  onPrevious, 
  onSave, 
  onDownload, 
  isSaving, 
  isDownloading 
}: PreviewExportStepProps) {
  const selectedColumns = (data.selectedColumns as Column[]) || [];
  const transformations = (data.transformations as Transformation[]) || [];
  const selectedColumnCount = selectedColumns.filter(col => col.selected).length;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Preview & Export</h2>
        <p className="text-gray-600">Review your query configuration and download the generated PySpark code</p>
      </div>

      {/* Configuration Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Data Source</h3>
              <p className="text-sm text-gray-500">Connection configured</p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Type:</span>
              <Badge variant="outline">{data.connectionType}</Badge>
            </div>
            {data.connectionType === 'database' && (
              <>
                <div className="flex justify-between">
                  <span className="text-gray-600">Database:</span>
                  <span className="font-medium">{(data.connectionConfig as any)?.database}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Table:</span>
                  <span className="font-medium">{(data.connectionConfig as any)?.tableName}</span>
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Columns</h3>
              <p className="text-sm text-gray-500">{selectedColumnCount} selected</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {selectedColumns
              .filter(col => col.selected)
              .slice(0, 3)
              .map(col => (
                <Badge key={col.name} variant="secondary" className="text-xs">
                  {col.alias || col.name}
                </Badge>
              ))}
            {selectedColumnCount > 3 && (
              <Badge variant="secondary" className="text-xs">
                +{selectedColumnCount - 3} more
              </Badge>
            )}
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-medium text-gray-900">Transformations</h3>
              <p className="text-sm text-gray-500">{transformations.length} operations</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {transformations.slice(0, 2).map((transform, index) => (
              <Badge key={transform.id} variant="secondary" className="text-xs">
                {transform.type}
              </Badge>
            ))}
            {transformations.length > 2 && (
              <Badge variant="secondary" className="text-xs">
                +{transformations.length - 2} more
              </Badge>
            )}
          </div>
        </Card>
      </div>

      {/* Query Preview */}
      <QueryPreview data={data} />

      {/* Export Options */}
      <Card className="p-6 mt-8">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Export Options</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
            <div>
              <h4 className="font-medium text-gray-900">PySpark Script</h4>
              <p className="text-sm text-gray-500">
                Download a complete Python script with your PySpark query
              </p>
            </div>
            <Button
              onClick={onDownload}
              disabled={isDownloading}
              className="bg-primary text-white hover:bg-blue-700"
            >
              <Download className="w-4 h-4 mr-2" />
              {isDownloading ? "Generating..." : "Download .py"}
            </Button>
          </div>
          
          <div className="flex items-center justify-between p-4 border border-gray-200 rounded-lg opacity-50">
            <div>
              <h4 className="font-medium text-gray-900">Jupyter Notebook</h4>
              <p className="text-sm text-gray-500">
                Export as a Jupyter notebook with documentation (Coming soon)
              </p>
            </div>
            <Button disabled variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Download .ipynb
            </Button>
          </div>
        </div>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
        <Button variant="ghost" onClick={onPrevious}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        <div className="flex space-x-4">
          <Button
            onClick={onSave}
            disabled={isSaving}
            variant="outline"
          >
            <Save className="w-4 h-4 mr-2" />
            {isSaving ? "Saving..." : "Save Project"}
          </Button>
          <Button
            onClick={onDownload}
            disabled={isDownloading}
            className="bg-success text-white hover:bg-green-600"
          >
            <Download className="w-4 h-4 mr-2" />
            {isDownloading ? "Generating..." : "Download Query"}
          </Button>
        </div>
      </div>
    </div>
  );
}
