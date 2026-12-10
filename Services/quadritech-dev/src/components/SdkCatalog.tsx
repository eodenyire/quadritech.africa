import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@ui/card';
import { Button } from '@ui/button';
import { Badge } from '@ui/badge';

interface SdkPackage {
  id: string;
  language: string;
  packageName: string;
  latestVersion: string;
  downloadUrl: string;
  documentation: string;
  status: string;
}

interface SdkCatalogProps {
  workspaceId: string;
  productId: string;
}

export const SdkCatalog: React.FC<SdkCatalogProps> = ({
  workspaceId,
  productId,
}) => {
  const [sdks, setSdks] = useState<SdkPackage[]>([
    {
      id: '1',
      language: 'JavaScript/TypeScript',
      packageName: '@quadritech/api-sdk',
      latestVersion: '1.4.2',
      downloadUrl: 'https://www.npmjs.com/package/@quadritech/api-sdk',
      documentation: '/docs/sdk/javascript',
      status: 'stable',
    },
    {
      id: '2',
      language: 'Python',
      packageName: 'quadritech-api-sdk',
      latestVersion: '1.3.1',
      downloadUrl: 'https://pypi.org/project/quadritech-api-sdk',
      documentation: '/docs/sdk/python',
      status: 'stable',
    },
    {
      id: '3',
      language: 'Java',
      packageName: 'com.quadritech:api-sdk',
      latestVersion: '1.2.5',
      downloadUrl: 'https://mvnrepository.com/artifact/com.quadritech/api-sdk',
      documentation: '/docs/sdk/java',
      status: 'stable',
    },
    {
      id: '4',
      language: 'Go',
      packageName: 'github.com/quadritech/go-sdk',
      latestVersion: '1.1.3',
      downloadUrl: 'https://pkg.go.dev/github.com/quadritech/go-sdk',
      documentation: '/docs/sdk/go',
      status: 'stable',
    },
    {
      id: '5',
      language: 'PHP',
      packageName: 'quadritech/api-sdk',
      latestVersion: '1.0.8',
      downloadUrl: 'https://packagist.org/packages/quadritech/api-sdk',
      documentation: '/docs/sdk/php',
      status: 'stable',
    },
    {
      id: '6',
      language: 'Ruby',
      packageName: 'quadritech_sdk',
      latestVersion: '0.9.2',
      downloadUrl: 'https://rubygems.org/gems/quadritech_sdk',
      documentation: '/docs/sdk/ruby',
      status: 'beta',
    },
  ]);

  const [selectedSdk, setSelectedSdk] = useState<SdkPackage | null>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  const getStatusColor = (status: string) => {
    return status === 'stable'
      ? 'bg-green-100 text-green-800'
      : 'bg-yellow-100 text-yellow-800';
  };

  const getInstallCommand = (sdk: SdkPackage) => {
    const commands: Record<string, string> = {
      'JavaScript/TypeScript': `npm install ${sdk.packageName}`,
      Python: `pip install ${sdk.packageName}`,
      Java: `<!-- Add to pom.xml -->\n<dependency>\n  <groupId>com.quadritech</groupId>\n  <artifactId>api-sdk</artifactId>\n  <version>${sdk.latestVersion}</version>\n</dependency>`,
      Go: `go get ${sdk.packageName}`,
      PHP: `composer require ${sdk.packageName}`,
      Ruby: `gem install ${sdk.packageName}`,
    };
    return commands[sdk.language] || 'See documentation for installation steps.';
  };

  const getUsageExample = (language: string) => {
    const examples: Record<string, string> = {
      'JavaScript/TypeScript': `const { QuadritechAPI } = require('@quadritech/api-sdk');\n\nconst api = new QuadritechAPI({\n  apiKey: 'your_api_key',\n  apiSecret: 'your_api_secret'\n});\n\nawait api.products.list();`,
      Python: `from quadritech import QuadritechAPI\n\napi = QuadritechAPI(\n  api_key='your_api_key',\n  api_secret='your_api_secret'\n)\n\napi.products.list()`,
      Java: `import com.quadritech.api.QuadritechAPI;\n\nQuadritechAPI api = QuadritechAPI.builder()\n  .apiKey("your_api_key")\n  .apiSecret("your_api_secret")\n  .build();\n\napi.products().list();`,
      Go: `import "github.com/quadritech/go-sdk"\n\nclient := sdk.New("your_api_key", "your_api_secret")\nproducts, err := client.Products.List()`,
      PHP: `use Quadritech\\API\\Client;\n\n$client = new Client('your_api_key', 'your_api_secret');\n$products = $client->products->list();`,
      Ruby: `require 'quadritech_sdk'\n\nclient = QuadritechSDK::Client.new(\n  api_key: 'your_api_key',\n  api_secret: 'your_api_secret'\n)\n\nclient.products.list`,
    };
    return examples[language] || 'See documentation for usage examples.';
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">SDK Catalog</h2>
        <p className="text-gray-600">
          Official SDKs for integrating with the Quadritech API across multiple
          programming languages.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sdks.map((sdk) => (
          <Card
            key={sdk.id}
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => {
              setSelectedSdk(sdk);
              setShowInstallGuide(true);
            }}
          >
            <CardHeader>
              <div className="flex justify-between items-start">
                <div>
                  <CardTitle className="text-lg">{sdk.language}</CardTitle>
                  <p className="text-sm text-gray-600 font-mono">
                    {sdk.packageName}
                  </p>
                </div>
                <Badge className={getStatusColor(sdk.status)}>
                  {sdk.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="bg-gray-50 p-2 rounded font-mono text-xs">
                v{sdk.latestVersion}
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs flex-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(sdk.downloadUrl);
                  }}
                >
                  View Package
                </Button>
                <Button
                  size="sm"
                  className="text-xs flex-1 bg-blue-600 hover:bg-blue-700"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSdk(sdk);
                    setShowInstallGuide(true);
                  }}
                >
                  Install
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Installation Guide Modal */}
      {showInstallGuide && selectedSdk && (
        <Card className="border-blue-200 bg-blue-50 relative">
          <button
            onClick={() => setShowInstallGuide(false)}
            className="absolute top-4 right-4 text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
          <CardHeader>
            <CardTitle>Installation Guide - {selectedSdk.language}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Install Command */}
            <div>
              <h4 className="font-semibold mb-2">1. Installation Command</h4>
              <div className="bg-gray-800 text-gray-100 p-3 rounded font-mono text-sm overflow-auto">
                <pre>{getInstallCommand(selectedSdk)}</pre>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() =>
                  navigator.clipboard.writeText(getInstallCommand(selectedSdk))
                }
              >
                Copy Command
              </Button>
            </div>

            {/* Usage Example */}
            <div>
              <h4 className="font-semibold mb-2">2. Basic Usage</h4>
              <div className="bg-gray-800 text-gray-100 p-3 rounded font-mono text-sm overflow-auto max-h-48">
                <pre>{getUsageExample(selectedSdk.language)}</pre>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="mt-2"
                onClick={() =>
                  navigator.clipboard.writeText(
                    getUsageExample(selectedSdk.language)
                  )
                }
              >
                Copy Code
              </Button>
            </div>

            {/* Documentation Link */}
            <div>
              <h4 className="font-semibold mb-2">3. Full Documentation</h4>
              <Button
                variant="outline"
                onClick={() =>
                  window.open(selectedSdk.documentation, '_blank')
                }
                className="w-full"
              >
                View Complete Documentation →
              </Button>
            </div>

            {/* Features List */}
            <div>
              <h4 className="font-semibold mb-2">Features</h4>
              <ul className="space-y-1 text-sm">
                <li>✓ Full API coverage</li>
                <li>✓ Automatic retry logic</li>
                <li>✓ Type definitions</li>
                <li>✓ Request logging</li>
                <li>✓ Rate limit handling</li>
                <li>✓ Error handling</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default SdkCatalog;
