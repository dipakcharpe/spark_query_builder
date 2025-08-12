import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, ArrowRight, Plus, Trash2, Filter, Group, SortAsc } from "lucide-react";
import type { QueryProject, Transformation, Column } from "@shared/schema";

interface TransformationsStepProps {
  data: Partial<QueryProject>;
  onChange: (data: Partial<QueryProject>) => void;
  onNext: () => void;
  onPrevious: () => void;
}

const transformationTypes = [
  { value: 'filter', label: 'Filter', icon: Filter, description: 'Filter rows based on conditions' },
  { value: 'groupBy', label: 'Group By', icon: Group, description: 'Group rows and apply aggregations' },
  { value: 'orderBy', label: 'Order By', icon: SortAsc, description: 'Sort results by columns' },
];

const aggregationFunctions = [
  { value: 'count', label: 'Count' },
  { value: 'sum', label: 'Sum' },
  { value: 'avg', label: 'Average' },
  { value: 'min', label: 'Minimum' },
  { value: 'max', label: 'Maximum' },
];

export default function TransformationsStep({ data, onChange, onNext, onPrevious }: TransformationsStepProps) {
  const [transformations, setTransformations] = useState<Transformation[]>(
    (data.transformations as Transformation[]) || []
  );

  const selectedColumns = (data.selectedColumns as Column[]) || [];
  const availableColumns = selectedColumns.filter(col => col.selected);

  const addTransformation = (type: string) => {
    const newTransformation: Transformation = {
      id: Math.random().toString(36).substr(2, 9),
      type: type as any,
      config: {},
      order: transformations.length,
    };

    const updatedTransformations = [...transformations, newTransformation];
    setTransformations(updatedTransformations);
    onChange({ transformations: updatedTransformations });
  };

  const updateTransformation = (id: string, config: any) => {
    const updatedTransformations = transformations.map(t =>
      t.id === id ? { ...t, config } : t
    );
    setTransformations(updatedTransformations);
    onChange({ transformations: updatedTransformations });
  };

  const removeTransformation = (id: string) => {
    const updatedTransformations = transformations.filter(t => t.id !== id);
    setTransformations(updatedTransformations);
    onChange({ transformations: updatedTransformations });
  };

  const renderTransformationConfig = (transformation: Transformation) => {
    switch (transformation.type) {
      case 'filter':
        return (
          <div className="space-y-4">
            <div>
              <Label>Filter Condition</Label>
              <Textarea
                placeholder='Example: age > 25 AND status = "active"'
                value={transformation.config.condition || ''}
                onChange={(e) => updateTransformation(transformation.id, { condition: e.target.value })}
                rows={3}
              />
              <p className="text-xs text-gray-500 mt-1">
                Use SQL-like conditions with column names from your selection
              </p>
            </div>
          </div>
        );

      case 'groupBy':
        return (
          <div className="space-y-4">
            <div>
              <Label>Group By Columns</Label>
              <Select
                value={transformation.config.columns?.[0] || ''}
                onValueChange={(value) => updateTransformation(transformation.id, { 
                  ...transformation.config,
                  columns: [value] 
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select column to group by" />
                </SelectTrigger>
                <SelectContent>
                  {availableColumns.map(col => (
                    <SelectItem key={col.name} value={col.name}>
                      {col.alias || col.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Aggregation Function</Label>
              <Select
                value={transformation.config.aggregation || ''}
                onValueChange={(value) => updateTransformation(transformation.id, { 
                  ...transformation.config,
                  aggregation: value 
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select aggregation" />
                </SelectTrigger>
                <SelectContent>
                  {aggregationFunctions.map(func => (
                    <SelectItem key={func.value} value={func.value}>
                      {func.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Aggregation Column</Label>
              <Select
                value={transformation.config.aggregationColumn || ''}
                onValueChange={(value) => updateTransformation(transformation.id, { 
                  ...transformation.config,
                  aggregationColumn: value 
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select column to aggregate" />
                </SelectTrigger>
                <SelectContent>
                  {availableColumns.map(col => (
                    <SelectItem key={col.name} value={col.name}>
                      {col.alias || col.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      case 'orderBy':
        return (
          <div className="space-y-4">
            <div>
              <Label>Sort By Column</Label>
              <Select
                value={transformation.config.column || ''}
                onValueChange={(value) => updateTransformation(transformation.id, { 
                  ...transformation.config,
                  column: value 
                })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select column to sort by" />
                </SelectTrigger>
                <SelectContent>
                  {availableColumns.map(col => (
                    <SelectItem key={col.name} value={col.name}>
                      {col.alias || col.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Sort Order</Label>
              <Select
                value={transformation.config.order || 'asc'}
                onValueChange={(value) => updateTransformation(transformation.id, { 
                  ...transformation.config,
                  order: value 
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="asc">Ascending</SelectItem>
                  <SelectItem value="desc">Descending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div>
      <div className="mb-8">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Apply Transformations</h2>
        <p className="text-gray-600">Add operations to transform and analyze your data</p>
      </div>

      {/* Add Transformation Buttons */}
      <div className="mb-8">
        <Label className="text-sm font-medium text-gray-900 mb-4 block">Available Transformations</Label>
        <div className="grid grid-cols-3 gap-4">
          {transformationTypes.map(type => {
            const Icon = type.icon;
            return (
              <Button
                key={type.value}
                variant="outline"
                className="h-auto p-4 flex flex-col items-center space-y-2"
                onClick={() => addTransformation(type.value)}
              >
                <Icon className="w-6 h-6 text-primary" />
                <div className="text-center">
                  <div className="font-medium">{type.label}</div>
                  <div className="text-xs text-gray-500">{type.description}</div>
                </div>
              </Button>
            );
          })}
        </div>
      </div>

      {/* Applied Transformations */}
      {transformations.length > 0 && (
        <div className="space-y-6 mb-8">
          <h3 className="text-lg font-medium text-gray-900">Applied Transformations</h3>
          {transformations.map((transformation, index) => {
            const typeInfo = transformationTypes.find(t => t.value === transformation.type);
            const Icon = typeInfo?.icon || Filter;
            
            return (
              <Card key={transformation.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-medium text-gray-900">
                        {typeInfo?.label} {index + 1}
                      </h4>
                      <p className="text-sm text-gray-500">{typeInfo?.description}</p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeTransformation(transformation.id)}
                    className="text-red-600 hover:text-red-800 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
                
                {renderTransformationConfig(transformation)}
              </Card>
            );
          })}
        </div>
      )}

      {transformations.length === 0 && (
        <Card className="p-8 text-center border-dashed">
          <div className="text-gray-400 mb-4">
            <Plus className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No transformations added</h3>
          <p className="text-gray-500 mb-4">
            Add transformations to filter, group, or sort your data
          </p>
          <p className="text-sm text-gray-400">
            Click on any transformation type above to get started
          </p>
        </Card>
      )}

      {/* Transformation Summary */}
      {transformations.length > 0 && (
        <Card className="p-4 bg-blue-50 border-blue-200">
          <h3 className="font-medium text-gray-900 mb-2">Transformation Summary</h3>
          <div className="flex flex-wrap gap-2">
            {transformations.map((transformation, index) => {
              const typeInfo = transformationTypes.find(t => t.value === transformation.type);
              return (
                <Badge key={transformation.id} variant="secondary">
                  {index + 1}. {typeInfo?.label}
                </Badge>
              );
            })}
          </div>
          <p className="text-sm text-gray-600 mt-2">
            Transformations will be applied in the order shown above
          </p>
        </Card>
      )}

      {/* Navigation */}
      <div className="flex justify-between items-center mt-8 pt-6 border-t border-gray-200">
        <Button variant="ghost" onClick={onPrevious}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        <Button
          onClick={onNext}
          className="bg-primary text-white hover:bg-blue-700"
        >
          Preview & Export
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </div>
    </div>
  );
}
