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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
  Plus,
  X,
  Settings,
} from "lucide-react";
import AssistantsPanel from "./assistants-panel";
import AddAssistantForm from "./add-assistant-form";

interface AgentInfo {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  endpoints: Record<string, string>;
  status: "online" | "offline" | "unknown";
  baseUrl?: string;
}

interface AssistantsSliderProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AssistantsSlider({
  isOpen,
  onClose,
}: AssistantsSliderProps) {
  const [activeTab, setActiveTab] = useState("view");

  return (
    <>
      {/* Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Slider Panel */}
      <div
        className={`fixed right-0 top-0 h-full w-96 max-w-[90vw] bg-background border-l border-border shadow-2xl z-50 transform transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="h-full flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-card">
            <div>
              <h2 className="text-lg font-semibold">AI Assistants</h2>
              <p className="text-sm text-muted-foreground">
                Manage your assistant agents
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden min-h-0">
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="h-full flex flex-col"
            >
              <TabsList className="grid w-full grid-cols-2 m-4 mb-0 flex-shrink-0">
                <TabsTrigger
                  value="view"
                  className="flex items-center space-x-2"
                >
                  <Bot className="h-4 w-4" />
                  <span>View</span>
                </TabsTrigger>
                <TabsTrigger
                  value="add"
                  className="flex items-center space-x-2"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent
                value="view"
                className="flex-1 m-4 mt-2 overflow-hidden min-h-0"
              >
                <ScrollArea className="h-full w-full" type="always">
                  <AssistantsPanel />
                </ScrollArea>
              </TabsContent>

              <TabsContent
                value="add"
                className="flex-1 m-4 mt-2 overflow-hidden min-h-0"
              >
                <ScrollArea className="h-full w-full" type="always">
                  <AddAssistantForm onSuccess={() => setActiveTab("view")} />
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </>
  );
}
