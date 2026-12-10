import React, { useEffect, useState } from "react";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminLayout } from "@/components/AdminLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Rocket, AlertCircle, CheckCircle, Clock } from "lucide-react";

interface Product {
  id: string;
  name: string;
  code: string;
  status: "available" | "coming_soon" | "beta";
  description: string;
  icon?: string;
}

const PRODUCTS: Product[] = [
  {
    id: "1",
    name: "Quadritech Identity",
    code: "quadritech-identity",
    status: "available",
    description: "Unified identity and access management",
  },
  {
    id: "2",
    name: "Quadritech Workspace",
    code: "quadritech-workspace",
    status: "available",
    description: "Enterprise collaboration platform",
  },
  {
    id: "3",
    name: "Quadritech AI",
    code: "quadritech-ai",
    status: "beta",
    description: "Intelligent automation and analytics",
  },
  {
    id: "4",
    name: "Quadritech Operations",
    code: "quadritech-operations",
    status: "available",
    description: "Operations and process management",
  },
  {
    id: "5",
    name: "Quadritech Security",
    code: "quadritech-security",
    status: "available",
    description: "Advanced security and compliance",
  },
  {
    id: "6",
    name: "Quadritech Dev",
    code: "quadritech-dev",
    status: "available",
    description: "Developer tools and APIs",
  },
  {
    id: "7",
    name: "Quadritech Flow",
    code: "quadritech-flow",
    status: "coming_soon",
    description: "Workflow automation platform",
  },
  {
    id: "8",
    name: "Quadritech API",
    code: "quadritech-api",
    status: "available",
    description: "RESTful API gateway and management",
  },
  {
    id: "9",
    name: "Quadritech Cloud",
    code: "quadritech-cloud",
    status: "available",
    description: "Cloud infrastructure and deployment",
  },
  {
    id: "10",
    name: "Quadritech Data",
    code: "quadritech-data",
    status: "available",
    description: "Data management and analytics",
  },
  {
    id: "11",
    name: "Quadritech Agents",
    code: "quadritech-agents",
    status: "beta",
    description: "AI agents and autonomous workflows",
  },
  {
    id: "12",
    name: "Quadritech Endpoints",
    code: "quadritech-endpoints",
    status: "coming_soon",
    description: "Endpoint management and monitoring",
  },
];

function ProductCard({ product }: { product: Product }) {
  const statusConfig = {
    available: {
      badge: "Available",
      icon: <CheckCircle className="h-4 w-4" />,
      color: "bg-green-50 text-green-700 dark:bg-green-950 dark:text-green-200",
    },
    beta: {
      badge: "Beta",
      icon: <AlertCircle className="h-4 w-4" />,
      color: "bg-yellow-50 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-200",
    },
    coming_soon: {
      badge: "Coming Soon",
      icon: <Clock className="h-4 w-4" />,
      color: "bg-gray-50 text-gray-700 dark:bg-gray-950 dark:text-gray-200",
    },
  };

  const config = statusConfig[product.status];
  const isDisabled = product.status === "coming_soon";

  return (
    <Card className="flex flex-col">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <CardTitle>{product.name}</CardTitle>
            <CardDescription className="mt-1">{product.description}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="space-y-3">
          <div className="text-xs font-mono text-muted-foreground bg-muted p-2 rounded">
            {product.code}
          </div>
          <Badge variant="outline" className={config.color}>
            <span className="flex items-center gap-1">
              {config.icon}
              {config.badge}
            </span>
          </Badge>
        </div>
      </CardContent>
      <CardFooter>
        <Link href={`/admin/products/${product.id}`}>
          <Button
            disabled={isDisabled}
            className="w-full"
            size="sm"
          >
            <Rocket className="mr-2 h-4 w-4" />
            {isDisabled ? "Coming Soon" : "Launch"}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}

function DashboardContent() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalProducts: PRODUCTS.length,
    availableProducts: PRODUCTS.filter(p => p.status === "available").length,
    betaProducts: PRODUCTS.filter(p => p.status === "beta").length,
  });

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          Welcome back, {user?.name.split(" ")[0]}
        </h1>
        <p className="text-muted-foreground">
          Manage and launch your Quadritech services from the Command Center
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Available in your account
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Ready to Use</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.availableProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Production services
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Beta Programs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.betaProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Early access services
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Information Alert */}
      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Command Center Phase 1</AlertTitle>
        <AlertDescription>
          This is the Quadritech Command Center, your central gateway to all services.
          Products are managed by their respective identity and authorization systems.
        </AlertDescription>
      </Alert>

      {/* Products Grid */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Products & Services</h2>
          <p className="text-sm text-muted-foreground">
            Launch and manage your Quadritech services
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PRODUCTS.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  return (
    <ProtectedRoute>
      <AdminLayout>
        <DashboardContent />
      </AdminLayout>
    </ProtectedRoute>
  );
}
