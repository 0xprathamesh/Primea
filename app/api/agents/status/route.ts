import { NextRequest, NextResponse } from "next/server";
import { agentRouter } from "@/lib/agent-router";

export async function GET(request: NextRequest) {
  try {
    const agents = await agentRouter.getAvailableAgents();

    // Check health of all agents
    const healthChecks = await Promise.allSettled(
      agents.map((agent) => agentRouter.checkAgentHealth(agent.id))
    );

    const agentStatuses = agents.map((agent, index) => {
      const healthCheck = healthChecks[index];
      const isHealthy = healthCheck.status === "fulfilled" && healthCheck.value;

      return {
        ...agent,
        status: isHealthy ? "online" : "offline",
        lastChecked: new Date().toISOString(),
      };
    });

    const onlineCount = agentStatuses.filter(
      (agent) => agent.status === "online"
    ).length;
    const totalCount = agentStatuses.length;

    return NextResponse.json({
      success: true,
      agents: agentStatuses,
      summary: {
        total: totalCount,
        online: onlineCount,
        offline: totalCount - onlineCount,
      },
      lastChecked: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error checking agent status:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to check agent status",
        agents: [],
        summary: { total: 0, online: 0, offline: 0 },
      },
      { status: 500 }
    );
  }
}
