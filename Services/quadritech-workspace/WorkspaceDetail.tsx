import { useState } from "react";
import { useRoute, useNavigate } from "wouter";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@client/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@client/components/ui/tabs";
import { MemberManagement } from "./MemberManagement";
import { ResourceAllocation } from "./ResourceAllocation";
import { AuditLog } from "./AuditLog";
import { WorkspaceForm } from "./WorkspaceForm";
import { Archive, Settings, Users, TrendingUp, History } from "lucide-react";

export function WorkspaceDetail() {
  const navigate = useNavigate();
  const [, params] = useRoute("/workspaces/:id");
  const workspaceId = parseInt(params?.id as string);

  const { data: workspace, isLoading, refetch } = trpc.workspace.getById.useQuery(
    { id: workspaceId },
    { enabled: !isNaN(workspaceId) }
  );

  const archiveMutation = trpc.workspace.archive.useMutation({
    onSuccess: () => {
      refetch();
      navigate("/workspaces");
    },
  });

  if (isLoading) {
    return <div className="text-center py-8">Loading workspace...</div>;
  }

  if (!workspace) {
    return <div className="text-center py-8">Workspace not found</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{workspace.name}</h1>
          <p className="text-muted-foreground mt-2">{workspace.description}</p>
          <div className="text-sm text-muted-foreground mt-2">
            Created {new Date(workspace.createdAt as any).toLocaleDateString()}
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => archiveMutation.mutate({ id: workspaceId })}
            disabled={archiveMutation.isPending}
          >
            <Archive className="w-4 h-4 mr-2" />
            {archiveMutation.isPending ? "Archiving..." : "Archive"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Members</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{(workspace as any).memberCount || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
              {workspace.archived ? "Archived" : "Active"}
            </span>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Slug</CardTitle>
          </CardHeader>
          <CardContent>
            <code className="text-sm bg-muted px-2 py-1 rounded">{workspace.slug}</code>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Updated</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-muted-foreground">
              {new Date(workspace.updatedAt as any).toLocaleDateString()}
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="members" className="w-full">
        <TabsList>
          <TabsTrigger value="members" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Members
          </TabsTrigger>
          <TabsTrigger value="resources" className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4" />
            Resources
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <History className="w-4 h-4" />
            Audit Log
          </TabsTrigger>
          <TabsTrigger value="settings" className="flex items-center gap-2">
            <Settings className="w-4 h-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="members" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Team Members</CardTitle>
              <CardDescription>Manage workspace members and roles</CardDescription>
            </CardHeader>
            <CardContent>
              <MemberManagement workspaceId={workspaceId} onMemberUpdated={() => refetch()} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="resources" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Resource Allocation</CardTitle>
              <CardDescription>View and manage resource allocations</CardDescription>
            </CardHeader>
            <CardContent>
              <ResourceAllocation workspaceId={workspaceId} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Audit Log</CardTitle>
              <CardDescription>Complete action history for this workspace</CardDescription>
            </CardHeader>
            <CardContent>
              <AuditLog workspaceId={workspaceId} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Workspace Settings</CardTitle>
              <CardDescription>Configure workspace behavior and preferences</CardDescription>
            </CardHeader>
            <CardContent>
              <WorkspaceForm workspaceId={workspaceId} onSuccess={() => refetch()} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
