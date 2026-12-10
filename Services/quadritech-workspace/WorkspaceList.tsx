import { useState } from "react";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import { Input } from "@client/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@client/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@client/components/ui/table";
import { Plus, Search, Archive, Edit2, ChevronRight } from "lucide-react";
import { useNavigate } from "wouter";

export function WorkspaceList() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  const { data: workspaces, isLoading, refetch } = trpc.workspace.list.useQuery({
    archived: showArchived,
    limit: 50,
  });

  const filteredWorkspaces = workspaces?.filter((ws) =>
    ws.name.toLowerCase().includes(search.toLowerCase())
  ) || [];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Workspaces</h1>
          <p className="text-muted-foreground mt-2">Manage all enterprise workspaces</p>
        </div>
        <Button onClick={() => navigate("/workspaces/new")} size="lg">
          <Plus className="w-4 h-4 mr-2" />
          New Workspace
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Workspace Overview</CardTitle>
          <CardDescription>Search and filter workspaces</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search workspaces..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button
              variant={showArchived ? "default" : "outline"}
              onClick={() => setShowArchived(!showArchived)}
            >
              {showArchived ? "Showing Archived" : "Show All"}
            </Button>
            <Button variant="outline" onClick={() => refetch()}>
              Refresh
            </Button>
          </div>

          {isLoading ? (
            <div className="text-center py-8">Loading workspaces...</div>
          ) : filteredWorkspaces.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No workspaces found</p>
              <Button
                variant="link"
                onClick={() => navigate("/workspaces/new")}
                className="mt-2"
              >
                Create your first workspace
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredWorkspaces.map((workspace) => (
                    <TableRow
                      key={workspace.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/workspaces/${workspace.id}`)}
                    >
                      <TableCell className="font-medium">{workspace.name}</TableCell>
                      <TableCell className="text-muted-foreground">{workspace.slug}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {"memberCount" in workspace ? (workspace as any).memberCount : "—"}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {workspace.createdAt
                          ? new Date(workspace.createdAt).toLocaleDateString()
                          : "—"}
                      </TableCell>
                      <TableCell>
                        {workspace.archived ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                            Archived
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Active
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/workspaces/${workspace.id}`);
                          }}
                        >
                          <ChevronRight className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Workspaces</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredWorkspaces.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {filteredWorkspaces.filter((ws) => !ws.archived).length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Archived</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {filteredWorkspaces.filter((ws) => ws.archived).length}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
