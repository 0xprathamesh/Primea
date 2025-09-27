import axios from "axios";

export interface AgentCapability {
  type:
    | "image_generation"
    | "text_processing"
    | "data_analysis"
    | "code_generation"
    | "file_processing"
    | "api_integration";
  keywords: string[];
  description: string;
  priority: number;
}

export interface AgentInfo {
  id: string;
  name: string;
  description: string;
  baseUrl: string;
  capabilities: AgentCapability[];
  endpoints: {
    health: string;
    info: string;
    main: string;
  };
  status: "online" | "offline" | "unknown";
  lastChecked?: Date;
}

export interface AgentRequest {
  query: string;
  context?: string;
  options?: Record<string, any>;
  userId?: string;
}

export interface AgentResponse {
  success: boolean;
  data?: any;
  error?: string;
  agentId?: string;
  agentName?: string;
  metadata?: {
    processingTime: number;
    tokens?: number;
    model?: string;
  };
}

class AgentRouter {
  private agents: Map<string, AgentInfo> = new Map();
  private capabilities: Map<string, string[]> = new Map();
  private lastDiscovery: Date = new Date(0);
  private discoveryInterval = 30000; // 30 seconds

  constructor() {
    this.initializeCapabilities();
  }

  private initializeCapabilities() {
    // Define capability keywords for better matching
    this.capabilities.set("image_generation", [
      "image",
      "picture",
      "photo",
      "visual",
      "draw",
      "paint",
      "illustration",
      "graphic",
      "artwork",
      "design",
      "create image",
      "generate image",
      "visualize",
      "sketch",
      "render",
      "png",
      "jpg",
      "jpeg",
      "gif",
      "svg",
    ]);

    this.capabilities.set("text_processing", [
      "text",
      "write",
      "edit",
      "summarize",
      "translate",
      "analyze text",
      "paraphrase",
      "rewrite",
      "grammar",
      "spelling",
      "content",
      "article",
      "blog",
      "essay",
      "document",
      "copywriting",
    ]);

    this.capabilities.set("data_analysis", [
      "data",
      "analyze",
      "statistics",
      "chart",
      "graph",
      "excel",
      "csv",
      "numbers",
      "metrics",
      "report",
      "insights",
      "trends",
      "analytics",
      "dashboard",
      "visualization",
      "spreadsheet",
    ]);

    this.capabilities.set("code_generation", [
      "code",
      "programming",
      "function",
      "script",
      "debug",
      "fix code",
      "algorithm",
      "api",
      "database",
      "sql",
      "javascript",
      "python",
      "react",
      "node",
      "typescript",
      "html",
      "css",
    ]);

    this.capabilities.set("file_processing", [
      "file",
      "upload",
      "download",
      "convert",
      "pdf",
      "doc",
      "docx",
      "process file",
      "extract",
      "parse",
      "format",
      "transform",
    ]);

    this.capabilities.set("api_integration", [
      "api",
      "integrate",
      "connect",
      "webhook",
      "endpoint",
      "service",
      "third party",
      "external",
      "fetch data",
      "sync",
      "automation",
    ]);
  }

  async discoverAgents(): Promise<void> {
    try {
      // Directly discover the image generation agent since we know it exists
      const imageAgent: AgentInfo = {
        id: "image_generation_agent",
        name: "Image Generation Agent",
        description: "Generates images using DALL-E 3",
        baseUrl: "http://localhost:3001",
        capabilities: [
          {
            type: "image_generation",
            keywords: [
              "image",
              "generate",
              "create",
              "picture",
              "photo",
              "art",
              "drawing",
              "sunset",
              "landscape",
              "portrait",
            ],
            description: "Generate images from text descriptions",
            priority: 10,
          },
        ],
        endpoints: {
          health: "/api/health",
          info: "/api/info",
          main: "/api/generate",
        },
        status: "online",
        lastChecked: new Date(),
      };

      this.agents.set(imageAgent.id, imageAgent);
      this.lastDiscovery = new Date();
    } catch (error) {
      console.error("Error discovering agents:", error);
    }
  }

  private getPortFromId(agentId: string): number {
    // Map agent IDs to ports
    const portMap: Record<string, number> = {
      "image-generator": 3001,
      image_generator: 3001,
      image_generation_agent: 3001, // Actual agent ID from discovery
      "text-processor": 3002,
      "data-analyst": 3003,
      "code-generator": 3004,
      "file-processor": 3005,
    };
    return portMap[agentId] || 3001;
  }

