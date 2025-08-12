import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, ArrowRight, Search, Database } from "lucide-react";
import type { QueryProject, Column } from "@shared/schema";

interface ColumnSelectionStepProps {
  data: Partial<QueryProject>;
  onChange: (data: Partial<QueryProject>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

export default function ColumnSelectionStep({ data, onChange, onNext, onPrevious }: ColumnSelectionStepProps) {
  const { toast } = useToast();
  const [availableColumns, setAvailableColumns] = useState<Column[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const fetchColumnsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/table-schema", {
        connectionConfig: data.connectionConfig,
        tableName: (data.connectionConfig as any)?.tableName,
      });
      return response.json();
    },
    onSuccess: (result) => {
      setAvailableColumns(result.columns);
      // Initialize selected columns with existing data
      const existingSelected = (data.selectedColumns as Column[]) || [];
      const updatedColumns = result.columns.map((col: Column) => ({
        ...col,
        selected: existingSelected.some(selected => selected.name === col.name),
        alias: existingSelected.find(selected => selected.name === col.name)?.alias || "",
      }));
      setAvailableColumns(updatedColumns);
    },
    onError: () => {
      toast({ title: "Failed to fetch table columns", variant: "destructive" });
    },
  });

  useEffect(() => {
    if (data.connectionConfig && (data.connectionConfig as any).tableName) {
      setIsLoading(true);
      fetchColumnsMutation.mutate();
    }
  }, []);

  useEffect(() => {
    setIsLoading(fetchColumnsMutation.isPending);
  }, [fetchColumnsMutation.isPending]);

  const handleColumnToggle = (columnName: string, checked: boolean) => {
    const updatedColumns = availableColumns.map(col =>
      col.name === columnName ? { ...col, selected: checked } : col
    );
    setAvailableColumns(updatedColumns);
    
    const selectedColumns = updatedColumns.filter(col => col.selected);
    onChange({ selectedColumns });
  };

  const handleAliasChange = (columnName: string, alias: string) => {
    const updatedColumns = availableColumns.map(col =>
      col.name === columnName ? { ...col, alias } : col
    );
    setAvailableColumns(updatedColumns);
    
    const selectedColumns = updatedColumns.filter(col => col.selected);
    onChange({ selectedColumns });
  };

  const handleSelectAll = () => {
    const allSelected = availableColumns.every(col => col.selected);
    const updatedColumns = availableColumns.map(col => ({ ...col, selected: !allSelected }));
    setAvailableColumns(updatedColumns);
    
    const selectedColumns = updatedColumns.filter(col => col.selected);
    onChange({ selectedColumns });
  };

  const filteredColumns = availableColumns.filter(col =>
    col.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    col.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedCount = availableColumns.filter(col => col.selected).length;

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Select Columns</h2>
        <p className="text-gray-600">Choose which columns to include in your query</p>
      </div>

      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Fetching table schema...</p>
        </div>
      ) : (
        <>
          {/* Search and Controls */}
          <div className="flex items-center justify-between mb-6">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Search columns..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center space-x-4">
              <Badge variant="secondary">
                {selectedCount} of {availableColumns.length} selected
              </Badge>
              <Button variant="outline" onClick={handleSelectAll}>
                {availableColumns.every(col => col.selected) ? "Deselect All" : "Select All"}
              </Button>
            </div>
          </div>

          {/* Table Information */}
          <Card className="p-4 mb-6 bg-blue-50 border-blue-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Database className="w-5 h-5 text-white" />
              </div>
              <div>
                <h3 className="font-medium text-gray-900">
                  Table: {(data.connectionConfig as any)?.tableName}
                </h3>
                <p className="text-sm text-gray-600">
                  {availableColumns.length} columns available
                </p>
              </div>
            </div>
          </Card>

          {/* Columns List */}
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {filteredColumns.map((column) => (
              <Card key={column.name} className="p-4">
                <div className="flex items-center space-x-4">
                  <Checkbox
                    id={`column-${column.name}`}
                    checked={column.selected}
                    onCheckedChange={(checked) => handleColumnToggle(column.name, checked as boolean)}
                  />
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <Label
                        htmlFor={`column-${column.name}`}
                        className="font-medium text-gray-900 cursor-pointer"
                      >
                        {column.name}
                      </Label>
                      <Badge variant="outline" className="text-xs">
                        {column.type}
                      </Badge>
                    </div>
                  </div>
                  {column.selected && (
                    <div className="w-48">
                      <Input
                        placeholder="Column alias (optional)"
                        value={column.alias || ""}
                        onChange={(e) => handleAliasChange(column.name, e.target.value)}
                        className="text-sm"
                      />
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {filteredColumns.length === 0 && (
            <div className="text-center py-12">
              <p className="text-gray-500">No columns found matching your search.</p>
            </div>
          )}

          {/* Selected Columns Preview */}
          {selectedCount > 0 && (
            <Card className="mt-6 p-4 bg-green-50 border-green-200">
              <h3 className="font-medium text-gray-900 mb-3">Selected Columns Preview</h3>
              <div className="flex flex-wrap gap-2">
                {availableColumns
                  .filter(col => col.selected)
                  .map(col => (
                    <Badge key={col.name} variant="secondary">
                      {col.alias || col.name}
                      {col.alias && col.alias !== col.name && (
                        <span className="text-gray-500 ml-1">({col.name})</span>
                      )}
                    </Badge>
                  ))}
              </div>
            </Card>
          )}
        </>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
        <Button variant="ghost" onClick={onPrevious}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        <Button
          onClick={onNext}
          disabled={selectedCount === 0}
          className="bg-primary text-white hover:bg-blue-700"
        >
          Continue to Transformations
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
