import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import clsx from "clsx";

interface DashboardData {
  openIncidents: number;
  activeAlerts: number;
  enabledAutomations: number;
  healthyChecks: number;
  totalChecks: number;
  checkHealthPercentage: number;
  alertsBySeverity: Record<string, number>;
  incidentsBySeverity: Record<string, number>;
}

export function OperationsGrid() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await axios.get(
        `${process.env.REACT_APP_API_URL}/admin/operations/dashboard`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      setDashboardData(response.data);
      setError(null);
    } catch (err) {
      setError("Failed to load dashboard data");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-gray-600">Loading operations dashboard...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-lg text-red-600">{error}</div>
      </div>
    );
  }

  if (!dashboardData) {
    return null;
  }

  const alertsData = [
    { name: "Critical", value: dashboardData.alertsBySeverity.critical },
    { name: "High", value: dashboardData.alertsBySeverity.high },
    { name: "Medium", value: dashboardData.alertsBySeverity.medium },
    { name: "Low", value: dashboardData.alertsBySeverity.low },
  ];

  const incidentsData = [
    { name: "Critical", value: dashboardData.incidentsBySeverity.critical },
    { name: "High", value: dashboardData.incidentsBySeverity.high },
    { name: "Medium", value: dashboardData.incidentsBySeverity.medium },
    { name: "Low", value: dashboardData.incidentsBySeverity.low },
  ];

  const severityColors = {
    critical: "#dc2626",
    high: "#f97316",
    medium: "#eab308",
    low: "#22c55e",
  };

  const getHealthStatusColor = (percentage: number) => {
    if (percentage >= 90) return "text-green-600";
    if (percentage >= 70) return "text-yellow-600";
    return "text-red-600";
  };

  const getAlertBadgeColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-800";
      case "high":
        return "bg-orange-100 text-orange-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      case "low":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-12">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">
            Operations Dashboard
          </h1>
          <p className="text-slate-600">
            Real-time overview of your infrastructure and operations
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {/* Open Incidents */}
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-red-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Open Incidents</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {dashboardData.openIncidents}
                </p>
              </div>
              <div className="text-4xl text-red-500">🚨</div>
            </div>
          </div>

          {/* Active Alerts */}
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-orange-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Active Alerts</p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {dashboardData.activeAlerts}
                </p>
              </div>
              <div className="text-4xl">⚠️</div>
            </div>
          </div>

          {/* Enabled Automations */}
          <div className="bg-white rounded-lg shadow-md p-6 border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Enabled Automations
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {dashboardData.enabledAutomations}
                </p>
              </div>
              <div className="text-4xl">⚙️</div>
            </div>
          </div>

          {/* Infrastructure Health */}
          <div
            className={clsx(
              "bg-white rounded-lg shadow-md p-6 border-l-4",
              dashboardData.checkHealthPercentage >= 90
                ? "border-green-500"
                : dashboardData.checkHealthPercentage >= 70
                ? "border-yellow-500"
                : "border-red-500"
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">
                  Infrastructure Health
                </p>
                <div className="mt-2">
                  <p
                    className={clsx(
                      "text-3xl font-bold",
                      getHealthStatusColor(dashboardData.checkHealthPercentage)
                    )}
                  >
                    {dashboardData.checkHealthPercentage}%
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    {dashboardData.healthyChecks}/{dashboardData.totalChecks}{" "}
                    healthy
                  </p>
                </div>
              </div>
              <div className="text-4xl">💚</div>
            </div>
          </div>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Alerts by Severity */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Alerts by Severity
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={alertsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {alertsData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={severityColors[entry.name.toLowerCase() as keyof typeof severityColors]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Incidents by Severity */}
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Incidents by Severity
            </h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={incidentsData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {incidentsData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={severityColors[entry.name.toLowerCase() as keyof typeof severityColors]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* System Status */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-slate-900 mb-4">System Status</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <span className="text-sm text-gray-700">Service Operational</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-blue-500 rounded-full mr-3"></div>
              <span className="text-sm text-gray-700">Database Connected</span>
            </div>
            <div className="flex items-center">
              <div className="w-3 h-3 bg-green-500 rounded-full mr-3"></div>
              <span className="text-sm text-gray-700">All Systems Operational</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OperationsGrid;
