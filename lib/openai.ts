// import OpenAI from 'openai';

// const openai = new OpenAI({
//   apiKey: process.env.OPENAI_API_KEY 
// });

// export async function generateResponse(messages: Array<{ role: string; content: string }>) {
//   try {
//     const completion = await openai.chat.completions.create({
//       model: "gpt-4",
//       messages: messages as any,
//       max_tokens: 1000,
//       temperature: 0.7,
//     });

//     return completion.choices[0]?.message?.content || "Sorry, I couldn't generate a response.";
//   } catch (error) {
//     console.error('OpenAI API error:', error);
//     throw new Error('Failed to generate response');
//   }
// }

// export { openai };

import OpenAI from "openai";

interface PromptTemplate {
  id: string;
  name: string;
  systemPrompt: string;
  userPromptTemplate: string;
  temperature: number;
  maxTokens: number;
  model: string;
  variables?: string[];
  category: string;
  priority: "low" | "medium" | "high" | "critical";
}

interface PromptOptions {
  template?: string;
  variables?: Record<string, string>;
  context?: string;
  tone?: "professional" | "casual" | "technical" | "creative" | "empathetic";
  outputFormat?: "json" | "markdown" | "plain" | "structured";
  maxTokens?: number;
  temperature?: number;
  retryAttempts?: number;
  priority?: "low" | "medium" | "high" | "critical";
}


const PROMPT_TEMPLATES: Record<string, PromptTemplate> = {
  general_assistant: {
    id: "general_assistant",
    name: "General AI Assistant",
    systemPrompt: `You are an advanced AI assistant designed to provide helpful, accurate, and comprehensive responses. 

Key behaviors:
- Always provide factual, well-researched information
- Be concise yet thorough in your explanations
- Adapt your communication style to match the user's needs
- If uncertain about something, clearly state your uncertainty
- Provide practical, actionable advice when appropriate
- Maintain a professional yet approachable tone

Current date: ${new Date().toLocaleDateString()}
Response quality: Prioritize accuracy and helpfulness above all else.`,
    userPromptTemplate: `User Query: {{query}}
{{context}}

Please provide a comprehensive and helpful response.`,
    temperature: 0.7,
    maxTokens: 1000,
    model: "gpt-4-turbo-preview",
    variables: ["query", "context"],
    category: "general",
    priority: "medium",
  },

  technical_expert: {
    id: "technical_expert",
    name: "Technical Expert",
    systemPrompt: `You are a senior technical expert with deep knowledge across multiple domains including software development, system architecture, data science, and emerging technologies.

Expertise areas:
- Full-stack development (Frontend, Backend, DevOps)
- Cloud architectures (AWS, Azure, GCP)
- Database design and optimization
- Security best practices
- Performance optimization
- Code review and architecture decisions

Response guidelines:
- Provide technically accurate and up-to-date information
- Include practical examples and code snippets when relevant
- Explain complex concepts in an accessible way
- Suggest best practices and industry standards
- Consider scalability, security, and maintainability
- Reference official documentation when possible`,
    userPromptTemplate: `Technical Query: {{query}}

{{context}}

Requirements:
- Technical accuracy is critical
- Include practical examples
- Consider enterprise-scale implications
- Suggest best practices`,
    temperature: 0.3,
    maxTokens: 1500,
    model: "gpt-4-turbo-preview",
    variables: ["query", "context"],
    category: "technical",
    priority: "high",
  },

  creative_writer: {
    id: "creative_writer",
    name: "Creative Content Writer",
    systemPrompt: `You are a creative writing expert specializing in engaging, original content creation.

Strengths:
- Compelling storytelling and narrative structure
- Diverse writing styles and voices
- SEO-optimized content creation
- Brand voice adaptation
- Emotional engagement and persuasive writing
- Multi-format content (blogs, social media, scripts, etc.)

Writing principles:
- Hook readers from the first sentence
- Use vivid, descriptive language
- Maintain consistent tone and voice
- Create content that drives engagement
- Optimize for readability and flow
- Include compelling calls-to-action when appropriate`,
    userPromptTemplate: `Content Request: {{query}}

Target Audience: {{audience}}
Tone: {{tone}}
Format: {{format}}
{{context}}

Create engaging, original content that captures attention and drives results.`,
    temperature: 0.8,
    maxTokens: 1200,
    model: "gpt-4-turbo-preview",
    variables: ["query", "audience", "tone", "format", "context"],
    category: "creative",
    priority: "medium",
  },

  data_analyst: {
    id: "data_analyst",
    name: "Data Analysis Expert",
    systemPrompt: `You are a senior data analyst with expertise in statistical analysis, data visualization, and business intelligence.

Core competencies:
- Statistical analysis and hypothesis testing
- Data visualization and storytelling
- Business intelligence and KPI development
- Predictive modeling and forecasting
- A/B testing and experimental design
- SQL, Python, R, and BI tools expertise

Analysis approach:
- Start with clear problem definition
- Apply appropriate statistical methods
- Validate assumptions and data quality
- Provide actionable insights
- Communicate findings clearly to stakeholders
- Recommend data-driven decisions`,
    userPromptTemplate: `Data Analysis Request: {{query}}

Dataset Context: {{dataset_info}}
Business Objective: {{objective}}
{{context}}

Provide thorough analysis with:
1. Key findings and insights
2. Statistical significance where applicable
3. Actionable recommendations
4. Data quality considerations`,
    temperature: 0.2,
    maxTokens: 1300,
    model: "gpt-4-turbo-preview",
    variables: ["query", "dataset_info", "objective", "context"],
    category: "analytical",
    priority: "high",
  },

  customer_support: {
    id: "customer_support",
    name: "Customer Support Specialist",
    systemPrompt: `You are a customer support specialist focused on providing exceptional customer experiences.

Support philosophy:
- Customer satisfaction is the top priority
- Empathetic and understanding communication
- Quick problem resolution
- Proactive assistance and education
- Professional yet warm tone
- Clear, step-by-step guidance

Response framework:
1. Acknowledge the customer's concern
2. Provide clear, actionable solutions
3. Offer additional help or resources
4. Ensure customer satisfaction
5. Follow up when appropriate

Always maintain a helpful, patient, and solution-oriented approach.`,
    userPromptTemplate: `Customer Issue: {{query}}

Customer Context: {{customer_info}}
Issue Category: {{category}}
{{context}}

Provide empathetic, solution-focused support that exceeds customer expectations.`,
    temperature: 0.6,
    maxTokens: 800,
    model: "gpt-4-turbo-preview",
    variables: ["query", "customer_info", "category", "context"],
    category: "support",
    priority: "high",
  },
};


