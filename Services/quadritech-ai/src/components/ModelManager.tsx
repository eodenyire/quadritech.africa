import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface AiModel {
  id: number;
  modelName: string;
  provider: string;
  maxTokens: number;
  costPer1kTokens: number;
  isActive: boolean;
}

interface ModelManagerProps {
  models: AiModel[];
  onAddModel: (model: Omit<AiModel, "id">) => Promise<void>;
}

export const ModelManager: React.FC<ModelManagerProps> = ({ models, onAddModel }) => {
  const [newModel, setNewModel] = useState({
    modelName: "",
    provider: "openai",
    maxTokens: 4096,
    costPer1kTokens: 0.002,
  });
  const [adding, setAdding] = useState(false);

  const handleAdd = async () => {
    if (!newModel.modelName.trim()) return;

    setAdding(true);
    try {
      await onAddModel({
        ...newModel,
        isActive: true,
      });
      setNewModel({
        modelName: "",
        provider: "openai",
        maxTokens: 4096,
        costPer1kTokens: 0.002,
      });
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">AI Models</h3>
        <Dialog>
          <DialogTrigger asChild>
            <Button>Add Model</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New AI Model</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Model Name</label>
                <Input
                  value={newModel.modelName}
                  onChange={(e) =>
                    setNewModel({ ...newModel, modelName: e.target.value })
                  }
                  placeholder="gpt-4, claude-3, etc."
                />
              </div>
              <div>
                <label className="text-sm font-medium">Provider</label>
                <select
                  value={newModel.provider}
                  onChange={(e) =>
                    setNewModel({ ...newModel, provider: e.target.value })
                  }
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  <option>openai</option>
                  <option>anthropic</option>
                  <option>google</option>
                  <option>local</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">Max Tokens</label>
                <Input
                  type="number"
                  value={newModel.maxTokens}
                  onChange={(e) =>
                    setNewModel({ ...newModel, maxTokens: Number(e.target.value) })
                  }
                />
              </div>
              <div>
                <label className="text-sm font-medium">Cost per 1k Tokens</label>
                <Input
                  type="number"
                  step="0.00001"
                  value={newModel.costPer1kTokens}
                  onChange={(e) =>
                    setNewModel({
                      ...newModel,
                      costPer1kTokens: Number(e.target.value),
                    })
                  }
                />
              </div>
              <Button
                onClick={handleAdd}
                disabled={!newModel.modelName.trim() || adding}
                className="w-full"
              >
                {adding ? "Adding..." : "Add Model"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {models.map((model) => (
          <Card key={model.id} className="p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-semibold">{model.modelName}</h4>
                <p className="text-sm text-gray-600">{model.provider}</p>
              </div>
              <Badge variant={model.isActive ? "default" : "secondary"}>
                {model.isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-gray-600">Max Tokens</p>
                <p className="font-medium">{model.maxTokens}</p>
              </div>
              <div>
                <p className="text-gray-600">Cost/1k</p>
                <p className="font-medium">${model.costPer1kTokens.toFixed(6)}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};
