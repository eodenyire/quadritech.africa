import React, { useState } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminLayout } from "@/components/AdminLayout";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Rocket, ArrowLeft, ExternalLink, CheckCircle, AlertCircle, Loader2 } from "lucide-react";

interface Product {
  id: string;
  name: string;
  code: string;
  status: "available" | "coming_soon" | "beta";
  description: string;
  fullDescription: string;
  url?: string;
}

const PRODUCTS_MAP: Record<string, Product> = {
  "1": {
    id: "1",
    name: "Quadritech Identity",
    code: "quadritech-identity",
    status: "available",
    description: "Unified identity and access management",
    fullDescription: "Manage all user identities, authentication, and authorization across the Quadritech platform.",
    url: "https://identity.quadritech.africa",
  },
  "2": {
    id: "2",
    name: "Quadritech Workspace",
    code: "quadritech-workspace",
    status: "available",
    description: "Enterprise collaboration platform",
    fullDescription: "Collaborate with your team using our comprehensive workspace solution.",
    url: "https://workspace.quadritech.africa",
  },
  "3": {
    id: "3",
    name: "Quadritech AI",
    code: "quadritech-ai",
    status: "beta",
    description: "Intelligent automation and analytics",
    fullDescription: "Leverage AI-powered insights and automation for your business operations.",
    url: "https://ai.quadritech.africa",
  },
  "4": {
    id: "4",
    name: "Quadritech Operations",
    code: "quadritech-operations",
    status: "available",
    description: "Operations and process management",
    fullDescription: "Streamline and optimize your business operations with advanced tools.",
    url: "https://operations.quadritech.africa",
  },
  "5": {
    id: "5",
    name: "Quadritech Security",
    code: "quadritech-security",
    status: "available",
    description: "Advanced security and compliance",
    fullDescription: "Protect your data with enterprise-grade security and compliance tools.",
    url: "https://security.quadritech.africa",
  },
  "6": {
    id: "6",
    name: "Quadritech Dev",
    code: "quadritech-dev",
    status: "available",
    description: "Developer tools and APIs",
    fullDescription: "Access comprehensive APIs and developer tools for custom integrations.",
    url: "https://dev.quadritech.africa",
  },
  "7": {
    id: "7",
    name: "Quadritech Flow",
    code: "quadritech-flow",
    status: "coming_soon",
    description: "Workflow automation platform",
    fullDescription: "Automate business workflows with our visual workflow builder.",
  },
  "8": {
    id: "8",
    name: "Quadritech API",
    code: "quadritech-api",
    status: "available",
    description: "RESTful API gateway and management",
    fullDescription: "Manage and monitor all your API integrations in one place.",
    url: "https://api.quadritech.africa",
  },
  "9": {
    id: "9",
    name: "Quadritech Cloud",
    code: "quadritech-cloud",
    status: "available",
    description: "Cloud infrastructure and deployment",
    fullDescription: "Deploy and manage your applications on our cloud infrastructure.",
    url: "https://cloud.quadritech.africa",
  },
  "10": {
    id: "10",
    name: "Quadritech Data",
    code: "quadritech-data",
    status: "available",
    description: "Data management and analytics",
    fullDescription: "Manage, analyze, and visualize your data with powerful tools.",
    url: "https://data.quadritech.africa",
  },
  "11": {
    id: "11",
    name: "Quadritech Agents",
    code: "quadritech-agents",
    status: "beta",
    description: "AI agents and autonomous workflows",
    fullDescription: "Create and deploy autonomous AI agents for your business processes.",
    url: "https://agents.quadritech.africa",
  },
  "12": {
    id: "12",
    name: "Quadritech Endpoints",
    code: "quadritech-endpoints",
    status: "coming_soon",
    description: "Endpoint management and monitoring",
    fullDescription: "Monitor and manage endpoints across your infrastructure.",
  },
};