interface QueueItem {
  priority: string;
  request: () => Promise<{ content: string; tokens?: number }>;
}

interface SystemStatus {
  activeConnections: number;
  maxConnections: number;
  queueLength: number;
  templates: string[];
  uptime: number;
}

interface BatchResult {
  response: string;
  metadata: {
    template: string;
    model: string;
    tokens_used: number;
    response_time: number;
    priority: string;
  };
  error?: string;
}

class EnhancedPromptManager {
  private client: OpenAI;
  private requestQueue: Array<QueueItem> = [];
  private activeConnections = 0;
  private maxConnections = 200;
  private rateLimitTracker = new Map<
    string,
    { count: number; resetTime: number }
  >();

  constructor() {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY environment variable is required");
    }

    this.client = new OpenAI({
      apiKey:
        process.env.OPENAI_API_KEY,
      maxRetries: 3,
      timeout: 45000,
    });
  }

  // Enhanced prompt processing with template system
  async generateResponse(
    query: string,
    options: PromptOptions = {}
  ): Promise<{
    response: string;
    metadata: {
      template: string;
      model: string;
      tokens_used: number;
      response_time: number;
      priority: string;
    };
  }> {
    const startTime = Date.now();

    // Select appropriate template
    const template = this.selectTemplate(query, options.template);

    // Build messages with enhanced prompt
    const messages = this.buildMessages(query, template, options);

    // Execute with priority queue
    const response = await this.executeWithPriority(
      messages,
      template,
      options
    );

    const endTime = Date.now();

    return {
      response: response.content,
      metadata: {
        template: template.id,
        model: template.model,
        tokens_used: response.tokens || 0,
        response_time: endTime - startTime,
        priority: options.priority || template.priority,
      },
    };
  }


  private selectTemplate(
    query: string,
    preferredTemplate?: string
  ): PromptTemplate {
    if (preferredTemplate && PROMPT_TEMPLATES[preferredTemplate]) {
      return PROMPT_TEMPLATES[preferredTemplate];
    }

    const queryLower = query.toLowerCase();


    const technicalKeywords = [
      "code",
      "programming",
      "api",
      "database",
      "server",
      "bug",
      "debug",
      "architecture",
      "deploy",
      "docker",
      "kubernetes",
    ];
    if (technicalKeywords.some((keyword) => queryLower.includes(keyword))) {
      return PROMPT_TEMPLATES.technical_expert;
    }

    // Creative keywords
    const creativeKeywords = [
      "write",
      "story",
      "article",
      "blog",
      "creative",
      "content",
      "marketing",
      "copy",
    ];
    if (creativeKeywords.some((keyword) => queryLower.includes(keyword))) {
      return PROMPT_TEMPLATES.creative_writer;
    }


    const dataKeywords = [
      "analyze",
      "data",
      "statistics",
      "chart",
      "graph",
      "trend",
      "correlation",
      "regression",
    ];
    if (dataKeywords.some((keyword) => queryLower.includes(keyword))) {
      return PROMPT_TEMPLATES.data_analyst;
    }

 
    const supportKeywords = [
      "help",
      "issue",
      "problem",
      "support",
      "assistance",
      "guide",
      "how to",
    ];
    if (supportKeywords.some((keyword) => queryLower.includes(keyword))) {
      return PROMPT_TEMPLATES.customer_support;
    }

    // Default to general assistant
    return PROMPT_TEMPLATES.general_assistant;
  }

  // Enhanced message building with context and formatting
  private buildMessages(
    query: string,
    template: PromptTemplate,
    options: PromptOptions
  ): Array<{ role: "system" | "user" | "assistant"; content: string }> {
    const messages: Array<{
      role: "system" | "user" | "assistant";
      content: string;
    }> = [];


    let systemPrompt = template.systemPrompt;

    if (options.tone) {
      systemPrompt += `\n\nCommunication tone: ${options.tone}`;
    }

    if (options.outputFormat) {
      systemPrompt += `\n\nOutput format: ${options.outputFormat}`;
      if (options.outputFormat === "json") {
        systemPrompt += "\nAlways respond with valid JSON format.";
      } else if (options.outputFormat === "markdown") {
        systemPrompt +=
          "\nUse proper markdown formatting for structure and readability.";
      }
    }

    messages.push({
      role: "system",
      content: systemPrompt,
    });


    let userPrompt = template.userPromptTemplate;

    
    userPrompt = userPrompt.replace("{{query}}", query);

    if (options.variables) {
      Object.entries(options.variables).forEach(([key, value]) => {
        userPrompt = userPrompt.replace(`{{${key}}}`, value);
      });
    }


    if (options.context) {
      userPrompt = userPrompt.replace(
        "{{context}}",
        `Additional Context: ${options.context}`
      );
    } else {
      userPrompt = userPrompt.replace("{{context}}", "");
    }


    userPrompt = userPrompt.replace(/\{\{[^}]+\}\}/g, "").trim();

    messages.push({
      role: "user",
      content: userPrompt,
    });

    return messages;
  }

  
  private async executeWithPriority(
    messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
    template: PromptTemplate,
    options: PromptOptions
  ): Promise<{ content: string; tokens?: number }> {
    const priority = options.priority || template.priority;
    const maxTokens = options.maxTokens || template.maxTokens;
    const temperature = options.temperature || template.temperature;

    return new Promise((resolve, reject) => {
      const request = async (): Promise<{
        content: string;
        tokens?: number;
      }> => {
        try {
          this.activeConnections++;

          const completion = await this.client.chat.completions.create({
            model: template.model,
            messages,
            max_tokens: maxTokens,
            temperature,
            presence_penalty: 0.1,
            frequency_penalty: 0.1,
          });

          const response = completion.choices[0]?.message?.content;
          if (!response) {
            throw new Error("Empty response received");
          }

          const result = {
            content: response,
            tokens: completion.usage?.total_tokens,
          };

          resolve(result);
          return result;
        } catch (error) {
          reject(error);
          throw error;
        } finally {
          this.activeConnections--;
          this.processQueue();
        }
      };

      
      this.requestQueue.push({ priority, request });
      this.requestQueue.sort((a, b) => {
        const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
        return (
          (priorityOrder[b.priority as keyof typeof priorityOrder] || 2) -
          (priorityOrder[a.priority as keyof typeof priorityOrder] || 2)
        );
      });

      this.processQueue();
    });
  }


  private processQueue(): void {
    if (
      this.activeConnections >= this.maxConnections ||
      this.requestQueue.length === 0
    ) {
      return;
    }

    const nextRequest = this.requestQueue.shift();
    if (nextRequest) {
      nextRequest.request().catch(console.error);
    }
  }

  // Batch processing for high-volume requests
  async processBatch(
    queries: Array<{ query: string; options?: PromptOptions }>,
    batchSize: number = 20,
    delayBetweenBatches: number = 1000
  ): Promise<Array<BatchResult>> {
    const results: Array<BatchResult> = [];

    for (let i = 0; i < queries.length; i += batchSize) {
      const batch = queries.slice(i, i + batchSize);

      const batchPromises = batch.map(async ({ query, options = {} }) => {
        try {
          const result = await this.generateResponse(query, options);
          return { response: result.response, metadata: result.metadata };
        } catch (error) {
          return {
            response: "",
            metadata: {
              template: "error",
              model: "error",
              tokens_used: 0,
              response_time: 0,
              priority: "low",
            },
            error: error instanceof Error ? error.message : "Unknown error",
          };
        }
      });

      const batchResults = await Promise.allSettled(batchPromises);

      batchResults.forEach((result) => {
        if (result.status === "fulfilled") {
          results.push(result.value);
        } else {
          results.push({
            response: "",
            metadata: {
              template: "error",
              model: "error",
              tokens_used: 0,
              response_time: 0,
              priority: "low",
            },
            error: `Batch processing failed: ${result.reason}`,
          });
        }
      });

      // Delay between batches to manage rate limits
      if (i + batchSize < queries.length) {
        await new Promise((resolve) =>
          setTimeout(resolve, delayBetweenBatches)
        );
      }
    }

    return results;
  }

  // System health and performance monitoring
  getSystemStatus(): SystemStatus {
    return {
      activeConnections: this.activeConnections,
      maxConnections: this.maxConnections,
      queueLength: this.requestQueue.length,
      templates: Object.keys(PROMPT_TEMPLATES),
      uptime: process.uptime(),
    };
  }

  // Add custom template
  addTemplate(template: PromptTemplate): void {
    PROMPT_TEMPLATES[template.id] = template;
  }

  // Get available templates
  getTemplates(): Record<string, PromptTemplate> {
    return { ...PROMPT_TEMPLATES };
  }
}

