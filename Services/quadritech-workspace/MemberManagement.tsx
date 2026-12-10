import { useState } from "react";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import { Input } from "@client/components/ui/input";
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
import { Plus, Trash2, Edit2 } from "lucide-react";
import { toast } from "sonner";

interface MemberManagementProps {
  workspaceId: number;
  onMemberUpdated: () => void;
}

export function MemberManagement({ workspaceId, onMemberUpdated }: MemberManagementProps) {
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [editingRole, setEditingRole] = useState<"member" | "admin" | "owner" | "">("");

  const { data: members, isLoading, refetch } = trpc.workspace.members.list.useQuery({
    workspaceId,
    limit: 100,
  });

  const inviteMutation = trpc.workspace.members.invite.useMutation({
    onSuccess: () => {
      toast.success("Invitation sent successfully");
      setInviteEmail("");
      refetch();
      onMemberUpdated();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to invite member");
    },
  });

  const updateRoleMutation = trpc.workspace.members.updateRole.useMutation({
    onSuccess: () => {
      toast.success("Role updated successfully");
      setEditingUserId(null);
      refetch();
      onMemberUpdated();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update role");
    },
  });

  const removeMutation = trpc.workspace.members.remove.useMutation({
    onSuccess: () => {
      toast.success("Member removed successfully");
      refetch();
      onMemberUpdated();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to remove member");
    },
  });

  const handleInvite = async () => {
    if (!inviteEmail) {
      toast.error("Please enter an email address");
      return;
    }
    inviteMutation.mutate({
      workspaceId,
      email: inviteEmail,
      role: inviteRole,
    });
  };

  const handleUpdateRole = (userId: number, newRole: "member" | "admin" | "owner") => {
    updateRoleMutation.mutate({
      workspaceId,
      userId,
      role: newRole,
    });
  };

  const handleRemove = (userId: number) => {
    if (confirm("Are you sure you want to remove this member?")) {
      removeMutation.mutate({
        workspaceId,
        userId,
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-muted p-4 rounded-lg space-y-4">
        <h3 className="font-semibold">Invite New Member</h3>
        <div className="flex gap-2">
          <Input
            type="email"
            placeholder="Enter email address"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            className="flex-1"
          />
          <Select value={inviteRole} onValueChange={(v) => setInviteRole(v as "member" | "admin")}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="member">Member</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
            </SelectContent>
          </Select>
          <Button
            onClick={handleInvite}
            disabled={inviteMutation.isPending}
            className="gap-2"
          >
            <Plus className="w-4 h-4" />
            {inviteMutation.isPending ? "Inviting..." : "Invite"}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-8">Loading members...</div>
      ) : members && members.length > 0 ? (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Permissions</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {members.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">
                    <code className="text-sm bg-muted px-2 py-1 rounded">{member.userId}</code>
                  </TableCell>
                  <TableCell>
                    {editingUserId === member.userId ? (
                      <Select
                        value={editingRole}
                        onValueChange={(v) => setEditingRole(v as "member" | "admin" | "owner")}
                      >
                        <SelectTrigger className="w-32">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="member">Member</SelectItem>
                          <SelectItem value="admin">Admin</SelectItem>
                          <SelectItem value="owner">Owner</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 capitalize">
                        {member.role}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {member.joinedAt
                      ? new Date(member.joinedAt).toLocaleDateString()
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {member.permissions.length > 0 ? (
                      <span className="text-xs">{member.permissions.length} custom</span>
                    ) : (
                      <span className="text-xs text-muted-foreground">Default</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    {editingUserId === member.userId ? (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            handleUpdateRole(
                              member.userId,
                              editingRole as "member" | "admin" | "owner"
                            )
                          }
                          disabled={updateRoleMutation.isPending}
                        >
                          Save
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditingUserId(null)}
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditingUserId(member.userId);
                            setEditingRole(member.role);
                          }}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleRemove(member.userId)}
                          disabled={removeMutation.isPending}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        <div className="text-center py-8 text-muted-foreground">
          No members yet. Invite someone to get started.
        </div>
      )}
    </div>
  );
}