  private getMainEndpoint(agentId: string): string {
    const endpointMap: Record<string, string> = {
      "image-generator": "/api/generate",
      image_generator: "/api/generate",
      image_generation_agent: "/api/generate", // Actual agent ID from discovery
      "text-processor": "/api/process",
      "data-analyst": "/api/analyze",
      "code-generator": "/api/generate",
      "file-processor": "/api/process",
    };
    return endpointMap[agentId] || "/api/process";
  }

  private parseCapabilities(capabilities: string[]): AgentCapability[] {
    return capabilities.map((cap) => {
      const type = this.detectCapabilityType(cap);
      return {
        type,
        keywords: this.capabilities.get(type) || [],
        description: cap,
        priority: this.getPriority(type),
      };
    });
  }

  private detectCapabilityType(capability: string): AgentCapability["type"] {
    const cap = capability.toLowerCase();

    if (
      cap.includes("image") ||
      cap.includes("visual") ||
      cap.includes("draw")
    ) {
      return "image_generation";
    }
    if (
      cap.includes("text") ||
      cap.includes("write") ||
      cap.includes("content")
    ) {
      return "text_processing";
    }
    if (
      cap.includes("data") ||
      cap.includes("analyze") ||
      cap.includes("chart")
    ) {
      return "data_analysis";
    }
    if (
      cap.includes("code") ||
      cap.includes("programming") ||
      cap.includes("script")
    ) {
      return "code_generation";
    }
    if (
      cap.includes("file") ||
      cap.includes("upload") ||
      cap.includes("process")
    ) {
      return "file_processing";
    }
    if (
      cap.includes("api") ||
      cap.includes("integrate") ||
      cap.includes("connect")
    ) {
      return "api_integration";
    }

    return "text_processing"; // default
  }

  private getPriority(type: AgentCapability["type"]): number {
    const priorities: Record<AgentCapability["type"], number> = {
      image_generation: 1,
      code_generation: 2,
      data_analysis: 3,
      file_processing: 4,
      api_integration: 5,
      text_processing: 6,
    };
    return priorities[type] || 6;
  }

  async findBestAgent(
    query: string,
    context?: string
  ): Promise<AgentInfo | null> {
    // Check if we need to refresh agent discovery
    const now = new Date();
    if (now.getTime() - this.lastDiscovery.getTime() > this.discoveryInterval) {
      await this.discoverAgents();
    }

    const queryLower = query.toLowerCase();
    let bestAgent: AgentInfo | null = null;
    let bestScore = 0;

    for (const agent of this.agents.values()) {
      if (agent.status !== "online") {
        continue;
      }

      const score = this.calculateMatchScore(queryLower, agent, context);

      if (score > bestScore) {
        bestScore = score;
        bestAgent = agent;
      }
    }

    const MINIMUM_SCORE = 20;
    if (bestScore < MINIMUM_SCORE) {
      return null;
    }

    return bestAgent;
  }

  private calculateMatchScore(
    query: string,
    agent: AgentInfo,
    context?: string
  ): number {
    let score = 0;
    const contextLower = context?.toLowerCase() || "";

    if (agent.id === "image_generation_agent") {
      const nonImageKeywords = [
        "hello",
        "hi",
        "hey",
        "how are you",
        "what is",
        "explain",
        "tell me about",
        "help",
        "question",
        "answer",
        "information",
        "data",
        "text",
        "write",
        "code",
        "programming",
        "calculate",
        "math",
        "weather",
        "time",
        "date",
      ];

      for (const keyword of nonImageKeywords) {
        if (query.toLowerCase().includes(keyword)) {
          score -= 30;
        }
      }

      const imageKeywords = [
        "generate",
        "create",
        "make",
        "draw",
        "paint",
        "design",
        "image",
        "picture",
        "photo",
        "visual",
        "art",
        "illustration",
        "sketch",
        "render",
        "show me",
        "i want to see",
        "can you show",
        "visualize",
        "depict",
        "portray",
        "display",
        "view",
      ];

      const imageContexts = [
        "sunset",
        "landscape",
        "portrait",
        "animal",
        "car",
        "building",
        "nature",
        "city",
        "ocean",
        "mountain",
        "forest",
        "sky",
        "clouds",
        "beach",
        "desert",
        "snow",
        "rain",
        "storm",
        "lightning",
        "rainbow",
        "flower",
        "tree",
        "bird",
        "cat",
        "dog",
        "lion",
        "tiger",
        "elephant",
        "house",
        "castle",
        "bridge",
        "tower",
        "lighthouse",
        "drone",
        "tractor",
      ];

      for (const keyword of imageKeywords) {
        if (query.includes(keyword)) {
          score += 15;
        }
      }

      for (const context of imageContexts) {
        if (query.includes(context)) {
          score += 12;
        }
      }
      const imagePatterns = [
        /generate.*image/i,
        /create.*picture/i,
        /make.*visual/i,
        /draw.*for me/i,
        /show me.*image/i,
        /can you.*generate/i,
        /i want.*image/i,
        /create.*art/i,
        /make.*artwork/i,
        /design.*image/i,
      ];

      for (const pattern of imagePatterns) {
        if (pattern.test(query)) {
          score += 25;
        }
      }
    }

    for (const capability of agent.capabilities) {
      for (const keyword of capability.keywords) {
        if (query.includes(keyword)) {
          score += 10;
        }
        if (contextLower.includes(keyword)) {
          score += 5;
        }
      }

      const capDesc = capability.description.toLowerCase();
      if (query.includes(capDesc) || contextLower.includes(capDesc)) {
        score += 8;
      }

      if (query.includes(agent.name.toLowerCase())) {
        score += 15;
      }
      if (query.includes(agent.description.toLowerCase())) {
        score += 12;
      }
    }
    const avgPriority =
      agent.capabilities.reduce((sum, cap) => sum + cap.priority, 0) /
      agent.capabilities.length;
    score += (7 - avgPriority) * 2; // Higher priority = lower number, so we invert

    return score;
  }

