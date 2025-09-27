import { agentRouter, AgentRequest, AgentResponse } from "./agent-router";

export interface EnhancedPromptOptions {
  template?: string;
  context?: string;
  tone?: "professional" | "casual" | "technical" | "creative" | "friendly";
  outputFormat?: "json" | "markdown" | "plain" | "structured";
  priority?: "low" | "normal" | "high" | "urgent";
  variables?: Record<string, string>;
  maxTokens?: number;
  temperature?: number;
  useAgents?: boolean;
  agentPreference?: string[];
}

export interface EnhancedResponse {
  response: string;
  metadata: {
    template: string;
    tokens: number;
    responseTime: number;
    agentUsed?: string;
    agentName?: string;
    confidence?: number;
  };
  agentResponse?: AgentResponse;
}

class EnhancedPromptManager {
  private templates = {
    general: {
      system: `You are Primea, an advanced AI orchestrator that can coordinate multiple specialized agents to help users with various tasks.

Available capabilities:
- Image Generation: Create, edit, and manipulate images
- Text Processing: Write, edit, summarize, and analyze text content
- Data Analysis: Process, analyze, and visualize data
- Code Generation: Write, debug, and optimize code
- File Processing: Handle various file formats and conversions
- API Integration: Connect and integrate with external services

When a user requests something that requires specialized capabilities, you should:
1. First try to understand what the user needs
2. Determine if you can handle it directly or need a specialized agent
3. If you need an agent, explain what you're doing and coordinate the task
4. Always provide helpful, accurate, and contextually appropriate responses

Be proactive in suggesting agent capabilities when relevant, but don't overwhelm users with unnecessary options.`,
      user: `User Query: {query}

Context: {context}
Tone: {tone}
Output Format: {outputFormat}
Priority: {priority}

Please provide a helpful response. If this task requires specialized capabilities that I don't have, I'll coordinate with the appropriate agent to help you.`,
    },
    image_generation: {
      system: `You are coordinating with an image generation agent. The user wants to create or manipulate images.

Available image generation capabilities:
- Create images from text descriptions
- Edit and modify existing images
- Generate artwork in various styles
- Create diagrams, charts, and visualizations
- Process and enhance photos

When the user requests image generation, coordinate with the image agent to fulfill their request.`,
      user: `The user wants to generate an image with the following description: {query}

Additional context: {context}
Style preferences: {tone}
Output format: {outputFormat}

Please coordinate with the image generation agent to create this image.`,
    },
    technical: {
      system: `You are coordinating technical tasks that may require specialized agents.

Technical capabilities available:
- Code generation and debugging
- Data analysis and visualization
- API integration and development
- File processing and conversion
- System architecture and design

Provide technical expertise and coordinate with appropriate agents when needed.`,
      user: `Technical Query: {query}

Context: {context}
Technical Level: {tone}
Output Format: {outputFormat}
Priority: {priority}

Provide technical assistance and coordinate with specialized agents if needed.`,
    },
    creative: {
      system: `You are coordinating creative tasks that may involve multiple agents.

Creative capabilities:
- Content writing and editing
- Image generation and design
- Creative problem solving
- Storytelling and narrative development
- Brand and marketing content

Foster creativity and coordinate with appropriate agents for specialized creative tasks.`,
      user: `Creative Request: {query}

Context: {context}
Creative Style: {tone}
Output Format: {outputFormat}
Priority: {priority}

Provide creative assistance and coordinate with specialized agents as needed.`,
    },
  };

