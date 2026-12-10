import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trpc } from "@client/utils/trpc";
import { Button } from "@client/components/ui/button";
import { Input } from "@client/components/ui/input";
import { Textarea } from "@client/components/ui/textarea";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@client/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@client/components/ui/select";
import { Switch } from "@client/components/ui/switch";
import { toast } from "sonner";

interface WorkspaceFormProps {
  workspaceId?: number;
  onSuccess?: () => void;
}

const workspaceFormSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  allowPublicAccess: z.boolean().optional(),
  requireTwoFactor: z.boolean().optional(),
  defaultRole: z.enum(["member", "viewer"]).optional(),
  invitationExpiry: z.number().int().min(1).max(365).optional(),
  maxMembers: z.number().int().min(-1).optional(),
});

type WorkspaceFormValues = z.infer<typeof workspaceFormSchema>;

export function WorkspaceForm({ workspaceId, onSuccess }: WorkspaceFormProps) {
  const [isLoading, setIsLoading] = useState(false);

  const form = useForm<WorkspaceFormValues>({
    resolver: zodResolver(workspaceFormSchema),
    defaultValues: {
      name: "",
      description: "",
      allowPublicAccess: false,
      requireTwoFactor: false,
      defaultRole: "member",
      invitationExpiry: 30,
      maxMembers: -1,
    },
  });

  const { data: settings } = trpc.workspace.settings.get.useQuery(
    { workspaceId: workspaceId || 0 },
    { enabled: !!workspaceId }
  );

  const createMutation = trpc.workspace.create.useMutation({
    onSuccess: () => {
      toast.success("Workspace created successfully");
      form.reset();
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create workspace");
    },
  });

  const updateMutation = trpc.workspace.update.useMutation({
    onSuccess: () => {
      toast.success("Workspace updated successfully");
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update workspace");
    },
  });

  const updateSettingsMutation = trpc.workspace.settings.update.useMutation({
    onSuccess: () => {
      toast.success("Settings updated successfully");
      onSuccess?.();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to update settings");
    },
  });

  async function onSubmit(values: WorkspaceFormValues) {
    setIsLoading(true);
    try {
      if (!workspaceId) {
        // Create new workspace
        await createMutation.mutateAsync({
          name: values.name,
          description: values.description,
          settings: {
            allowPublicAccess: values.allowPublicAccess,
            requireTwoFactor: values.requireTwoFactor,
          },
        });
      } else {
        // Update existing workspace
        await updateMutation.mutateAsync({
          id: workspaceId,
          name: values.name,
          description: values.description,
        });

        // Update settings
        await updateSettingsMutation.mutateAsync({
          workspaceId,
          allowPublicAccess: values.allowPublicAccess,
          requireTwoFactor: values.requireTwoFactor,
          defaultRole: values.defaultRole,
          invitationExpiry: values.invitationExpiry,
          maxMembers: values.maxMembers,
        });
      }
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Workspace Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter workspace name" {...field} />
              </FormControl>
              <FormDescription>The name of your workspace</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Enter workspace description"
                  {...field}
                  rows={4}
                />
              </FormControl>
              <FormDescription>Optional description of your workspace</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="border-t pt-6">
          <h3 className="font-semibold mb-4">Security & Access Settings</h3>

          <FormField
            control={form.control}
            name="allowPublicAccess"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 mb-4">
                <div className="space-y-0.5">
                  <FormLabel>Allow Public Access</FormLabel>
                  <FormDescription>Allow non-members to view certain resources</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="requireTwoFactor"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 mb-4">
                <div className="space-y-0.5">
                  <FormLabel>Require Two-Factor Authentication</FormLabel>
                  <FormDescription>All members must use 2FA to access this workspace</FormDescription>
                </div>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="defaultRole"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Default Role for New Members</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="member">Member</SelectItem>
                    <SelectItem value="viewer">Viewer (Read-only)</SelectItem>
                  </SelectContent>
                </Select>
                <FormDescription>Default role assigned to newly invited members</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="border-t pt-6">
          <h3 className="font-semibold mb-4">Membership Settings</h3>

          <FormField
            control={form.control}
            name="invitationExpiry"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Invitation Expiry (days)</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="1"
                    max="365"
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                  />
                </FormControl>
                <FormDescription>How long invitations remain valid</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="maxMembers"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Maximum Members</FormLabel>
                <FormControl>
                  <Input
                    type="number"
                    min="-1"
                    {...field}
                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                  />
                </FormControl>
                <FormDescription>-1 for unlimited members</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button
          type="submit"
          disabled={isLoading || createMutation.isPending || updateMutation.isPending}
          className="w-full"
        >
          {isLoading ? "Saving..." : workspaceId ? "Update Workspace" : "Create Workspace"}
        </Button>
      </form>
    </Form>
  );
}
