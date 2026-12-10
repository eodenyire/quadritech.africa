import React, { useEffect, useState } from "react";
import { trpcClient } from "@/lib/trpc";
import { useQuery } from "@tanstack/react-query";

interface DashboardStats {
  total_services: number;
  healthy: number;
  degraded: number;
  unhealthy: number;
  average_response_time_ms: number;
  overall_uptime: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const response = await trpcClient.health.summary.query();
        setStats(response);
      } catch (error) {
        console.error("Failed to load dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="text-center py-8">Loading dashboard...</div>;
  }

  return (
    <div>
      <h1 className="text-4xl font-bold mb-8 text-gray-900">Dashboard</h1>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total Services"
          value={stats?.total_services || 0}
          icon="📦"
        />
        <StatCard
          title="Healthy"
          value={stats?.healthy || 0}
          icon="✅"
          color="green"
        />
        <StatCard
          title="Degraded"
          value={stats?.degraded || 0}
          icon="⚠️"
          color="yellow"
        />
        <StatCard
          title="Unhealthy"
          value={stats?.unhealthy || 0}
          icon="❌"
          color="red"
        />
      </div>

      {/* Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <h3 className="text-lg font-semibold mb-4 text-gray-900">
            Average Response Time
          </h3>
          <div className="text-4xl font-bold text-qcc-blue-600 mb-2">
            {stats?.average_response_time_ms || 0}ms
          </div>
          <p className="text-gray-600 text-sm">Across all services</p>
        </Card>

        <Card>
          <h3 className="text-lg font-semibold mb-4 text-gray-900">
            Overall Uptime
          </h3>
          <div className="text-4xl font-bold text-qcc-blue-600 mb-2">
            {(stats?.overall_uptime || 0).toFixed(2)}%
          </div>
          <p className="text-gray-600 text-sm">30-day average</p>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="text-2xl font-bold mb-4 text-gray-900">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <QuickActionCard
            title="New Tenant"
            description="Add a new organization"
            href="/tenants/new"
          />
          <QuickActionCard
            title="New Demo"
            description="Provision a demo environment"
            href="/demos/new"
          />
          <QuickActionCard
            title="Manage Products"
            description="View and configure products"
            href="/products"
          />
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color = "blue",
}: {
  title: string;
  value: number;
  icon: string;
  color?: "blue" | "green" | "yellow" | "red";
}) {
  const colorClass = {
    blue: "bg-qcc-blue-50 text-qcc-blue-600",
    green: "bg-green-50 text-green-600",
    yellow: "bg-yellow-50 text-yellow-600",
    red: "bg-red-50 text-red-600",
  }[color];

  return (
    <div className={`${colorClass} rounded-lg p-6`}>
      <div className="text-3xl mb-2">{icon}</div>
      <div className="text-sm font-medium opacity-75">{title}</div>
      <div className="text-3xl font-bold">{value}</div>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <div className="bg-white rounded-lg shadow p-6">{children}</div>;
}

function QuickActionCard({
  title,
  description,
  href,
}: {
  title: string;
  description: string;
  href: string;
}) {
  return (
    <a
      href={href}
      className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition-shadow cursor-pointer"
    >
      <h3 className="font-semibold text-gray-900 mb-1">{title}</h3>
      <p className="text-sm text-gray-600">{description}</p>
    </a>
  );
}
