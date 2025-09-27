"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import {
  Send,
  Loader2,
  Plus,
  Settings,
  Zap,
  Clock,
  CheckCircle,
  AlertCircle,
  Star,
  Command,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import FormatDemo from "./format-demo";
import AssistantsSlider from "./assistants-slider";
import PaymentFlow from "./payment-flow";

const formatTime = (date: Date) => {
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
};

interface Message {
  id: string;
  content: string;
  role: "user" | "assistant";
  timestamp: Date;
  isTyping?: boolean;
  metadata?: {
    template: string;
    model: string;
    tokens_used: number;
    response_time: number;
    priority: string;
    agentUsed?: string;
    agentId?: string;
  };
  outputFormat?: "json" | "markdown" | "plain" | "structured";
  status?: "sending" | "processing" | "completed" | "error";
  agentResponse?: {
    success: boolean;
    agentId?: string;
    agentName?: string;
    data?: unknown;
    error?: string;
  };
  imageUrl?: string;
  imagePrompt?: string;
}

interface ChatOptions {
  template: string;
  tone: "professional" | "casual" | "technical" | "creative" | "empathetic";
  outputFormat: "json" | "markdown" | "plain" | "structured";
  priority: "low" | "medium" | "high" | "critical";
  context: string;
}

export default function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [showAssistants, setShowAssistants] = useState(false);
  const [chatOptions, setChatOptions] = useState<ChatOptions>({
    template: "general_assistant",
    tone: "professional",
    outputFormat: "plain",
    priority: "medium",
    context: "",
  });
  const [systemStatus, setSystemStatus] = useState<{
    activeConnections: number;
    maxConnections: number;
    queueLength: number;
    templates: string[];
    uptime: number;
  } | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [pendingImageRequest, setPendingImageRequest] = useState<string | null>(
    null
  );
  const [paymentDetails, setPaymentDetails] = useState<Record<
    string,
    unknown
  > | null>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector(
        "[data-radix-scroll-area-viewport]"
      );
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (!isInitialized) {
      setMessages([
        {
          id: "1",
          content: "Hello! I'm your AI assistant. How can I help you today?",
          role: "assistant",
          timestamp: new Date(),
          status: "completed",
        },
      ]);
      setIsInitialized(true);
    }
  }, [isInitialized]);

  useEffect(() => {
    // Fetch system status
    const fetchStatus = async () => {
      try {
        const response = await fetch("/api/chat");
        const data = await response.json();
        setSystemStatus(data.status);
      } catch (error) {
        console.error("Failed to fetch system status:", error);
      }
    };
    fetchStatus();
  }, []);

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input.trim(),
      role: "user",
      timestamp: new Date(),
      status: "completed",
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // Add processing message
    const processingMessage: Message = {
      id: (Date.now() + 1).toString(),
      content: "",
      role: "assistant",
      timestamp: new Date(),
      status: "processing",
      metadata: {
        template: chatOptions.template,
        model: "gpt-4-turbo-preview",
        tokens_used: 0,
        response_time: 0,
        priority: chatOptions.priority,
      },
    };

    setMessages((prev) => [...prev, processingMessage]);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          query: input.trim(),
          template: chatOptions.template,
          tone: chatOptions.tone,
          outputFormat: chatOptions.outputFormat,
          priority: chatOptions.priority,
          context: chatOptions.context,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to get response");
      }

      const data = await response.json();

      console.log("🔍 API Response:", data);
      console.log("🔍 Agent Response:", data.agentResponse);
      console.log("🔍 Requires Payment:", data.agentResponse?.requiresPayment);

      // Check if payment is required
      if (data.agentResponse?.requiresPayment) {
        console.log("💰 PAYMENT REQUIRED! Opening payment modal...");
        setPendingImageRequest(input.trim());
        setPaymentDetails(data.agentResponse.paymentDetails);
        setShowPayment(true);
        setIsLoading(false);
        setMessages((prev) => prev.slice(0, -1)); // Remove processing message
        console.log("💰 Payment modal should be open now!");
        return;
      }

      // Check if this is an image generation response
      console.log(
        "🔍 Regular Response - Full Data:",
        JSON.stringify(data, null, 2)
      );
      console.log("🔍 Regular Response - Agent Response:", data.agentResponse);
      console.log(
        "🔍 Regular Response - Response Details:",
        data.agentResponse?.response?.details
      );
      console.log(
        "🔍 Regular Response - Response Metadata:",
        data.agentResponse?.response?.metadata
      );

      // Try all possible paths for imageUrl
      const imageUrl =
        data.agentResponse?.response?.details?.imageUrl ||
        data.agentResponse?.response?.metadata?.imageUrl ||
        data.agentResponse?.metadata?.imageUrl ||
        data.agentResponse?.response?.imageUrl ||
        data.agentResponse?.imageUrl;

      console.log("🔍 Regular Response - Extracted Image URL:", imageUrl);

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: data.response,
        role: "assistant",
        timestamp: new Date(),
        status: "completed",
        metadata: data.metadata,
        outputFormat: chatOptions.outputFormat,
        agentResponse: data.agentResponse,
        imageUrl: imageUrl,
        imagePrompt: imageUrl ? input.trim() : undefined,
      };

      setMessages((prev) => [...prev.slice(0, -1), assistantMessage]);
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Sorry, I encountered an error. Please try again.",
        role: "assistant",
        timestamp: new Date(),
        status: "error",
        metadata: {
          template: chatOptions.template,
          model: "error",
          tokens_used: 0,
          response_time: 0,
          priority: chatOptions.priority,
        },
      };
      setMessages((prev) => [...prev.slice(0, -1), errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePaymentSuccess = async () => {
    setShowPayment(false);
    setIsLoading(true);

    if (pendingImageRequest) {
      try {
        const response = await fetch("/api/payment", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            query: pendingImageRequest,
            paymentDetails: paymentDetails,
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          console.error("❌ Payment API Error:", response.status, errorText);
          throw new Error(`Payment failed: ${response.status} - ${errorText}`);
        }

        let data;
        try {
          data = await response.json();
        } catch (jsonError) {
          console.error("❌ JSON Parse Error:", jsonError);
          throw new Error("Invalid response format from payment API");
        }

        console.log(
          "🔍 Payment Success Response - Full Data:",
          JSON.stringify(data, null, 2)
        );
        console.log(
          "🔍 Payment Success Response - Agent Response:",
          data.agentResponse
        );
        console.log(
          "🔍 Payment Success Response - Response Details:",
          data.agentResponse?.response?.details
        );
        console.log(
          "🔍 Payment Success Response - Response Metadata:",
          data.agentResponse?.response?.metadata
        );

        const imageUrl =
          data.agentResponse?.response?.details?.imageUrl ||
          data.agentResponse?.response?.metadata?.imageUrl ||
          data.agentResponse?.metadata?.imageUrl ||
          data.response?.details?.imageUrl ||
          data.response?.metadata?.imageUrl ||
          data.agentResponse?.response?.imageUrl ||
          data.agentResponse?.imageUrl;

        console.log("🔍 Payment Success - All possible paths:");
        console.log(
          "- data.response.details.imageUrl:",
          data.response?.details?.imageUrl
        );
        console.log(
          "- data.response.metadata.imageUrl:",
          data.response?.metadata?.imageUrl
        );
        console.log(
          "- agentResponse.response.details.imageUrl:",
          data.agentResponse?.response?.details?.imageUrl
        );
        console.log(
          "- agentResponse.response.metadata.imageUrl:",
          data.agentResponse?.response?.metadata?.imageUrl
        );

        console.log(
          "🔍 Payment Success Response - Extracted Image URL:",
          imageUrl
        );

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: data.response,
          role: "assistant",
          timestamp: new Date(),
          status: "completed",
          metadata: data.metadata,
          outputFormat: chatOptions.outputFormat,
          agentResponse: data.agentResponse,
          imageUrl: imageUrl,
          imagePrompt: imageUrl ? pendingImageRequest : undefined,
        };

        console.log(
          "🔍 Created message with imageUrl:",
          assistantMessage.imageUrl
        );
        console.log("🔍 Message object:", assistantMessage);

        setMessages((prev) => [...prev, assistantMessage]);
        setPendingImageRequest(null);
      } catch (error) {
        console.error("Error sending message:", error);
        const errorMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: "Sorry, I encountered an error. Please try again.",
          role: "assistant",
          timestamp: new Date(),
          status: "error",
        };
        setMessages((prev) => [...prev, errorMessage]);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handlePaymentError = (error: string) => {
    console.error("Payment error:", error);
    setShowPayment(false);
    setPendingImageRequest(null);
    setIsLoading(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // const renderContent = (message: Message) => {
  //   console.log("🔍 Rendering message:", message);
  //   console.log("🔍 Message imageUrl:", message.imageUrl);
  //   console.log("🔍 Message has imageUrl:", !!message.imageUrl);

  //   if (message.status === "processing") {
  //     return (
  //       <div className="flex items-center space-x-2">
  //         <Loader2 className="w-4 h-4 animate-spin" />
  //         <span className="text-sm">
  //           Processing with {message.metadata?.template}...
  //         </span>
  //       </div>
  //     );
  //   }

  //   if (message.status === "error") {
  //     return (
  //       <div className="flex items-center space-x-2 text-destructive">
  //         <AlertCircle className="w-4 h-4" />
  //         <span className="text-sm">{message.content}</span>
  //       </div>
  //     );
  //   }

  //   if (message.imageUrl) {
  //     console.log("🖼️ Rendering image with URL:", message.imageUrl);
  //     return (
  //       <div className="space-y-2">
  //         <img
  //           src={message.imageUrl}
  //           alt={message.imagePrompt || "Generated image"}
  //           className="max-w-full h-auto rounded-lg border"
  //           onLoad={() => console.log("🖼️ Image loaded successfully")}
  //           onError={(e) => console.error("🖼️ Image failed to load:", e)}
  //         />
  //         {message.imagePrompt && (
  //           <p className="text-xs text-muted-foreground">
  //             Prompt: {message.imagePrompt}
  //           </p>
  //         )}
  //       </div>
  //     );
  //   }

  //   if (message.outputFormat === "json") {
  //     try {
  //       const jsonData = JSON.parse(message.content);
  //       return (
  //         <pre className="text-xs bg-muted p-2 overflow-x-auto">
  //           {JSON.stringify(jsonData, null, 2)}
  //         </pre>
  //       );
  //     } catch {
  //       return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;
  //     }
  //   }

  //   if (message.outputFormat === "markdown") {
  //     // Simple markdown rendering - you could use a markdown library here
  //     return (
  //       <div className="text-sm prose prose-sm max-w-none">
  //         {message.content.split("\n").map((line, index) => {
  //           if (line.startsWith("# ")) {
  //             return (
  //               <h1 key={index} className="text-lg font-bold mt-4 mb-2">
  //                 {line.slice(2)}
  //               </h1>
  //             );
  //           }
  //           if (line.startsWith("## ")) {
  //             return (
  //               <h2 key={index} className="text-base font-semibold mt-3 mb-1">
  //                 {line.slice(3)}
  //               </h2>
  //             );
  //           }
  //           if (line.startsWith("- ")) {
  //             return (
  //               <li key={index} className="ml-4">
  //                 {line.slice(2)}
  //               </li>
  //             );
  //           }
  //           if (line.startsWith("**") && line.endsWith("**")) {
  //             return (
  //               <p key={index} className="font-semibold">
  //                 {line.slice(2, -2)}
  //               </p>
  //             );
  //           }
  //           return (
  //             <p key={index} className="mb-2">
  //               {line}
  //             </p>
  //           );
  //         })}
  //       </div>
  //     );
  //   }

  //   return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;
  // };

  const renderContent = (message: Message) => {
    console.log("🔍 Rendering message:", message);
    console.log("🔍 Message imageUrl:", message.imageUrl);
    console.log("🔍 Message has imageUrl:", !!message.imageUrl);

    if (message.status === "processing") {
      return (
        <div className="flex items-center space-x-2">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-sm">
            Processing with {message.metadata?.template}...
          </span>
        </div>
      );
    }

    if (message.status === "error") {
      return (
        <div className="flex items-center space-x-2 text-destructive">
          <AlertCircle className="w-4 h-4" />
          <span className="text-sm">{message.content}</span>
        </div>
      );
    }

    // Check for image URL in the message
    if (message.imageUrl) {
      console.log("🖼️ Rendering image with URL:", message.imageUrl);
      console.log("🖼️ Message object in render:", message);
      return (
        <div className="space-y-3">
          <div className="relative">
            <img
              src={message.imageUrl}
              alt={message.imagePrompt || "Generated image"}
              className="max-w-full h-auto rounded-lg border shadow-sm"
              style={{ maxWidth: "512px", height: "auto" }}
              onLoad={() => console.log("🖼️ Image loaded successfully")}
              onError={(e) => {
                console.error("🖼️ Image failed to load:", e);
                console.error("🖼️ Failed URL:", message.imageUrl);
              }}
            />
          </div>
          {message.content && message.content.trim() && (
            <p className="text-sm">{message.content}</p>
          )}
          {message.imagePrompt && (
            <p className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
              <strong>Prompt:</strong> {message.imagePrompt}
            </p>
          )}
        </div>
      );
    }

    if (message.outputFormat === "json") {
      try {
        const jsonData = JSON.parse(message.content);
        return (
          <pre className="text-xs bg-muted p-2 rounded overflow-x-auto">
            {JSON.stringify(jsonData, null, 2)}
          </pre>
        );
      } catch {
        return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;
      }
    }

    if (message.outputFormat === "markdown") {
      // Simple markdown rendering - you could use a markdown library here
      return (
        <div className="text-sm prose prose-sm max-w-none">
          {message.content.split("\n").map((line, index) => {
            if (line.startsWith("# ")) {
              return (
                <h1 key={index} className="text-lg font-bold mt-4 mb-2">
                  {line.slice(2)}
                </h1>
              );
            }
            if (line.startsWith("## ")) {
              return (
                <h2 key={index} className="text-base font-semibold mt-3 mb-1">
                  {line.slice(3)}
                </h2>
              );
            }
            if (line.startsWith("- ")) {
              return (
                <li key={index} className="ml-4">
                  {line.slice(2)}
                </li>
              );
            }
            if (line.startsWith("**") && line.endsWith("**")) {
              return (
                <p key={index} className="font-semibold">
                  {line.slice(2, -2)}
                </p>
              );
            }
            return (
              <p key={index} className="mb-2">
                {line}
              </p>
            );
          })}
        </div>
      );
    }

    return <p className="text-sm whitespace-pre-wrap">{message.content}</p>;
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "processing":
        return <Loader2 className="w-3 h-3 animate-spin" />;
      case "completed":
        return <CheckCircle className="w-3 h-3 text-green-500" />;
      case "error":
        return <AlertCircle className="w-3 h-3 text-destructive" />;
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-card">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary flex items-center justify-center">
            <Command className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground">Primea</h1>
            <div className="flex items-center space-x-2">
              <p className="text-sm text-muted-foreground">Orchestrator</p>
              {systemStatus && (
                <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                  <div
                    className={`w-2 h-2 ${
                      systemStatus.activeConnections > 0
                        ? "bg-green-500"
                        : "bg-gray-400"
                    }`}
                  />
                  <span>
                    {systemStatus.activeConnections}/
                    {systemStatus.maxConnections}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Dialog open={showOptions} onOpenChange={setShowOptions}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="sm">
                <Zap className="w-4 h-4" />
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Chat Options</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Template</label>
                  <select
                    value={chatOptions.template}
                    onChange={(e) =>
                      setChatOptions((prev) => ({
                        ...prev,
                        template: e.target.value,
                      }))
                    }
                    className="w-full mt-1 p-2 border border-border bg-background"
                  >
                    <option value="general_assistant">General Assistant</option>
                    <option value="technical_expert">Technical Expert</option>
                    <option value="creative_writer">Creative Writer</option>
                    <option value="data_analyst">Data Analyst</option>
                    <option value="customer_support">Customer Support</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Tone</label>
                  <select
                    value={chatOptions.tone}
                    onChange={(e) =>
                      setChatOptions((prev) => ({
                        ...prev,
                        tone: e.target.value as ChatOptions["tone"],
                      }))
                    }
                    className="w-full mt-1 p-2 border border-border bg-background"
                  >
                    <option value="professional">Professional</option>
                    <option value="casual">Casual</option>
                    <option value="technical">Technical</option>
                    <option value="creative">Creative</option>
                    <option value="empathetic">Empathetic</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Output Format</label>
                  <FormatDemo
                    onSelectFormat={(format) =>
                      setChatOptions((prev) => ({
                        ...prev,
                        outputFormat: format,
                      }))
                    }
                    currentFormat={chatOptions.outputFormat}
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Priority</label>
                  <select
                    value={chatOptions.priority}
                    onChange={(e) =>
                      setChatOptions((prev) => ({
                        ...prev,
                        priority: e.target.value as ChatOptions["priority"],
                      }))
                    }
                    className="w-full mt-1 p-2 border border-border bg-background"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Context</label>
                  <Textarea
                    value={chatOptions.context}
                    onChange={(e) =>
                      setChatOptions((prev) => ({
                        ...prev,
                        context: e.target.value,
                      }))
                    }
                    placeholder="Additional context for the AI..."
                    className="mt-1"
                    rows={3}
                  />
                </div>
              </div>
            </DialogContent>
          </Dialog>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm">
                <Plus className="w-4 h-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Assistants</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setShowAssistants(true)}>
                View Assistants
              </DropdownMenuItem>
              <DropdownMenuItem>Add Assistant</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="ghost" size="sm">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea ref={scrollAreaRef} className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`flex max-w-[80%] ${
                  message.role === "user" ? "flex-row-reverse" : "flex-row"
                } items-start space-x-3`}
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src="" />
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {message.role === "user" ? (
                      <Star className="w-4 h-4" />
                    ) : (
                      <Command className="w-4 h-4" />
                    )}
                  </AvatarFallback>
                </Avatar>
                <div
                  className={`px-4 py-2 ${
                    message.role === "user"
                      ? "bg-primary text-primary-foreground mr-1"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {renderContent(message)}
                  <div className="flex items-center justify-between mt-2">
                    <div className="flex items-center space-x-2">
                      <p className="text-xs opacity-70">
                        {formatTime(message.timestamp)}
                      </p>
                      {message.metadata && (
                        <div className="flex items-center space-x-1 text-xs opacity-60">
                          <span>{message.metadata.template}</span>
                          <span>•</span>
                          <span>{message.metadata.tokens_used} tokens</span>
                          <span>•</span>
                          <span>{message.metadata.response_time}ms</span>
                          {message.metadata.agentUsed && (
                            <>
                              <span>•</span>
                              <span className="text-blue-400">
                                via {message.metadata.agentUsed}
                              </span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-1">
                      {getStatusIcon(message.status)}
                      {message.outputFormat &&
                        message.outputFormat !== "plain" && (
                          <span className="text-xs px-1 py-0.5 bg-background/20">
                            {message.outputFormat.toUpperCase()}
                          </span>
                        )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <Separator />

      {/* Input Area */}
      <div className="p-4 bg-card">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center space-x-2">
              <span>Template: {chatOptions.template}</span>
              <span>•</span>
              <span>Tone: {chatOptions.tone}</span>
              <span>•</span>
              <span>Format: {chatOptions.outputFormat}</span>
              {chatOptions.priority !== "medium" && (
                <>
                  <span>•</span>
                  <span className="text-orange-500">
                    Priority: {chatOptions.priority}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-center space-x-1">
              {systemStatus && (
                <div className="flex items-center space-x-1">
                  <Clock className="w-3 h-3" />
                  <span>Queue: {systemStatus.queueLength}</span>
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message... (try 'generate an image of a sunset')"
              className="flex-1"
              disabled={isLoading}
            />
            <Button
              onClick={handleSendMessage}
              disabled={!input.trim() || isLoading}
              size="sm"
              className="px-4"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Assistants Slider */}
      <AssistantsSlider
        isOpen={showAssistants}
        onClose={() => setShowAssistants(false)}
      />

      {/* Payment Modal */}
      {showPayment && (
        <Dialog open={showPayment} onOpenChange={setShowPayment}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Payment Required</DialogTitle>
            </DialogHeader>
            <PaymentFlow
              amount="$0.01"
              service="Image Generation on Polygon Amoy"
              paymentDetails={paymentDetails}
              onPaymentSuccess={handlePaymentSuccess}
              onPaymentError={handlePaymentError}
            />
          </DialogContent>
        </Dialog>
      )}
      {/* Debug: showPayment state: {showPayment.toString()} */}
    </div>
  );
}
