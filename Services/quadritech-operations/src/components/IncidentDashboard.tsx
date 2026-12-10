import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Incident {
  id: number;
  title: string;
  severity: string;
  status: string;
  assignedTo?: number;
  createdAt: string;
  resolvedAt?: string;
}

interface IncidentDashboardProps {
  incidents: Incident[];
  onCreateIncident: (title: string, description: string, severity: string) => Promise<void>;
  onUpdateIncident: (id: number, status: string) => Promise<void>;
}

export const IncidentDashboard: React.FC<IncidentDashboardProps> = ({
  incidents,
  onCreateIncident,
  onUpdateIncident,
}) => {
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newSeverity, setNewSeverity] = useState("high");
  const [creating, setCreating] = useState(false);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      await onCreateIncident(newTitle, newDescription, newSeverity);
      setNewTitle("");
      setNewDescription("");
      setNewSeverity("high");
    } finally {
      setCreating(false);
    }
  };

  const severityColor = {
    critical: "bg-red-100 text-red-800",
    high: "bg-orange-100 text-orange-800",
    medium: "bg-yellow-100 text-yellow-800",
    low: "bg-green-100 text-green-800",
  };

  const statusBadge = (status: string) => {
    const colorMap = {
      open: "bg-red-50 border-red-200",
      investigating: "bg-yellow-50 border-yellow-200",
      identified: "bg-blue-50 border-blue-200",
      resolved: "bg-green-50 border-green-200",
      closed: "bg-gray-50 border-gray-200",
    };
    return colorMap[status as keyof typeof colorMap] || "bg-gray-50";
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-gray-600">Open Incidents</p>
          <p className="text-2xl font-bold">
            {incidents.filter((i) => i.status === "open").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-600">Critical</p>
          <p className="text-2xl font-bold text-red-600">
            {incidents.filter((i) => i.severity === "critical").length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-600">In Progress</p>
          <p className="text-2xl font-bold">
            {incidents.filter((i) => ["investigating", "identified"].includes(i.status)).length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-sm text-gray-600">Resolved</p>
          <p className="text-2xl font-bold text-green-600">
            {incidents.filter((i) => i.status === "resolved").length}
          </p>
        </Card>
      </div>

      {/* Create Button */}
      <Dialog>
        <DialogTrigger asChild>
          <Button>Create Incident</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report New Incident</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Title</label>
              <Input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Incident title"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <textarea
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Detailed description"
                className="w-full px-3 py-2 border rounded-lg text-sm"
                rows={4}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Severity</label>
              <select
                value={newSeverity}
                onChange={(e) => setNewSeverity(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg"
              >
                <option>critical</option>
                <option>high</option>
                <option>medium</option>
                <option>low</option>
              </select>
            </div>
            <Button
              onClick={handleCreate}
              disabled={!newTitle.trim() || creating}
              className="w-full"
            >
              {creating ? "Creating..." : "Create Incident"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Incidents List */}
      <Card className="p-6">
        <h3 className="font-semibold mb-4">Recent Incidents</h3>
        <div className="space-y-3">
          {incidents.length === 0 ? (
            <p className="text-sm text-gray-500">No incidents</p>
          ) : (
            incidents.map((incident) => (
              <div
                key={incident.id}
                className={`p-4 border rounded-lg ${statusBadge(incident.status)}`}
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h4 className="font-medium">{incident.title}</h4>
                    <p className="text-sm text-gray-600 mt-1">
                      Created: {new Date(incident.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge className={severityColor[incident.severity as keyof typeof severityColor]}>
                      {incident.severity}
                    </Badge>
                    <Badge variant="outline">{incident.status}</Badge>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
};