function ProductLauncherContent({ productId }: { productId: string }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const [isLaunching, setIsLaunching] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);

  const product = PRODUCTS_MAP[productId];

  if (!product) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => navigate("/admin/dashboard")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Product not found</AlertTitle>
          <AlertDescription>
            The product you're looking for doesn't exist.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const handleLaunch = async () => {
    setIsLaunching(true);
    setLaunchError(null);

    try {
      // In Phase 1B, we'll just redirect to the product URL
      // In Phase 1C/1.5, this will integrate with backend to handle auth token exchange
      if (product.url) {
        // Log the launch action
        console.log(`Launching ${product.name} for user ${user?.email}`);
        
        // In a real scenario, we would:
        // 1. Call backend API to get a launch token
        // 2. Exchange token with product service
        // 3. Redirect with authentication
        
        // For now, just redirect to the product URL
        window.open(product.url, "_blank");
      } else {
        setLaunchError("This product is not yet available for launch.");
      }
    } catch (error) {
      setLaunchError(
        error instanceof Error ? error.message : "Failed to launch product"
      );
    } finally {
      setIsLaunching(false);
    }
  };

  const isDisabled = product.status === "coming_soon";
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
      icon: <AlertCircle className="h-4 w-4" />,
      color: "bg-gray-50 text-gray-700 dark:bg-gray-950 dark:text-gray-200",
    },
  };

  const config = statusConfig[product.status];

  return (
    <div className="space-y-6">
      <Button variant="outline" onClick={() => navigate("/admin/dashboard")}>
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Dashboard
      </Button>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          {/* Product Details */}
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="text-3xl">{product.name}</CardTitle>
                  <CardDescription>{product.description}</CardDescription>
                </div>
                <Badge variant="outline" className={config.color}>
                  <span className="flex items-center gap-1">
                    {config.icon}
                    {config.badge}
                  </span>
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h3 className="font-semibold mb-2">About</h3>
                <p className="text-muted-foreground">{product.fullDescription}</p>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Service Code</h3>
                <code className="text-xs bg-muted p-2 rounded block font-mono">
                  {product.code}
                </code>
              </div>

              {product.url && (
                <div>
                  <h3 className="font-semibold mb-2">Service URL</h3>
                  <code className="text-xs bg-muted p-2 rounded block font-mono break-all">
                    {product.url}
                  </code>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Features/Info */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Service Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm mb-2">Availability</h4>
                <p className="text-sm text-muted-foreground">
                  {product.status === "available" && "Ready for production use."}
                  {product.status === "beta" && "In beta testing. Features may change."}
                  {product.status === "coming_soon" && "Coming soon to your platform."}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2">Access Control</h4>
                <p className="text-sm text-muted-foreground">
                  Your access to this service is managed by Quadritech Identity and
                  controlled by your assigned permissions.
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-2">Your Permissions</h4>
                <div className="flex flex-wrap gap-2">
                  {user?.permissions.map((perm) => (
                    <Badge key={perm} variant="secondary">
                      {perm}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Launch Panel */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Launch Service</CardTitle>
              <CardDescription>
                {product.status === "coming_soon"
                  ? "This service is not yet available"
                  : "Open this service in a new tab"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {launchError && (
                <Alert variant="destructive" className="mb-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{launchError}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleLaunch}
                disabled={isDisabled || isLaunching}
                size="lg"
                className="w-full"
              >
                {isLaunching ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Launching...
                  </>
                ) : (
                  <>
                    <Rocket className="mr-2 h-4 w-4" />
                    Launch Service
                  </>
                )}
              </Button>

              <p className="text-xs text-muted-foreground">
                {isDisabled
                  ? "This service will be available soon. Check back later."
                  : "Opens in a new tab with your authentication token."}
              </p>
            </CardContent>
          </Card>

          {/* Support */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Need Help?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <p className="text-sm text-muted-foreground">
                Contact our support team or check the documentation.
              </p>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full">
                  Documentation
                  <ExternalLink className="ml-2 h-3 w-3" />
                </Button>
                <Button variant="outline" size="sm" className="w-full">
                  Support
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ProductLauncherPage({ productId }: { productId: string }) {
  return (
    <ProtectedRoute>
      <AdminLayout>
        <ProductLauncherContent productId={productId} />
      </AdminLayout>
    </ProtectedRoute>
  );
}