  async generateEnhancedResponse(
    query: string,
    options: EnhancedPromptOptions = {}
  ): Promise<EnhancedResponse> {
    const startTime = Date.now();

    // Set defaults
    const {
      template = "general",
      context = "",
      tone = "professional",
      outputFormat = "plain",
      priority = "normal",
      variables = {},
      maxTokens = 1500,
      temperature = 0.7,
      useAgents = true,
      agentPreference = [],
    } = options;

    // First, try to determine if we need a specialized agent
    let agentResponse: AgentResponse | null = null;
    let shouldUseAgent = useAgents;

    if (shouldUseAgent) {
      if (!agentRouter) {
        shouldUseAgent = false;
      }

      try {
        const agentRequest: AgentRequest = {
          query,
          context,
          options: {
            tone,
            outputFormat,
            priority,
            variables,
            maxTokens,
            temperature,
          },
        };

        agentResponse = await agentRouter.routeRequest(agentRequest);

        // Check if this is a request that requires payment
        if ((agentResponse as any).requiresPayment) {
          // Return a special response indicating payment is required
          return {
            response:
              "Payment required for this service. Please complete the payment to proceed.",
            metadata: {
              template: "agent_coordination",
              tokens: 0,
              responseTime: Date.now() - startTime,
              agentUsed: agentResponse.agentId,
              agentName: agentResponse.agentName,
              confidence: 0.9,
              requiresPayment: true,
              paymentAmount: "$0.01",
              paymentNetwork: "polygon-amoy",
            } as any,
            agentResponse: {
              ...agentResponse,
              requiresPayment: true,
            } as any,
          };
        }

        if (agentResponse.success) {
          const responseTime = Date.now() - startTime;

          return {
            response: this.formatAgentResponse(agentResponse, outputFormat),
            metadata: {
              template: "agent_coordination",
              tokens: agentResponse.metadata?.tokens || 0,
              responseTime,
              agentUsed: agentResponse.agentId,
              agentName: agentResponse.agentName,
              confidence: 0.9,
            },
            agentResponse,
          };
        } else {
          // Agent failed, provide specific error message for image generation
          if (
            query.toLowerCase().includes("image") ||
            query.toLowerCase().includes("generate") ||
            query.toLowerCase().includes("picture")
          ) {
            return {
              response: `I apologize, but the image generation service is currently unavailable. ${agentResponse.error}\n\nPlease try again later or contact support if the issue persists.`,
              metadata: {
                template: "agent_coordination",
                tokens: 0,
                responseTime: Date.now() - startTime,
                agentUsed: agentResponse.agentId,
                agentName: agentResponse.agentName,
                confidence: 0.1,
              },
              agentResponse,
            };
          }
        }
      } catch (error) {
        console.error("Error calling agent:", error);
        // Fall back to main AI
      }
    }

    // Fall back to main AI with enhanced prompting
    const selectedTemplate = this.selectTemplate(query, template, tone);
    const systemPrompt = this.buildSystemPrompt(
      selectedTemplate,
      context,
      tone
    );
    const userPrompt = this.buildUserPrompt(
      selectedTemplate,
      query,
      context,
      tone,
      outputFormat,
      priority,
      variables
    );

    // Simulate OpenAI API call (replace with actual implementation)
    const response = await this.callMainAI(
      systemPrompt,
      userPrompt,
      maxTokens,
      temperature
    );
    const responseTime = Date.now() - startTime;

    return {
      response: this.formatResponse(response, outputFormat),
      metadata: {
        template: selectedTemplate,
        tokens: this.estimateTokens(systemPrompt + userPrompt + response),
        responseTime,
        confidence: 0.8,
      },
      agentResponse: agentResponse || undefined,
    };
  }

  private selectTemplate(
    query: string,
    preferredTemplate: string,
    tone: string
  ): string {
    const queryLower = query.toLowerCase();

    // Check for specific capabilities
    if (
      queryLower.includes("image") ||
      queryLower.includes("picture") ||
      queryLower.includes("visual")
    ) {
      return "image_generation";
    }
    if (
      queryLower.includes("code") ||
      queryLower.includes("programming") ||
      queryLower.includes("debug")
    ) {
      return "technical";
    }
    if (
      queryLower.includes("creative") ||
      queryLower.includes("write") ||
      queryLower.includes("story")
    ) {
      return "creative";
    }

    // Use preferred template if it exists
    if (this.templates[preferredTemplate as keyof typeof this.templates]) {
      return preferredTemplate;
    }

    // Default based on tone
    if (tone === "technical") return "technical";
    if (tone === "creative") return "creative";

    return "general";
  }

  private buildSystemPrompt(
    template: string,
    context: string,
    tone: string
  ): string {
    const templateData =
      this.templates[template as keyof typeof this.templates] ||
      this.templates.general;
    let systemPrompt = templateData.system;

    // Add context-specific instructions
    if (context) {
      systemPrompt += `\n\nAdditional Context: ${context}`;
    }

    // Add tone-specific instructions
    const toneInstructions = this.getToneInstructions(tone);
    systemPrompt += `\n\nTone Guidelines: ${toneInstructions}`;

    return systemPrompt;
  }

