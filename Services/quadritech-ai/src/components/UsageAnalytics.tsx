import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface UsageData {
  totalMessages: number;
  totalTokens: number;
  totalCost: number;
  date: string;
}

interface UsageAnalyticsProps {
  data: UsageData[];
  timeRange: "7d" | "30d" | "90d" | "1y";
  onTimeRangeChange: (range: "7d" | "30d" | "90d" | "1y") => void;
}

export const UsageAnalytics: React.FC<UsageAnalyticsProps> = ({
  data,
  timeRange,
  onTimeRangeChange,
}) => {
  const totals = {
    messages: data.reduce((sum, d) => sum + d.totalMessages, 0),
    tokens: data.reduce((sum, d) => sum + d.totalTokens, 0),
    cost: data.reduce((sum, d) => sum + parseFloat(String(d.totalCost)), 0),
  };

  const average = {
    messagesPerDay: (totals.messages / data.length).toFixed(1),
    tokensPerDay: (totals.tokens / data.length).toFixed(0),
    costPerDay: (totals.cost / data.length).toFixed(4),
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Usage Analytics</h3>
        <div className="flex gap-2">
          {["7d", "30d", "90d", "1y"].map((range) => (
            <Badge
              key={range}
              variant={timeRange === range ? "default" : "outline"}
              className="cursor-pointer"
              onClick={() => onTimeRangeChange(range as "7d" | "30d" | "90d" | "1y")}
            >
              {range}
            </Badge>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Total Messages</p>
          <p className="text-2xl font-bold">{totals.messages.toLocaleString()}</p>
          <p className="text-xs text-gray-500">{average.messagesPerDay}/day avg</p>
        </Card>

        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Total Tokens</p>
          <p className="text-2xl font-bold">{totals.tokens.toLocaleString()}</p>
          <p className="text-xs text-gray-500">{average.tokensPerDay}/day avg</p>
        </Card>

        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Total Cost</p>
          <p className="text-2xl font-bold">${totals.cost.toFixed(2)}</p>
          <p className="text-xs text-gray-500">${average.costPerDay}/day avg</p>
        </Card>

        <Card className="p-4 space-y-2">
          <p className="text-sm text-gray-600">Days Recorded</p>
          <p className="text-2xl font-bold">{data.length}</p>
          <p className="text-xs text-gray-500">Last {timeRange}</p>
        </Card>
      </div>

      <Card className="p-4">
        <h4 className="font-semibold mb-4">Daily Breakdown</h4>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {data.map((day) => (
            <div
              key={day.date}
              className="flex justify-between items-center py-2 border-b text-sm"
            >
              <span className="text-gray-600">{new Date(day.date).toLocaleDateString()}</span>
              <div className="flex gap-4 text-right">
                <span>{day.totalMessages} msgs</span>
                <span>{day.totalTokens} tokens</span>
                <span className="font-medium">${parseFloat(String(day.totalCost)).toFixed(2)}</span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
