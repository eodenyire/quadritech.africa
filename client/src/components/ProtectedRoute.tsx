import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermissions?: string[];
}

export function ProtectedRoute({
  children,
  requiredPermissions,
}: ProtectedRouteProps) {
  const { isAuthenticated, user, isLoading } = useAuth();
  const [, navigate] = useLocation();

  // Check permissions if specified
  const hasRequiredPermissions = requiredPermissions
    ? user?.permissions?.some((perm) => requiredPermissions.includes(perm))
    : true;

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      navigate("/admin/login");
    }
  }, [isAuthenticated, isLoading, navigate]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && !hasRequiredPermissions) {
      navigate("/admin/unauthorized");
    }
  }, [isAuthenticated, hasRequiredPermissions, isLoading, navigate]);

  // Show loading state while auth is being restored
  if (isLoading) {
    return <DashboardLayoutSkeleton />;
  }

  // Show nothing while redirecting to login
  if (!isAuthenticated) {
    return null;
  }

  // Show nothing while redirecting to unauthorized
  if (requiredPermissions && !hasRequiredPermissions) {
    return null;
  }

  return <>{children}</>;
}
