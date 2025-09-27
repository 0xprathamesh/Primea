import {
  writeContract,
  waitForTransactionReceipt,
  readContract,
} from "viem/actions";
import { parseUnits } from "viem";
import { PublicClient, WalletClient, Address } from "viem";
import { polygonAmoy } from "viem/chains";

const USDC_ADDRESS = "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582";
const MAIN_AGENT_ADDRESS = "0x77e2cfA8B4684F70a55F26DF6d1f8111b933216a"; // Main agent address
const IMAGE_AGENT_ADDRESS = "0xcb26Aa42d9D271d8D8170Bd82b1a6d628D56a835"; // Image agent address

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

export class X402PaymentService {
  private client: PublicClient | WalletClient;
  private account: any; // Accept any account type from wagmi

  constructor(client: PublicClient | WalletClient, account: any) {
    this.client = client;
    this.account = account;
  }

  async checkUSDCBalance(): Promise<bigint> {
    console.log("🔍 USDC BALANCE CHECK DEBUG:");
    console.log("- Contract Address:", USDC_ADDRESS);
    console.log("- User Address:", this.account.address);
    console.log("- Function: balanceOf");
    console.log("- Expected Decimals: 6");

    const balance = await readContract(this.client, {
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: "balanceOf",
      args: [this.account.address],
    });

    console.log("📊 Raw balance returned:", balance.toString());
    console.log("📊 Balance type:", typeof balance);

    return balance as bigint;
  }

  async approveUSDC(
    amount: string,
    spender: Address = MAIN_AGENT_ADDRESS
  ): Promise<string> {
    const cleanAmount = amount.replace("$", "");
    const amountInWei = parseUnits(cleanAmount, 6);
    const hash = await writeContract(this.client as WalletClient, {
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: "approve",
      args: [spender, amountInWei],
      account: this.account.address,
      chain: polygonAmoy,
    });
    await waitForTransactionReceipt(this.client, { hash });
    return hash;
  }

  async transferUSDC(
    amount: string,
    to: Address = MAIN_AGENT_ADDRESS
  ): Promise<string> {
    const cleanAmount = amount.replace("$", "");
    const amountInWei = parseUnits(cleanAmount, 6);
    const hash = await writeContract(this.client as WalletClient, {
      address: USDC_ADDRESS,
      abi: USDC_ABI,
      functionName: "transfer",
      args: [to, amountInWei],
      account: this.account.address,
      chain: polygonAmoy,
    });
    await waitForTransactionReceipt(this.client, { hash });
    return hash;
  }

  // User pays main agent
  async makePaymentToMainAgent(
    amount: string
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const balance = await this.checkUSDCBalance();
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

      const approveHash = await this.approveUSDC(amount, MAIN_AGENT_ADDRESS);
      const transferHash = await this.transferUSDC(amount, MAIN_AGENT_ADDRESS);

      return {
        success: true,
        transactionHash: transferHash,
      };
    } catch (error) {
      console.error("Payment error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Payment failed",
      };
    }
  }

  // Main agent pays image agent
  async makePaymentToImageAgent(
    amount: string
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    try {
      const balance = await this.checkUSDCBalance();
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

      const approveHash = await this.approveUSDC(amount, IMAGE_AGENT_ADDRESS);
      const transferHash = await this.transferUSDC(amount, IMAGE_AGENT_ADDRESS);

      return {
        success: true,
        transactionHash: transferHash,
      };
    } catch (error) {
      console.error("Payment error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Payment failed",
      };
    }
  }

  // Legacy method for backward compatibility
  async makePayment(
    amount: string
  ): Promise<{ success: boolean; transactionHash?: string; error?: string }> {
    return this.makePaymentToMainAgent(amount);
  }
}
