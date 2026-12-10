import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface ComplianceData {
  totalPolicies: number;
  totalVulnerabilities: number;
  criticalVulnerabilities: number;
  openViolations: number;
  complianceScore: number;
}

interface SecurityDashboardProps {
  data: ComplianceData;
}

export const SecurityDashboard: React.FC<SecurityDashboardProps> = ({ data }) => {
  const getSeverityColor = (count: number) => {
    if (count === 0) return "text-green-600";
    if (count <= 2) return "text-yellow-600";
    return "text-red-600";
  };

  const getScoreColor = () => {
    if (data.complianceScore >= 90) return "bg-green-50 border-l-4 border-l-green-500";
    if (data.complianceScore >= 70) return "bg-yellow-50 border-l-4 border-l-yellow-500";
    return "bg-red-50 border-l-4 border-l-red-500";
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">Security & Compliance Dashboard</h2>

      {/* Compliance Score */}
      <Card className={`p-6 space-y-4 ${getScoreColor()}`}>
        <div className="flex justify-between items-center">
          <div>
            <p className="text-sm text-gray-600">Overall Compliance Score</p>
            <p className="text-4xl font-bold">{data.complianceScore}%</p>
          </div>
          <Badge
            variant={data.complianceScore >= 80 ? "default" : "destructive"}
          >
            {data.complianceScore >= 80 ? "✓ Good" : "⚠ At Risk"}
          </Badge>
        </div>
        <Progress value={data.complianceScore} className="h-2" />
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Security Policies</p>
          <p className="text-3xl font-bold">{data.totalPolicies}</p>
          <Badge variant="secondary">Defined</Badge>
        </Card>

        <Card className="p-4 space-y-2 border-l-4 border-l-orange-500">
          <p className="text-sm text-gray-600">Vulnerabilities</p>
          <p className={`text-3xl font-bold ${getSeverityColor(data.totalVulnerabilities)}`}>
            {data.totalVulnerabilities}
          </p>
          <p className="text-xs text-red-600">
            {data.criticalVulnerabilities} Critical
          </p>
        </Card>

        <Card className="p-4 space-y-2 border-l-4 border-l-red-500">
          <p className="text-sm text-gray-600">Policy Violations</p>
          <p className={`text-3xl font-bold ${getSeverityColor(data.openViolations)}`}>
            {data.openViolations}
          </p>
          <Badge variant="destructive" className="w-fit">Open</Badge>
        </Card>

        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Status</p>
          <p className="text-3xl font-bold">
            {data.criticalVulnerabilities === 0 && data.openViolations === 0 ? "✓" : "⚠"}
          </p>
          <Badge variant={data.criticalVulnerabilities === 0 ? "default" : "destructive"}>
            {data.criticalVulnerabilities === 0 ? "Secure" : "Alert"}
          </Badge>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card className="p-6 space-y-4">
        <h3 className="font-semibold">Security Status</h3>
        <div className="space-y-3">
          <div className="flex justify-between items-center py-2 border-b">
            <span className="text-sm">Policies Enforced</span>
            <Badge variant="default">{data.totalPolicies} Active</Badge>
          </div>
          <div className="flex justify-between items-center py-2 border-b">
            <span className="text-sm">Vulnerabilities Tracked</span>
            <Badge variant={data.criticalVulnerabilities > 0 ? "destructive" : "secondary"}>
              {data.totalVulnerabilities} Total
            </Badge>
          </div>
          <div className="flex justify-between items-center py-2 border-b">
            <span className="text-sm">Violations Open</span>
            <Badge variant={data.openViolations > 0 ? "destructive" : "default"}>
              {data.openViolations === 0 ? "✓ None" : data.openViolations}
            </Badge>
          </div>
          <div className="flex justify-between items-center py-2">
            <span className="text-sm">Compliance Level</span>
            <Badge variant={data.complianceScore >= 80 ? "default" : "secondary"}>
              {data.complianceScore >= 90 ? "Excellent" : data.complianceScore >= 70 ? "Good" : "Fair"}
            </Badge>
          </div>
        </div>
      </Card>

      {/* Recommendations */}
      {(data.criticalVulnerabilities > 0 || data.openViolations > 0) && (
        <Card className="p-6 space-y-4 bg-yellow-50 border-l-4 border-l-yellow-500">
          <h3 className="font-semibold text-yellow-900">Recommended Actions</h3>
          <ul className="space-y-2 text-sm text-yellow-800">
            {data.criticalVulnerabilities > 0 && (
              <li>• Address {data.criticalVulnerabilities} critical vulnerabilities</li>
            )}
            {data.openViolations > 0 && (
              <li>• Remediate {data.openViolations} policy violations</li>
            )}
            {data.complianceScore < 80 && (
              <li>• Review and update security policies</li>
            )}
          </ul>
        </Card>
      )}
    </div>
  );
};
