import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Badge } from '@ui/badge';

interface UsageData {
  totalRequests: number;
  totalErrors: number;
  avgResponseTime: number;
  errorRate: string;
}

interface QuotaData {
  id: string;
  appId: string;
  requestsPerDay: number;
  requestsPerMonth: number;
  concurrentRequests: number;
}

interface UsageAnalyticsProps {
  workspaceId: string;
  appId: string;
}

export const UsageAnalytics: React.FC<UsageAnalyticsProps> = ({
  workspaceId,
  appId,
}) => {
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [quotas, setQuotas] = useState<QuotaData[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'1d' | '7d' | '30d'>('30d');

  useEffect(() => {
    fetchUsageData();
    fetchQuotas();
  }, [appId, period]);

  const fetchUsageData = async () => {
    try {
      const response = await fetch(
        `/admin/dev/usage?appId=${appId}&workspaceId=${workspaceId}&period=${period}`
      );
      const result = await response.json();
      setUsage(result.data);
    } catch (error) {
      console.error('Failed to fetch usage data:', error);
    }
  };

  const fetchQuotas = async () => {
    try {
      const response = await fetch(
        `/admin/dev/quotas?appId=${appId}&workspaceId=${workspaceId}`
      );
      const result = await response.json();
      setQuotas(result.data || []);
    } catch (error) {
      console.error('Failed to fetch quotas:', error);
    } finally {
      setLoading(false);
    }
  };

  const getHealthStatus = (errorRate: number) => {
    if (errorRate < 1) return { label: 'Excellent', color: 'bg-green-100 text-green-800' };
    if (errorRate < 5) return { label: 'Good', color: 'bg-blue-100 text-blue-800' };
    if (errorRate < 10) return { label: 'Warning', color: 'bg-yellow-100 text-yellow-800' };
    return { label: 'Critical', color: 'bg-red-100 text-red-800' };
  };

  if (loading) {
    return <div className="text-center py-8">Loading...</div>;
  }

  const errorRateNum = parseFloat(usage?.errorRate || '0');
  const health = getHealthStatus(errorRateNum);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Usage Analytics</h2>
        <div className="flex gap-2">
          {(['1d', '7d', '30d'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1 rounded text-sm ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Total Requests
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{usage?.totalRequests || 0}</div>
            <p className="text-xs text-gray-500 mt-1">In {period}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Errors
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-red-600">
              {usage?.totalErrors || 0}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {usage?.errorRate || '0'}% error rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Avg Response Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{usage?.avgResponseTime || 0}</div>
            <p className="text-xs text-gray-500 mt-1">milliseconds</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">
              Health Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Badge className={health.color}>{health.label}</Badge>
            <p className="text-xs text-gray-500 mt-2">
              {errorRateNum < 5 ? '✓ All good' : '! Check endpoints'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quota Information */}
      {quotas.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Rate Limits & Quotas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {quotas.map((quota) => (
                <div key={quota.id} className="space-y-3">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">
                        Requests per Day
                      </span>
                      <span className="text-sm text-gray-600">
                        {quota.requestsPerDay.toLocaleString()} limit
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min(
                            ((usage?.totalRequests || 0) /
                              quota.requestsPerDay) *
                              100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">
                        Requests per Month
                      </span>
                      <span className="text-sm text-gray-600">
                        {quota.requestsPerMonth.toLocaleString()} limit
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full"
                        style={{
                          width: `${Math.min(
                            ((usage?.totalRequests || 0) /
                              quota.requestsPerMonth) *
                              100,
                            100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">
                        Concurrent Requests
                      </span>
                      <span className="text-sm text-gray-600">
                        {quota.concurrentRequests} max
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-purple-600 h-2 rounded-full"
                        style={{ width: '35%' }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Performance Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Insights</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 p-3 bg-blue-50 rounded">
            <span className="text-blue-600 font-bold">ℹ</span>
            <div>
              <p className="font-medium text-sm">Response Time</p>
              <p className="text-xs text-gray-600">
                Your average response time of {usage?.avgResponseTime}ms is{' '}
                {(usage?.avgResponseTime || 0) < 200
                  ? 'excellent'
                  : (usage?.avgResponseTime || 0) < 500
                  ? 'good'
                  : 'could be improved'}
                .
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 bg-green-50 rounded">
            <span className="text-green-600 font-bold">✓</span>
            <div>
              <p className="font-medium text-sm">Reliability</p>
              <p className="text-xs text-gray-600">
                Your API has a {100 - errorRateNum}% uptime rate. Great job!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UsageAnalytics;