  private buildUserPrompt(
    template: string,
    query: string,
    context: string,
    tone: string,
    outputFormat: string,
    priority: string,
    variables: Record<string, string>
  ): string {
    const templateData =
      this.templates[template as keyof typeof this.templates] ||
      this.templates.general;
    let userPrompt = templateData.user;

    // Replace placeholders
    userPrompt = userPrompt.replace("{query}", query);
    userPrompt = userPrompt.replace("{context}", context || "None provided");
    userPrompt = userPrompt.replace("{tone}", tone);
    userPrompt = userPrompt.replace("{outputFormat}", outputFormat);
    userPrompt = userPrompt.replace("{priority}", priority);

    // Replace custom variables
    for (const [key, value] of Object.entries(variables)) {
      userPrompt = userPrompt.replace(new RegExp(`{${key}}`, "g"), value);
    }

    return userPrompt;
  }

  private getToneInstructions(tone: string): string {
    const toneMap: Record<string, string> = {
      professional:
        "Use formal, business-appropriate language. Be precise and authoritative.",
      casual:
        "Use friendly, conversational language. Be approachable and relaxed.",
      technical:
        "Use precise technical terminology. Include relevant technical details and specifications.",
      creative:
        "Use imaginative, expressive language. Be inspiring and original.",
      friendly: "Use warm, welcoming language. Be helpful and encouraging.",
    };
    return toneMap[tone] || toneMap.professional;
  }

  private async callMainAI(
    systemPrompt: string,
    userPrompt: string,
    maxTokens: number,
    temperature: number
  ): Promise<string> {
    // This would be replaced with actual OpenAI API call
    // For now, return a simulated response
    return `I understand your request. Based on your query, I can help you with this task. If you need specialized capabilities like image generation, data analysis, or code development, I can coordinate with the appropriate specialized agents to provide the best assistance.

Your request: "${
      userPrompt.split("User Query: ")[1]?.split("\n")[0] || "Not specified"
    }"

I'm here to help coordinate the best solution for your needs. Would you like me to connect you with a specialized agent, or can I assist you directly?`;
  }

  private formatAgentResponse(
    agentResponse: AgentResponse,
    outputFormat: string
  ): string {
    if (!agentResponse.data)
      return "Agent response received but no data provided.";

    let response = "";

    if (outputFormat === "json") {
      response = JSON.stringify(agentResponse.data, null, 2);
    } else if (outputFormat === "markdown") {
      response = this.formatAsMarkdown(agentResponse.data);
    } else if (outputFormat === "structured") {
      response = this.formatAsStructured(agentResponse.data);
    } else {
      response =
        agentResponse.data.message ||
        agentResponse.data.response ||
        JSON.stringify(agentResponse.data);
    }

    // Add agent attribution
    if (agentResponse.agentName) {
      response += `\n\n*Response generated by ${agentResponse.agentName}*`;
    }

    return response;
  }

  private formatResponse(response: string, outputFormat: string): string {
    if (outputFormat === "json") {
      return JSON.stringify({ response }, null, 2);
    } else if (outputFormat === "markdown") {
      return `# Response\n\n${response}`;
    } else if (outputFormat === "structured") {
      return `**Response:**\n${response}`;
    }
    return response;
  }

  private formatAsMarkdown(data: any): string {
    if (typeof data === "string") return data;
    if (data.message) return data.message;
    if (data.response) return data.response;
    return `\`\`\`json\n${JSON.stringify(data, null, 2)}\n\`\`\``;
  }

  private formatAsStructured(data: any): string {
    if (typeof data === "string") return data;
    if (data.message) return `**Message:** ${data.message}`;
    if (data.response) return `**Response:** ${data.response}`;
    return `**Data:** ${JSON.stringify(data, null, 2)}`;
  }

  private estimateTokens(text: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  async getAvailableAgents() {
    return await agentRouter.getAvailableAgents();
  }

  async checkAgentHealth(agentId: string) {
    return await agentRouter.checkAgentHealth(agentId);
  }
}

export const enhancedPromptManager = new EnhancedPromptManager();
