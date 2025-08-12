import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Copy, Code, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { generatePySparkQuery } from "@/lib/query-generator";
import type { QueryProject } from "@shared/schema";

interface QueryPreviewProps {
  data: Partial<QueryProject>;
}

export default function QueryPreview({ data }: QueryPreviewProps) {
  const { toast } = useToast();
  const [isExpanded, setIsExpanded] = useState(true);
  
  const generatedQuery = generatePySparkQuery(data);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedQuery);
      toast({ title: "Query copied to clipboard" });
    } catch (error) {
      toast({ title: "Failed to copy query", variant: "destructive" });
    }
  };

  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between p-4 bg-gray-50 border-b">
        <div className="flex items-center space-x-3">
          <h3 className="text-lg font-medium text-gray-900">Generated PySpark Query</h3>
          <Badge variant="secondary">Preview</Badge>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={handleCopy}>
            <Copy className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm">
            <Code className="w-4 h-4" />
          </Button>
        </div>
      </div>
      
      {isExpanded && (
        <div className="p-0">
          <div className="bg-gray-900 text-gray-100 p-6 text-sm font-mono overflow-x-auto max-h-96 overflow-y-auto">
            <pre className="whitespace-pre-wrap">{generatedQuery}</pre>
          </div>
        </div>
      )}
      
      {!isExpanded && (
        <div className="p-4 text-center text-gray-500">
          <p className="text-sm">Query preview collapsed. Click the eye icon to expand.</p>
        </div>
      )}
    </Card>
  );
}
