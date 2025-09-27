import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

interface AgentInfo {
  id: string;
  name: string;
  description: string;
  capabilities: string[];
  endpoints: Record<string, string>;
  status: "online" | "offline" | "unknown";
  baseUrl?: string;
}

export async function GET(request: NextRequest) {
  try {
    const agentsDir = path.join(process.cwd(), "agents");
    const agentFiles = fs
      .readdirSync(agentsDir)
      .filter((file) => file.endsWith(".md"));

    const agents: AgentInfo[] = [];

    for (const file of agentFiles) {
      try {
        const filePath = path.join(agentsDir, file);
        const content = fs.readFileSync(filePath, "utf-8");

        // Parse the markdown file to extract agent information
        const agentInfo = parseAgentMarkdown(content);

        // Check if the agent is online by pinging its health endpoint
        if (agentInfo.baseUrl) {
          try {
            const healthResponse = await fetch(
              `${agentInfo.baseUrl}/api/health`,
              {
                method: "GET",
                signal: AbortSignal.timeout(5000), // 5 second timeout
              }
            );

            if (healthResponse.ok) {
              agentInfo.status = "online";
            } else {
              agentInfo.status = "offline";
            }
          } catch (error) {
            agentInfo.status = "offline";
          }
        } else {
          agentInfo.status = "unknown";
        }

        agents.push(agentInfo);
      } catch (error) {
        console.error(`Error parsing agent file ${file}:`, error);
      }
    }

    return NextResponse.json({
      success: true,
      agents: agents,
      total: agents.length,
      online: agents.filter((agent) => agent.status === "online").length,
    });
  } catch (error) {
    console.error("Error discovering agents:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to discover agents",
        agents: [],
        total: 0,
        online: 0,
      },
      { status: 500 }
    );
  }
}

function parseAgentMarkdown(content: string): AgentInfo {
  const lines = content.split("\n");
  let currentSection = "";
  const agentInfo: Partial<AgentInfo> = {
    capabilities: [],
    endpoints: {},
  };

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith("# ")) {
      agentInfo.name = trimmedLine.substring(2);
    } else if (trimmedLine.startsWith("## Overview")) {
      currentSection = "overview";
    } else if (trimmedLine.startsWith("## API Information")) {
      currentSection = "api";
    } else if (trimmedLine.startsWith("## Capabilities")) {
      currentSection = "capabilities";
    } else if (trimmedLine.startsWith("## Endpoints")) {
      currentSection = "endpoints";
    } else if (trimmedLine.startsWith("## Configuration")) {
      currentSection = "config";
    } else if (
      currentSection === "overview" &&
      trimmedLine &&
      !trimmedLine.startsWith("#")
    ) {
      agentInfo.description = trimmedLine;
    } else if (currentSection === "api" && trimmedLine.includes("Base URL")) {
      const match = trimmedLine.match(/`([^`]+)`/);
      if (match) {
        agentInfo.baseUrl = match[1];
      }
    } else if (
      currentSection === "capabilities" &&
      trimmedLine.startsWith("- ")
    ) {
      agentInfo.capabilities?.push(trimmedLine.substring(2));
    } else if (
      currentSection === "endpoints" &&
      trimmedLine.includes("**URL**:")
    ) {
      const match = trimmedLine.match(/\*\*URL\*\*:\s*`([^`]+)`/);
      if (match) {
        const url = match[1];
        const method = trimmedLine.includes("POST") ? "POST" : "GET";
        const endpointName = url.split("/").pop() || "unknown";
        agentInfo.endpoints![endpointName] = url;
      }
    }
  }

  // Generate ID from name if not found
  if (!agentInfo.id) {
    agentInfo.id =
      agentInfo.name?.toLowerCase().replace(/\s+/g, "_") || "unknown";
  }

  return agentInfo as AgentInfo;
}
