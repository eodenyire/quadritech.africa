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

interface Conversation {
  id: number;
  title: string;
  modelId: number;
  messageCount: number;
  totalTokensUsed: number;
  archived: boolean;
  updatedAt: string;
}

interface ConversationListProps {
  conversations: Conversation[];
  selectedId?: number;
  onSelect: (id: number) => void;
  onCreate: (title: string, modelId: number) => Promise<void>;
  onArchive: (id: number) => Promise<void>;
  models: Array<{ id: number; modelName: string }>;
}

export const ConversationList: React.FC<ConversationListProps> = ({
  conversations,
  selectedId,
  onSelect,
  onCreate,
  onArchive,
  models,
}) => {
  const [search, setSearch] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [selectedModel, setSelectedModel] = useState<number>(
    models.length > 0 ? models[0].id : 0
  );
  const [creating, setCreating] = useState(false);

  const filtered = conversations.filter(
    (c) =>
      !c.archived &&
      c.title.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = async () => {
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      await onCreate(newTitle, selectedModel);
      setNewTitle("");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="w-64 bg-gray-50 border-r p-4 h-full flex flex-col space-y-4">
      {/* Header */}
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Conversations</h2>
        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full">New Chat</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Start New Conversation</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Conversation title..."
                />
              </div>
              <div>
                <label className="text-sm font-medium">Model</label>
                <select
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-lg"
                >
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.modelName}
                    </option>
                  ))}
                </select>
              </div>
              <Button
                onClick={handleCreate}
                disabled={!newTitle.trim() || creating}
                className="w-full"
              >
                {creating ? "Creating..." : "Create"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search conversations..."
        className="text-sm"
      />

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto space-y-2">
        {filtered.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-4">No conversations</p>
        ) : (
          filtered.map((conv) => (
            <Card
              key={conv.id}
              className={`p-3 cursor-pointer hover:bg-gray-100 transition ${
                selectedId === conv.id ? "bg-blue-50 border-blue-300" : ""
              }`}
              onClick={() => onSelect(conv.id)}
            >
              <div className="space-y-1">
                <p className="font-medium text-sm truncate">{conv.title}</p>
                <div className="flex gap-2 text-xs text-gray-500">
                  <Badge variant="secondary">{conv.messageCount} msgs</Badge>
                  <Badge variant="secondary">{conv.totalTokensUsed} tokens</Badge>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
