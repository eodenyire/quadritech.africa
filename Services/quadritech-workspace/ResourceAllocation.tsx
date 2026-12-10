import { useState } from "react";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import { Input } from "@client/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@client/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@client/components/ui/card";
import { Progress } from "@client/components/ui/progress";
import { Plus } from "lucide-react";
import { toast } from "sonner";

interface ResourceAllocationProps {
  workspaceId: number;
}

const RESOURCE_TYPES = [
  { value: "api_calls", label: "API Calls", unit: "calls/month" },
  { value: "storage_gb", label: "Storage", unit: "GB" },
  { value: "seats", label: "Team Seats", unit: "seats" },
  { value: "concurrent_connections", label: "Concurrent Connections", unit: "connections" },
];

export function ResourceAllocation({ workspaceId }: ResourceAllocationProps) {
  const [selectedResource, setSelectedResource] = useState("api_calls");
  const [quantity, setQuantity] = useState("");

  const { data: resources, isLoading, refetch } = trpc.workspace.resources.list.useQuery({
    workspaceId,
  });

  const allocateMutation = trpc.workspace.resources.allocate.useMutation({
    onSuccess: () => {
      toast.success("Resource allocated successfully");
      setQuantity("");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to allocate resource");
    },
  });

  const handleAllocate = () => {
    if (!quantity || parseFloat(quantity) <= 0) {
      toast.error("Please enter a valid quantity");
      return;
    }

    const resourceType = selectedResource as "api_calls" | "storage_gb" | "seats" | "concurrent_connections";
    const unit = RESOURCE_TYPES.find((rt) => rt.value === resourceType)?.unit || "units";

    allocateMutation.mutate({
      workspaceId,
      resourceType,
      quantityAllocated: parseFloat(quantity),
      unit,
    });
  };

  const calculateUsagePercentage = (used: number | string, allocated: number | string) => {
    const usedNum = parseFloat(String(used));
    const allocatedNum = parseFloat(String(allocated));
    if (allocatedNum === 0) return 0;
    return Math.round((usedNum / allocatedNum) * 100);
  };

  const getResourceColor = (percentage: number) => {
    if (percentage >= 90) return "text-red-600";
    if (percentage >= 70) return "text-yellow-600";
    return "text-green-600";
  };

  return (
    <div className="space-y-6">
      <div className="bg-muted p-4 rounded-lg space-y-4">
        <h3 className="font-semibold">Allocate New Resource</h3>
        <div className="flex gap-2">
          <Select value={selectedResource} onValueChange={setSelectedResource}>
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RESOURCE_TYPES.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            placeholder="Quantity"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="flex-1"
            min="0"
            step="0.01"
          />
          <Button
            onClick={handleAllocate}
            disabled={allocateMutation.isPending}
            className="gap-2"
          >
            <Plus className="w-4 h-4" />
            {allocateMutation.isPending ? "Allocating..." : "Allocate"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading resources...</div>
      ) : resources && resources.length > 0 ? (
        <div className="grid gap-4">
          {resources.map((resource) => {
            const percentage = calculateUsagePercentage(resource.quantityUsed, resource.quantityAllocated);
            const isWarning = percentage >= 70;
            const isCritical = percentage >= 90;

            return (
              <Card key={resource.id} className={isCritical ? "border-red-300 bg-red-50" : isWarning ? "border-yellow-300 bg-yellow-50" : ""}>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-base">
                        {RESOURCE_TYPES.find((rt) => rt.value === resource.resourceType)?.label ||
                          resource.resourceType}
                      </CardTitle>
                      <CardDescription>
                        {resource.quantityUsed} / {resource.quantityAllocated} {resource.unit}
                      </CardDescription>
                    </div>
                    <span className={`text-lg font-bold ${getResourceColor(percentage)}`}>
                      {percentage}%
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Progress value={percentage} className="h-2" />
                  <div className="text-xs text-muted-foreground">
                    Updated {resource.updatedAt ? new Date(resource.updatedAt).toLocaleDateString() : "—"}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          No resources allocated yet. Allocate your first resource to get started.
        </div>
      )}

      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-sm">Resource Guidelines</CardTitle>
        </CardHeader>
        <CardContent className="text-sm space-y-2 text-muted-foreground">
          <p>• Green (0-69%): Normal usage</p>
          <p>• Yellow (70-89%): Warning - approaching limit</p>
          <p>• Red (90-100%): Critical - request increased allocation</p>
        </CardContent>
      </Card>
    </div>
  );
}
