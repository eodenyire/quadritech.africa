import { useState } from "react";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@client/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@client/components/ui/table";
import { ChevronLeft, ChevronRight, FileText } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@client/components/ui/dialog";

interface AuditLogProps {
  workspaceId: number;
}

const ACTIONS = [
  { value: "create", label: "Create" },
  { value: "update", label: "Update" },
  { value: "delete", label: "Delete" },
  { value: "archive", label: "Archive" },
  { value: "invite_member", label: "Invite Member" },
  { value: "remove_member", label: "Remove Member" },
  { value: "update_role", label: "Update Role" },
  { value: "allocate_resource", label: "Allocate Resource" },
  { value: "update_settings", label: "Update Settings" },
];

export function AuditLog({ workspaceId }: AuditLogProps) {
  const [selectedAction, setSelectedAction] = useState("");
  const [selectedEntry, setSelectedEntry] = useState<any | null>(null);
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data: auditLogs, isLoading } = trpc.workspace.audit.list.useQuery({
    workspaceId,
    action: selectedAction as any,
    limit,
    offset: page * limit,
  });

  const getActionBadgeColor = (action: string) => {
    switch (action) {
      case "create":
        return "bg-green-100 text-green-800";
      case "update":
        return "bg-blue-100 text-blue-800";
      case "delete":
      case "archive":
        return "bg-red-100 text-red-800";
      case "invite_member":
      case "remove_member":
      case "update_role":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getActionLabel = (action: string) => {
    return ACTIONS.find((a) => a.value === action)?.label || action;
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Select value={selectedAction} onValueChange={setSelectedAction}>
          <SelectTrigger className="w-56">
            <SelectValue placeholder="Filter by action" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Actions</SelectItem>
            {ACTIONS.map((action) => (
              <SelectItem key={action.value} value={action.value}>
                {action.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading audit log...</div>
      ) : auditLogs && auditLogs.length > 0 ? (
        <>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Resource</TableHead>
                  <TableHead>Actor</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm">
                      {new Date(entry.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionBadgeColor(entry.action)}`}>
                        {getActionLabel(entry.action)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="font-medium capitalize">{entry.resourceType}</div>
                        {entry.resourceId && (
                          <code className="text-xs bg-muted px-2 py-1 rounded">{entry.resourceId}</code>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {entry.actorId ? (
                        <code className="text-xs bg-muted px-2 py-1 rounded">{entry.actorId}</code>
                      ) : (
                        <span className="text-muted-foreground">System</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedEntry(entry)}
                      >
                        <FileText className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
              Showing {page * limit + 1} - {Math.min((page + 1) * limit, 10000)} entries
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page + 1)}
                disabled={!auditLogs || auditLogs.length < limit}
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          No audit log entries found
        </div>
      )}

      {selectedEntry && (
        <Dialog open={!!selectedEntry} onOpenChange={() => setSelectedEntry(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Audit Log Entry Details</DialogTitle>
              <DialogDescription>
                {new Date(selectedEntry.timestamp).toLocaleString()}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold text-sm mb-1">Action</h4>
                <p className="text-sm text-muted-foreground">
                  {getActionLabel(selectedEntry.action)}
                </p>
              </div>
              <div>
                <h4 className="font-semibold text-sm mb-1">Resource</h4>
                <p className="text-sm text-muted-foreground capitalize">
                  {selectedEntry.resourceType}
                  {selectedEntry.resourceId && ` (${selectedEntry.resourceId})`}
                </p>
              </div>
              {selectedEntry.metadata && (
                <div>
                  <h4 className="font-semibold text-sm mb-1">Metadata</h4>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">
                    {JSON.stringify(selectedEntry.metadata, null, 2)}
                  </pre>
                </div>
              )}
              {selectedEntry.changes && (
                <div>
                  <h4 className="font-semibold text-sm mb-1">Changes</h4>
                  <pre className="text-xs bg-muted p-2 rounded overflow-auto max-h-40">
                    {JSON.stringify(selectedEntry.changes, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
