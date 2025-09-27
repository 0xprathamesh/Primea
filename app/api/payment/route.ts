import { NextRequest, NextResponse } from "next/server";
import { ServerPaymentService } from "@/lib/server-payment-service";

export async function POST(request: NextRequest) {
  console.log("🔧 Payment API called");
  try {
    const { query, paymentDetails } = await request.json();
    console.log("🔧 Query received:", query);

    if (!query) {
      console.log("❌ No query provided");
      return NextResponse.json({ error: "Query is required" }, { status: 400 });
    }

    console.log("🔧 Creating ServerPaymentService...");
    // Create server payment service
    const paymentService = new ServerPaymentService();

    console.log("🔧 Calling payImageAgent...");
    // Pay the image agent and get the response
    const result = await paymentService.payImageAgent("$0.01", query);
    console.log("🔧 Payment result:", result);

    if (result.success) {
      console.log("✅ Payment successful, returning response");
      return NextResponse.json({
        success: true,
        response: "Image generated successfully!",
        metadata: {
          template: "agent_coordination",
          tokens: 0,
          responseTime: 0,
          agentUsed: "image_generation_agent",
          agentName: "Image Generation Agent",
          confidence: 0.9,
        },
        agentResponse: {
          success: true,
          response: result.response,
          metadata: result.response?.metadata,
        },
      });
    } else {
      console.log("❌ Payment failed:", result.error);
      return NextResponse.json(
        { error: result.error || "Payment failed" },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("❌ Payment API error:", error);
    console.error("❌ Error type:", typeof error);
    console.error("❌ Error constructor:", error?.constructor?.name);
    console.error("❌ Error message:", (error as any)?.message);
    console.error("❌ Error stack:", (error as any)?.stack);

    let errorMessage = "Internal server error";
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === "string") {
      errorMessage = error;
    } else if (error && typeof error === "object") {
      errorMessage = (error as any).message || JSON.stringify(error);
    }

    return NextResponse.json(
      {
        error: errorMessage,
        details: typeof error === "object" ? error : null,
      },
      { status: 500 }
    );
  }
}
