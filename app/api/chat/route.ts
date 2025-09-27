import { NextRequest, NextResponse } from "next/server";
import { generateEnhancedResponse, getSystemStatus } from "@/lib/openai";
import { enhancedPromptManager } from "@/lib/enhanced-prompt-manager";

export async function POST(request: NextRequest) {
  try {
    const {
      query,
      template,
      context,
      tone,
      outputFormat,
      priority,
      variables,
    } = await request.json();

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const options = {
      template,
      context,
      tone,
      outputFormat,
      priority,
      variables,
      maxTokens: 1500,
      temperature: 0.7,
    };

    const enhancedResult = await enhancedPromptManager.generateEnhancedResponse(
      query,
      {
        template,
        context,
        tone,
        outputFormat,
        priority,
        variables,
        maxTokens: 1500,
        temperature: 0.7,
        useAgents: true,
      }
    );

    if (
      enhancedResult.agentResponse?.success ||
      (enhancedResult.agentResponse as any)?.requiresPayment
    ) {
      return NextResponse.json({
        response: enhancedResult.response,
        metadata: {
          ...enhancedResult.metadata,
          agentUsed: enhancedResult.agentResponse?.agentName,
          agentId: enhancedResult.agentResponse?.agentId,
        },
        agentResponse: enhancedResult.agentResponse,
      });
    }
    const result = await generateEnhancedResponse(query, options);

    return NextResponse.json({
      response: result.response,
      metadata: result.metadata,
    });
  } catch (error) {
    console.error("Chat API error:", error);
    return NextResponse.json(
      { error: "Failed to generate response" },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const status = getSystemStatus();
    return NextResponse.json({ status });
  } catch (error) {
    console.error("Status API error:", error);
    return NextResponse.json(
      { error: "Failed to get system status" },
      { status: 500 }
    );
  }
}