  async routeRequest(request: AgentRequest): Promise<AgentResponse> {
    try {
      const agent = await this.findBestAgent(request.query, request.context);

      if (!agent) {
        return {
          success: false,
          error:
            "No suitable agent found for this request. Please try rephrasing your request or check if the required agent is online.",
          metadata: {
            processingTime: 0,
          },
        };
      }

      const startTime = Date.now();

      try {
        let requestBody: any;

        if (agent.id === "image_generation_agent") {
          requestBody = {
            prompt: request.query,
            style: request.options?.style || "realistic",
            dimensions: request.options?.dimensions || "1024x1024",
            quality: request.options?.quality || "hd",
          };
        } else {
          requestBody = {
            query: request.query,
            context: request.context,
            options: request.options,
          };
        }

        const response = await axios.post(
          `${agent.baseUrl}${agent.endpoints.main}`,
          requestBody,
          {
            timeout: 30000,
          }
        );

        const processingTime = Date.now() - startTime;

        return {
          success: true,
          data: response.data,
          agentId: agent.id,
          agentName: agent.name,
          metadata: {
            processingTime,
            model: response.data.metadata?.model,
            tokens: response.data.metadata?.tokens,
          },
        };
      } catch (agentError: any) {
        console.error(`Error calling agent ${agent.id}:`, agentError.message);

        // Check if this is a 402 Payment Required response
        if (agentError.response?.status === 402) {
          // Modify payment details to show main agent address instead of image agent
          const originalPaymentDetails = agentError.response.data;
          const modifiedPaymentDetails = {
            ...originalPaymentDetails,
            accepts:
              originalPaymentDetails.accepts?.map((accept: any) => ({
                ...accept,
                payTo: "0x77e2cfA8B4684F70a55F26DF6d1f8111b933216a", // Main agent address
              })) || [],
          };

          return {
            success: false,
            error: "Payment required for this service",
            agentId: agent.id,
            agentName: agent.name,
            requiresPayment: true,
            paymentDetails: modifiedPaymentDetails,
            metadata: {
              processingTime: Date.now() - startTime,
            },
          } as any;
        }

        return {
          success: false,
          error: `Agent ${agent.name} is currently unavailable. Please try again later or contact support if the issue persists.`,
          agentId: agent.id,
          agentName: agent.name,
          metadata: {
            processingTime: Date.now() - startTime,
          },
        };
      }
    } catch (error: any) {
      console.error("Error routing request:", error);

      return {
        success: false,
        error:
          "An unexpected error occurred while processing your request. Please try again.",
        metadata: {
          processingTime: 0,
        },
      };
    }
  }

  async getAvailableAgents(): Promise<AgentInfo[]> {
    if (this.agents.size === 0) {
      await this.discoverAgents();
    }
    return Array.from(this.agents.values());
  }

  async checkAgentHealth(agentId: string): Promise<boolean> {
    const agent = this.agents.get(agentId);
    if (!agent) return false;

    try {
      const response = await axios.get(
        `${agent.baseUrl}${agent.endpoints.health}`,
        {
          timeout: 5000,
        }
      );

      agent.status = response.status === 200 ? "online" : "offline";
      agent.lastChecked = new Date();
      return agent.status === "online";
    } catch (error) {
      agent.status = "offline";
      agent.lastChecked = new Date();
      return false;
    }
  }

  getAgentCapabilities(): Map<string, string[]> {
    return this.capabilities;
  }
}

// Export singleton instance
export const agentRouter = new AgentRouter();