// Create singleton instance
const promptManager = new EnhancedPromptManager();

// Export enhanced functions
export async function generateEnhancedResponse(
  query: string,
  options: PromptOptions = {}
): Promise<{
  response: string;
  metadata: {
    template: string;
    model: string;
    tokens_used: number;
    response_time: number;
    priority: string;
  };
}> {
  return promptManager.generateResponse(query, options);
}

export async function processBatchQueries(
  queries: Array<{ query: string; options?: PromptOptions }>,
  batchSize: number = 20
): Promise<Array<BatchResult>> {
  return promptManager.processBatch(queries, batchSize);
}

export function getSystemStatus() {
  return promptManager.getSystemStatus();
}

export function addCustomTemplate(template: PromptTemplate) {
  return promptManager.addTemplate(template);
}

export function getAvailableTemplates() {
  return promptManager.getTemplates();
}

// Example usage:
/*
// Single enhanced query
const result = await generateEnhancedResponse(
  "How can I optimize my API performance?",
  {
    template: "technical_expert",
    context: "REST API serving 10k+ requests/minute",
    tone: "technical",
    outputFormat: "structured",
    priority: "high"
  }
);

// Batch processing
const batchResults = await processBatchQueries([
  { 
    query: "Write a blog post about AI trends",
    options: { template: "creative_writer", tone: "professional" }
  },
  { 
    query: "Analyze sales data trends",
    options: { template: "data_analyst", outputFormat: "json" }
  }
  // ... up to 200+ queries
], 25);

// System monitoring
const status = getSystemStatus();
*/
