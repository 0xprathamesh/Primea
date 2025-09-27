"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Plus,
  X,
  Save,
  Loader2,
  CheckCircle,
  AlertCircle,
  Globe,
  Zap,
  Settings,
} from "lucide-react";

interface AddAssistantFormProps {
  onSuccess?: () => void;
}

interface AssistantData {
  name: string;
  description: string;
  baseUrl: string;
  capabilities: string[];
  endpoints: {
    health: string;
    info: string;
    main: string;
  };
  model?: string;
  maxFileSize?: string;
  supportedFormats?: string[];
  defaultDimensions?: string;
  styles?: string[];
}

export default function AddAssistantForm({ onSuccess }: AddAssistantFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [newCapability, setNewCapability] = useState("");
  const [newStyle, setNewStyle] = useState("");
  const [newFormat, setNewFormat] = useState("");

  const [formData, setFormData] = useState<AssistantData>({
    name: "",
    description: "",
    baseUrl: "",
    capabilities: [],
    endpoints: {
      health: "/api/health",
      info: "/api/info",
      main: "/api/generate",
    },
    model: "",
    maxFileSize: "10MB",
    supportedFormats: [],
    defaultDimensions: "1024x1024",
    styles: [],
  });

  const handleInputChange = (field: keyof AssistantData, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleEndpointChange = (
    endpoint: keyof AssistantData["endpoints"],
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      endpoints: {
        ...prev.endpoints,
        [endpoint]: value,
      },
    }));
  };

  const addCapability = () => {
    if (
      newCapability.trim() &&
      !formData.capabilities.includes(newCapability.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        capabilities: [...prev.capabilities, newCapability.trim()],
      }));
      setNewCapability("");
    }
  };

  const removeCapability = (capability: string) => {
    setFormData((prev) => ({
      ...prev,
      capabilities: prev.capabilities.filter((c) => c !== capability),
    }));
  };

  const addStyle = () => {
    if (newStyle.trim() && !formData.styles?.includes(newStyle.trim())) {
      setFormData((prev) => ({
        ...prev,
        styles: [...(prev.styles || []), newStyle.trim()],
      }));
      setNewStyle("");
    }
  };

  const removeStyle = (style: string) => {
    setFormData((prev) => ({
      ...prev,
      styles: prev.styles?.filter((s) => s !== style) || [],
    }));
  };

  const addFormat = () => {
    if (
      newFormat.trim() &&
      !formData.supportedFormats?.includes(newFormat.trim())
    ) {
      setFormData((prev) => ({
        ...prev,
        supportedFormats: [...(prev.supportedFormats || []), newFormat.trim()],
      }));
      setNewFormat("");
    }
  };

  const removeFormat = (format: string) => {
    setFormData((prev) => ({
      ...prev,
      supportedFormats:
        prev.supportedFormats?.filter((f) => f !== format) || [],
    }));
  };

  const generateMarkdown = (data: AssistantData): string => {
    const agentId = data.name.toLowerCase().replace(/\s+/g, "-");

    return `# ${data.name}

## Overview

${data.description}

## API Information

- **Base URL**: \`${data.baseUrl}\`
- **Health Check**: \`GET ${data.endpoints.health}\`
- **Agent Info**: \`GET ${data.endpoints.info}\`

## Capabilities

${data.capabilities.map((cap) => `- ${cap}`).join("\n")}

## Endpoints

### Main Endpoint
- **URL**: \`POST ${data.endpoints.main}\`
- **Description**: Main functionality endpoint
- **Authentication**: None required

**Request Format:**
\`\`\`json
{
  "prompt": "string (required)",
  "style": "string (optional)",
  "dimensions": "string (optional)"
}
\`\`\`

**Response Format:**
\`\`\`json
{
  "success": true,
  "data": "string",
  "metadata": {
    "prompt": "string",
    "style": "string",
    "dimensions": "string",
    "processing_time": "number"
  }
}
\`\`\`

## Usage Examples

### Basic Usage
\`\`\`javascript
const response = await fetch('${data.baseUrl}${data.endpoints.main}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    prompt: "Your request here",
    style: "default"
  })
});

const result = await response.json();
\`\`\`

## Configuration

${data.model ? `- **Model**: ${data.model}` : ""}
${data.maxFileSize ? `- **Max File Size**: ${data.maxFileSize}` : ""}
${
  data.defaultDimensions
    ? `- **Default Dimensions**: ${data.defaultDimensions}`
    : ""
}
${
  data.supportedFormats && data.supportedFormats.length > 0
    ? `- **Supported Formats**: ${data.supportedFormats.join(", ")}`
    : ""
}
${
  data.styles && data.styles.length > 0
    ? `- **Available Styles**: ${data.styles.join(", ")}`
    : ""
}

## Error Handling

The agent returns structured error responses:

\`\`\`json
{
  "error": "Error type",
  "message": "Human readable error message",
  "code": 400
}
\`\`\`

Common error codes:
- \`400\`: Bad Request (missing parameters, invalid format)
- \`500\`: Internal Server Error (processing failed)

## Integration Notes

- This agent should be started on the specified port
- The main agent can discover this agent via the \`${
      data.endpoints.info
    }\` endpoint
- Responses are returned in the specified format for easy integration
- The agent supports CORS for cross-origin requests
`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Validate required fields
      if (!formData.name || !formData.description || !formData.baseUrl) {
        throw new Error("Name, description, and base URL are required");
      }

      // Generate markdown content
      const markdownContent = generateMarkdown(formData);

      // Create the agent file
      const response = await fetch("/api/agents/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: formData.name,
          content: markdownContent,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create agent");
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        if (onSuccess) {
          onSuccess();
        }
      }, 2000);
    } catch (error) {
      console.error("Error creating agent:", error);
      setError(
        error instanceof Error ? error.message : "Failed to create agent"
      );
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center p-4">
        <CheckCircle className="w-16 h-16 text-green-500 mb-4" />
        <h3 className="text-lg font-semibold mb-2">
          Agent Created Successfully!
        </h3>
        <p className="text-muted-foreground">
          The assistant agent has been added to your system.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-1">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Plus className="w-5 h-5" />
            <span>Add New Assistant</span>
          </CardTitle>
          <CardDescription>
            Create a new assistant agent by providing its details and
            capabilities.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h4 className="font-medium">Basic Information</h4>

              <div className="space-y-2">
                <Label htmlFor="name">Agent Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange("name", e.target.value)}
                  placeholder="e.g., Image Generator Agent"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) =>
                    handleInputChange("description", e.target.value)
                  }
                  placeholder="Describe what this agent does..."
                  rows={3}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="baseUrl">Base URL *</Label>
                <Input
                  id="baseUrl"
                  value={formData.baseUrl}
                  onChange={(e) => handleInputChange("baseUrl", e.target.value)}
                  placeholder="http://localhost:3001"
                  required
                />
              </div>
            </div>

            <Separator />

            {/* Capabilities */}
            <div className="space-y-4">
              <h4 className="font-medium">Capabilities</h4>

              <div className="flex space-x-2">
                <Input
                  value={newCapability}
                  onChange={(e) => setNewCapability(e.target.value)}
                  placeholder="Add a capability..."
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addCapability())
                  }
                />
                <Button type="button" onClick={addCapability} size="sm">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {formData.capabilities.map((capability) => (
                  <Badge
                    key={capability}
                    variant="secondary"
                    className="flex items-center space-x-1"
                  >
                    <span>{capability}</span>
                    <button
                      type="button"
                      onClick={() => removeCapability(capability)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </div>

            <Separator />

            {/* Endpoints */}
            <div className="space-y-4">
              <h4 className="font-medium">API Endpoints</h4>

              <div className="grid grid-cols-1 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="health">Health Check Endpoint</Label>
                  <Input
                    id="health"
                    value={formData.endpoints.health}
                    onChange={(e) =>
                      handleEndpointChange("health", e.target.value)
                    }
                    placeholder="/api/health"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="info">Info Endpoint</Label>
                  <Input
                    id="info"
                    value={formData.endpoints.info}
                    onChange={(e) =>
                      handleEndpointChange("info", e.target.value)
                    }
                    placeholder="/api/info"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="main">Main Endpoint</Label>
                  <Input
                    id="main"
                    value={formData.endpoints.main}
                    onChange={(e) =>
                      handleEndpointChange("main", e.target.value)
                    }
                    placeholder="/api/generate"
                  />
                </div>
              </div>
            </div>

            <Separator />

            {/* Optional Configuration */}
            <div className="space-y-4">
              <h4 className="font-medium">Optional Configuration</h4>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="model">Model</Label>
                  <Input
                    id="model"
                    value={formData.model || ""}
                    onChange={(e) => handleInputChange("model", e.target.value)}
                    placeholder="e.g., gpt-4, gemini-1.5"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="maxFileSize">Max File Size</Label>
                  <Input
                    id="maxFileSize"
                    value={formData.maxFileSize || ""}
                    onChange={(e) =>
                      handleInputChange("maxFileSize", e.target.value)
                    }
                    placeholder="10MB"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="defaultDimensions">Default Dimensions</Label>
                <Input
                  id="defaultDimensions"
                  value={formData.defaultDimensions || ""}
                  onChange={(e) =>
                    handleInputChange("defaultDimensions", e.target.value)
                  }
                  placeholder="1024x1024"
                />
              </div>
            </div>

            {/* Error Display */}
            {error && (
              <div className="flex items-center space-x-2 text-red-600 bg-red-50 p-3 rounded-md">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Creating Agent...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Create Assistant Agent
                </>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
