import { createPublicClient, createWalletClient, http, parseUnits } from "viem";
import { polygonAmoy } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { wrapFetchWithPayment } from "x402-fetch";
import { createSigner } from "x402/types";

const USDC_ADDRESS = "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582";
const MAIN_AGENT_ADDRESS = "0x77e2cfA8B4684F70a55F26DF6d1f8111b933216a";
const IMAGE_AGENT_ADDRESS = "0xcb26Aa42d9D271d8D8170Bd82b1a6d628D56a835";
const FACILITATOR_URL = "https://x402.polygon.technology/";

// You'll need to add the main agent's private key to environment variables
const MAIN_AGENT_PRIVATE_KEY = process.env.MAIN_AGENT_PRIVATE_KEY;

const USDC_ABI = [
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "transfer",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "to", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
  {
    name: "balanceOf",
    type: "function",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
  },
] as const;

export class ServerPaymentService {
  private publicClient: any;
  private walletClient: any;
  private account: any;

  constructor() {
    console.log("🔧 Creating ServerPaymentService...");
    if (!MAIN_AGENT_PRIVATE_KEY) {
      console.error("❌ MAIN_AGENT_PRIVATE_KEY not found");
      throw new Error(
        "MAIN_AGENT_PRIVATE_KEY environment variable is required"
      );
    }
    console.log("✅ MAIN_AGENT_PRIVATE_KEY found");

    this.publicClient = createPublicClient({
      chain: polygonAmoy,
      transport: http(),
    });

    this.account = privateKeyToAccount(MAIN_AGENT_PRIVATE_KEY as `0x${string}`);
    console.log("✅ Account created:", this.account.address);

    this.walletClient = createWalletClient({
      account: this.account,
      chain: polygonAmoy,
      transport: http(),
    });
    console.log("✅ Wallet client created");
  }

  async checkMainAgentBalance(): Promise<bigint> {
    const balance = await this.publicClient.readContract({
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: "balanceOf",
      args: [MAIN_AGENT_ADDRESS],
    });
    return balance as bigint;
  }

  async payImageAgent(
    amount: string,
    prompt: string
  ): Promise<{ success: boolean; response?: any; error?: string }> {
    try {
      const balance = await this.checkMainAgentBalance();
      const cleanAmount = amount.replace("$", "");
      const requiredAmount = parseUnits(cleanAmount, 6);

      if (balance < requiredAmount) {
        return {
          success: false,
          error: `Insufficient USDC balance. Required: ${amount} USDC, Available: ${(
            Number(balance) / 1e6
          ).toFixed(6)} USDC`,
        };
      }

      // Use x402-fetch to make the payment to the image agent
      console.log("🔧 Creating wrapped fetch...");
      const wrappedFetch = wrapFetchWithPayment(fetch, this.walletClient);
      console.log("✅ Wrapped fetch created");

      console.log("🔧 Making request to image agent...");
      console.log("🔧 Request details:", {
        url: "http://localhost:3001/api/generate",
        method: "POST",
        body: JSON.stringify({ prompt }),
      });

      // Retry mechanism for x402 payments
      let response;
      let lastError;
      const maxRetries = 3;

      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
          console.log(`🔧 Attempt ${attempt}/${maxRetries} to image agent...`);
          response = await wrappedFetch("http://localhost:3001/api/generate", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ prompt }),
          });
          break; // Success, exit retry loop
        } catch (error) {
          lastError = error;
          console.error(`❌ Attempt ${attempt} failed:`, error);
          if (attempt < maxRetries) {
            console.log(`⏳ Waiting 2 seconds before retry...`);
            await new Promise((resolve) => setTimeout(resolve, 2000));
          }
        }
      }

      if (!response) {
        throw lastError || new Error("All retry attempts failed");
      }
      console.log("✅ Response received:", response.status);
      console.log(
        "✅ Response headers:",
        Object.fromEntries(response.headers.entries())
      );

      if (!response.ok) {
        const errorData = await response.json();
        return {
          success: false,
          error: errorData.error || "X402 payment failed",
        };
      }

      const data = await response.json();
      return { success: true, response: data };
    } catch (error) {
      console.error("Server payment error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Payment failed",
      };
    }
  }
}
