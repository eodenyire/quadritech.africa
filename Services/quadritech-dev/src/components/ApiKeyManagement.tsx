import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Button } from '@ui/button';
import { Input } from '@ui/input';
import { Badge } from '@ui/badge';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '@ui/alert-dialog';

interface ApiCredential {
  id: string;
  name: string;
  apiKey: string;
  apiSecret: string;
  scopes: string[];
  status: string;
  createdAt: Date;
  createdBy: string;
}

interface ApiKeyManagementProps {
  workspaceId: string;
  appId: string;
  userId: string;
}

export const ApiKeyManagement: React.FC<ApiKeyManagementProps> = ({
  workspaceId,
  appId,
  userId,
}) => {
  const [credentials, setCredentials] = useState<ApiCredential[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewKeyForm, setShowNewKeyForm] = useState(false);
  const [newKey, setNewKey] = useState({
    name: '',
    scopes: [] as string[],
  });
  const [showSecret, setShowSecret] = useState<string | null>(null);
  const [revokeConfirm, setRevokeConfirm] = useState<string | null>(null);

  useEffect(() => {
    fetchCredentials();
  }, [appId]);

  const fetchCredentials = async () => {
    try {
      setLoading(true);
      const response = await fetch(
        `/admin/dev/credentials?appId=${appId}&workspaceId=${workspaceId}`
      );
      const result = await response.json();
      setCredentials(result.data || []);
    } catch (error) {
      console.error('Failed to fetch credentials:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateKey = async () => {
    try {
      const response = await fetch('/admin/dev/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newKey,
          appId,
          workspaceId,
          userId,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        setCredentials([...credentials, result.data]);
        setNewKey({ name: '', scopes: [] });
        setShowNewKeyForm(false);
        // Show secret briefly
        setShowSecret(result.data.id);
        setTimeout(() => setShowSecret(null), 30000); // Hide after 30s
      }
    } catch (error) {
      console.error('Failed to create key:', error);
    }
  };

  const handleRevokeKey = async (credentialId: string) => {
    try {
      const response = await fetch(`/admin/dev/credentials/${credentialId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.ok) {
        setCredentials(
          credentials.filter((c) => c.id !== credentialId)
        );
        setRevokeConfirm(null);
      }
    } catch (error) {
      console.error('Failed to revoke key:', error);
    }
  };

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const availableScopes = [
    'read:products',
    'read:endpoints',
    'write:endpoints',
    'read:usage',
    'manage:credentials',
    'admin:all',
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">API Keys & Credentials</h2>
        <Button
          onClick={() => setShowNewKeyForm(!showNewKeyForm)}
          className="bg-blue-600 hover:bg-blue-700"
        >
          + Generate Key
        </Button>
      </div>

      {showNewKeyForm && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-lg">Generate New API Key</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Key Name (e.g., Production, Development)"
              value={newKey.name}
              onChange={(e) => setNewKey({ ...newKey, name: e.target.value })}
            />

            <div>
              <label className="block text-sm font-medium mb-2">Scopes</label>
              <div className="space-y-2">
                {availableScopes.map((scope) => (
                  <label key={scope} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={newKey.scopes.includes(scope)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setNewKey({
                            ...newKey,
                            scopes: [...newKey.scopes, scope],
                          });
                        } else {
                          setNewKey({
                            ...newKey,
                            scopes: newKey.scopes.filter((s) => s !== scope),
                          });
                        }
                      }}
                      className="mr-2"
                    />
                    <span className="text-sm">{scope}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleCreateKey}
                className="bg-green-600 hover:bg-green-700"
              >
                Generate
              </Button>
              <Button
                onClick={() => setShowNewKeyForm(false)}
                variant="outline"
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : credentials.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            No API keys yet. Generate your first key to get started.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {credentials.map((cred) => (
            <Card
              key={cred.id}
              className="hover:bg-gray-50 transition-colors"
            >
              <CardContent className="py-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{cred.name}</h3>
                      <Badge variant="secondary">{cred.status}</Badge>
                      <span className="text-xs text-gray-500">
                        {new Date(cred.createdAt).toLocaleDateString()}
                      </span>
                    </div>

                    <div className="space-y-2 mt-3">
                      <div className="flex items-center gap-2 bg-gray-50 p-2 rounded">
                        <code className="text-xs font-mono flex-1 truncate">
                          {cred.apiKey}
                        </code>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleCopyToClipboard(cred.apiKey)}
                          className="h-6 px-2"
                        >
                          Copy
                        </Button>
                      </div>

                      {showSecret === cred.id && (
                        <div className="flex items-center gap-2 bg-yellow-50 p-2 rounded border border-yellow-200">
                          <code className="text-xs font-mono flex-1 truncate">
                            {cred.apiSecret}
                          </code>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCopyToClipboard(cred.apiSecret)}
                            className="h-6 px-2"
                          >
                            Copy
                          </Button>
                        </div>
                      )}

                      {cred.scopes.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {cred.scopes.map((scope) => (
                            <Badge
                              key={scope}
                              variant="outline"
                              className="text-xs"
                            >
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => setRevokeConfirm(cred.id)}
                    className="ml-2"
                  >
                    Revoke
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog
        open={!!revokeConfirm}
        onOpenChange={(open) => !open && setRevokeConfirm(null)}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Revoke API Key?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. Applications using this key will stop
            working immediately.
          </AlertDialogDescription>
          <div className="flex justify-end gap-2">
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() =>
                revokeConfirm && handleRevokeKey(revokeConfirm)
              }
              className="bg-red-600 hover:bg-red-700"
            >
              Revoke
            </AlertDialogAction>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ApiKeyManagement;
