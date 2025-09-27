import { NextRequest, NextResponse } from "next/server";
import { agentRouter } from "@/lib/agent-router";

export async function POST(request: NextRequest) {
  try {
    const { query } = await request.json();

    if (!query) {
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    const result = await agentRouter.routeRequest({
      query,
      context: "",
      options: {
        tone: "professional",
        outputFormat: "plain",
        priority: "medium",
        variables: {},
        maxTokens: 1000,
        temperature: 0.7,
      },
    });

    return NextResponse.json({
      query,
      result,
      agents: await agentRouter.getAvailableAgents(),
    });
  } catch (error) {
    console.error("Test Agent API error:", error);
    return NextResponse.json(
      {
        error: "Failed to test agent routing",
        details: (error as any)?.message,
      },
      { status: 500 }
    );
  }
}
