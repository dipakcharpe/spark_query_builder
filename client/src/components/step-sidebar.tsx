import { Card } from "@/components/ui/card";

interface StepSidebarProps {
  currentStep: number;
  onStepChange: (step: number) => void;
  stats: {
    tableCount: number;
    columnCount: number;
    operationCount: number;
  };
}

const steps = [
  { id: 1, title: "Data Source", description: "Configure connection" },
  { id: 2, title: "Select Columns", description: "Choose data fields" },
  { id: 3, title: "Transformations", description: "Apply operations" },
  { id: 4, title: "Preview & Export", description: "Download query" },
];

export default function StepSidebar({ currentStep, onStepChange, stats }: StepSidebarProps) {
  return (
    <Card className="p-6 sticky top-8">
      <h2 className="text-lg font-medium text-gray-900 mb-6">Build Your Query</h2>
      
      <nav className="space-y-4 mb-8">
        {steps.map((step) => {
          const isActive = currentStep === step.id;
          const isCompleted = currentStep > step.id;
          const isClickable = step.id <= currentStep;
          
          return (
            <div
              key={step.id}
              className={`flex items-center space-x-3 p-3 rounded-lg cursor-pointer transition-colors ${
                isActive
                  ? "text-primary bg-blue-50"
                  : isCompleted
                  ? "text-success bg-green-50 hover:bg-green-100"
                  : isClickable
                  ? "text-gray-500 hover:bg-gray-50"
                  : "text-gray-400"
              }`}
              onClick={() => isClickable && onStepChange(step.id)}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                  isActive
                    ? "bg-primary text-white"
                    : isCompleted
                    ? "bg-success text-white"
                    : isClickable
                    ? "bg-gray-300 text-white"
                    : "bg-gray-200 text-gray-400"
                }`}
              >
                {isCompleted ? "✓" : step.id}
              </div>
              <div>
                <div className="font-medium">{step.title}</div>
                <div className="text-xs text-gray-500">{step.description}</div>
              </div>
            </div>
          );
        })}
      </nav>
      
      {/* Query Statistics */}
      <div className="p-4 bg-gray-50 rounded-lg">
        <h3 className="text-sm font-medium text-gray-900 mb-3">Query Stats</h3>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-600">Tables:</span>
            <span className="font-medium">{stats.tableCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Columns:</span>
            <span className="font-medium">{stats.columnCount}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-600">Operations:</span>
            <span className="font-medium">{stats.operationCount}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
