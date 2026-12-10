import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DashboardData {
  openIncidents: number;
  criticalAlerts: number;
  enabledAutomations: number;
  healthyChecks: number;
  totalIncidents: number;
  totalAlerts: number;
}

interface OperationsDashboardProps {
  data: DashboardData;
}

export const OperationsDashboard: React.FC<OperationsDashboardProps> = ({ data }) => {
  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Operations Dashboard</h2>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-6 space-y-2 border-l-4 border-l-red-500">
          <p className="text-sm text-gray-600">Open Incidents</p>
          <p className="text-3xl font-bold">{data.openIncidents}</p>
          <p className="text-xs text-gray-500">of {data.totalIncidents} total</p>
        </Card>

        <Card className="p-6 space-y-2 border-l-4 border-l-orange-500">
          <p className="text-sm text-gray-600">Critical Alerts</p>
          <p className="text-3xl font-bold">{data.criticalAlerts}</p>
          <p className="text-xs text-gray-500">of {data.totalAlerts} total</p>
        </Card>

        <Card className="p-6 space-y-2 border-l-4 border-l-green-500">
          <p className="text-sm text-gray-600">Healthy Checks</p>
          <p className="text-3xl font-bold">{data.healthyChecks}</p>
          <Badge variant="secondary" className="w-fit">Infrastructure</Badge>
        </Card>

        <Card className="p-6 space-y-2 border-l-4 border-l-blue-500">
          <p className="text-sm text-gray-600">Active Automations</p>
          <p className="text-3xl font-bold">{data.enabledAutomations}</p>
          <Badge variant="secondary" className="w-fit">Enabled</Badge>
        </Card>
      </div>

      {/* Quick Status */}
      <Card className="p-6 space-y-4">
        <h3 className="font-semibold">System Status</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm">Incident Management</span>
            <Badge variant={data.openIncidents === 0 ? "default" : "destructive"}>
              {data.openIncidents === 0 ? "✓ Healthy" : `${data.openIncidents} Open`}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Alert Status</span>
            <Badge variant={data.criticalAlerts === 0 ? "default" : "destructive"}>
              {data.criticalAlerts === 0 ? "✓ No Critical" : `${data.criticalAlerts} Critical`}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Infrastructure Health</span>
            <Badge variant="default">
              {data.healthyChecks > 0 ? `✓ ${data.healthyChecks} OK` : "Check Status"}
            </Badge>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-sm">Automation Engine</span>
            <Badge variant={data.enabledAutomations > 0 ? "default" : "secondary"}>
              {data.enabledAutomations > 0 ? `✓ ${data.enabledAutomations} Active` : "Idle"}
            </Badge>
          </div>
        </div>
      </Card>
    </div>
  );
};
