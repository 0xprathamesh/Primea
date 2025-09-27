"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Bot,
  Zap,
  Image,
  Code,
  BarChart3,
  Headphones,
  Loader2,
  CheckCircle,
  XCircle,
  RefreshCw,
  ExternalLink,
  X,
} from "lucide-react";

interface AgentInfo {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  endpoints: Record<string, string>;
  status: "online" | "offline" | "unknown";
  baseUrl?: string;
}

interface AssistantsPanelProps {
  onSelectAgent?: (agent: AgentInfo) => void;
  onClose?: () => void;
}

const getAgentIcon = (agentId: string) => {
  switch (agentId) {
    case "image_generator":
      return <Image className="w-5 h-5" />;
    case "technical_expert":
      return <Code className="w-5 h-5" />;
    case "data_analyst":
      return <BarChart3 className="w-5 h-5" />;
    case "customer_support":
      return <Headphones className="w-5 h-5" />;
    default:
      return <Bot className="w-5 h-5" />;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case "online":
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    case "offline":
      return <XCircle className="w-4 h-4 text-red-500" />;
    default:
      return <Loader2 className="w-4 h-4 text-gray-500" />;
  }
};

const getStatusColor = (status: string) => {
  switch (status) {
    case "online":
      return "bg-green-100 text-green-800 border-green-200";
    case "offline":
      return "bg-red-100 text-red-800 border-red-200";
    default:
      return "bg-gray-100 text-gray-800 border-gray-200";
  }
};

export default function AssistantsPanel({
  onSelectAgent,
  onClose,
}: AssistantsPanelProps) {
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAgents = async () => {
    try {
      setRefreshing(true);
      setError(null);

      const response = await fetch("/api/agents");
      const data = await response.json();

      if (data.success) {
        setAgents(data.agents);
      } else {
        setError("Failed to load agents");
      }
    } catch (error) {
      console.error("Error fetching agents:", error);
      setError("Failed to load agents");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAgents();
  }, []);

  const handleRefresh = () => {
    fetchAgents();
  };

  const handleAgentClick = (agent: AgentInfo) => {
    if (onSelectAgent) {
      onSelectAgent(agent);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="ml-2">Loading assistants...</span>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold">Available Assistants</h2>
          <p className="text-sm text-muted-foreground">
            {agents.length} assistants found,{" "}
            {agents.filter((a) => a.status === "online").length} online
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </Button>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <XCircle className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4">
        {error ? (
          <div className="text-center py-8">
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <p className="text-red-600 mb-4">{error}</p>
            <Button onClick={handleRefresh} variant="outline">
              Try Again
            </Button>
          </div>
        ) : agents.length === 0 ? (
          <div className="text-center py-8">
            <Bot className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground">No assistants found</p>
          </div>
        ) : (
          <div className="space-y-4">
            {agents.map((agent) => (
              <Card
                key={agent.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  agent.status === "online"
                    ? "hover:border-primary"
                    : "opacity-60"
                }`}
                onClick={() =>
                  agent.status === "online" && handleAgentClick(agent)
                }
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="p-2 bg-primary/10 text-primary">
                        {getAgentIcon(agent.id)}
                      </div>
                      <div>
                        <CardTitle className="text-base">
                          {agent.name}
                        </CardTitle>
                        <CardDescription className="text-sm">
                          {agent.description}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge
                        variant="outline"
                        className={`text-xs ${getStatusColor(agent.status)}`}
                      >
                        {getStatusIcon(agent.status)}
                        <span className="ml-1 capitalize">{agent.status}</span>
                      </Badge>
                      {agent.status === "online" && (
                        <ExternalLink className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="space-y-3">
                    {/* Capabilities */}
                    <div>
                      <h4 className="text-sm font-medium mb-2">Capabilities</h4>
                      <div className="flex flex-wrap gap-1">
                        {agent.capabilities
                          .slice(0, 3)
                          .map((capability, index) => (
                            <Badge
                              key={index}
                              variant="secondary"
                              className="text-xs"
                            >
                              {capability}
                            </Badge>
                          ))}
                        {agent.capabilities.length > 3 && (
                          <Badge variant="secondary" className="text-xs">
                            +{agent.capabilities.length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Endpoints */}
                    {Object.keys(agent.endpoints).length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium mb-2">
                          Available Endpoints
                        </h4>
                        <div className="space-y-1">
                          {Object.entries(agent.endpoints)
                            .slice(0, 2)
                            .map(([name, url]) => (
                              <div
                                key={name}
                                className="flex items-center space-x-2 text-xs text-muted-foreground"
                              >
                                <Zap className="w-3 h-3" />
                                <span>{name}</span>
                              </div>
                            ))}
                          {Object.keys(agent.endpoints).length > 2 && (
                            <div className="text-xs text-muted-foreground">
                              +{Object.keys(agent.endpoints).length - 2} more
                              endpoints
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Base URL */}
                    {agent.baseUrl && (
                      <div className="text-xs text-muted-foreground">
                        <span className="font-medium">URL:</span>{" "}
                        {agent.baseUrl}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
