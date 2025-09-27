"use client";

import { useState, useEffect, useCallback } from "react";
import { useWallet } from "@/lib/wallet-provider";
import { ConnectWalletButton } from "@/components/connect-wallet-button";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Loader2,
  CreditCard,
  CheckCircle,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import { toast } from "sonner";
import { polygonAmoy } from "wagmi/chains";
import { X402PaymentService } from "@/lib/x402-payment-service";

interface PaymentFlowProps {
  amount: string;
  service: string;
  paymentDetails: unknown;
  onPaymentSuccess: () => void;
  onPaymentError: (error: string) => void;
}

const MAIN_AGENT_ADDRESS = "0x77e2cfA8B4684F70a55F26DF6d1f8111b933216a"; // Main agent address

export default function PaymentFlow({
  amount,
  service,
  paymentDetails,
  onPaymentSuccess,
  onPaymentError,
}: PaymentFlowProps) {
  const {
    address,
    isConnected,
    chainId,
    switchToPolygonAmoy,
    publicClient,
    walletClient,
  } = useWallet();
  const [paymentService, setPaymentService] =
    useState<X402PaymentService | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<string>("0");
  const [transactionHash, setTransactionHash] = useState<string | null>(null);

  const checkBalance = useCallback(async () => {
    if (!paymentService) {
      console.log("❌ No payment service available");
      return;
    }

    console.log("🔍 BALANCE CHECK DEBUG:");
    console.log("- Current chainId:", chainId);
    console.log("- Expected chainId:", polygonAmoy.id);
    console.log("- Address:", address);
    console.log("- Is connected:", isConnected);

    // Only check balance if connected to Polygon Amoy
    if (chainId !== polygonAmoy.id) {
      console.log("❌ WRONG NETWORK! Setting balance to 0");
      console.log("- You are on chain:", chainId);
      console.log(
        "- You need to be on chain:",
        polygonAmoy.id,
        "(Polygon Amoy)"
      );
      setUsdcBalance("0");
      return;
    }

    try {
      console.log("✅ On Polygon Amoy! Checking USDC balance...");
      console.log(
        "📍 USDC CONTRACT:",
        "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582"
      );
      console.log("📍 CHECKING ADDRESS:", address);
      console.log("📍 USDC DECIMALS: 6 (not 18!)");

      const balance = await paymentService.checkUSDCBalance();
      console.log("💰 Raw balance (wei):", balance.toString());

      // USDC uses 6 decimals, not 18!
      const formattedBalance = (Number(balance) / 1e6).toFixed(6);
      console.log("💰 Formatted balance:", formattedBalance, "USDC");
      console.log(
        "💰 Balance calculation: ",
        Number(balance),
        "/ 1000000 =",
        formattedBalance
      );

      setUsdcBalance(formattedBalance);
    } catch (err) {
      console.error("❌ Error checking balance:", err);
      console.error("❌ Error details:", err);
      setUsdcBalance("0");
    }
  }, [paymentService, chainId, address, isConnected]);

  useEffect(() => {
    if (isConnected && walletClient && address && publicClient) {
      const service = new X402PaymentService(walletClient, {
        address: address,
      });
      setPaymentService(service);
    } else {
      setPaymentService(null);
    }
  }, [isConnected, walletClient, address, publicClient]);

  useEffect(() => {
    if (paymentService) {
      checkBalance();
    }
  }, [paymentService, chainId, checkBalance]);

  const handleSwitchToAmoy = async () => {
    try {
      await switchToPolygonAmoy();
      toast.success("Switched to Polygon Amoy");
    } catch {
      toast.error("Failed to switch network");
    }
  };

  const handlePayment = async () => {
    if (!isConnected || !paymentService) {
      toast.error("Please connect your wallet first");
      return;
    }

    if (chainId !== polygonAmoy.id) {
      toast.error("Please switch to Polygon Amoy network");
      return;
    }

    setIsProcessing(true);

    try {
      toast.info("Processing payment...");

      const result = await paymentService.makePayment(amount);

      if (result.success) {
        setTransactionHash(result.transactionHash || null);
        setIsPaid(true);
        onPaymentSuccess();
        toast.success(`Payment successful! Processing ${service}...`);
      } else {
        onPaymentError(result.error || "Payment failed");
        toast.error(result.error || "Payment failed");
      }
    } catch (error) {
      console.error("Payment error:", error);
      onPaymentError(error instanceof Error ? error.message : "Payment failed");
      toast.error("Payment failed");
    } finally {
      setIsProcessing(false);
    }
  };

  if (isPaid) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="flex items-center justify-center p-6">
          <div className="flex items-center space-x-2 text-green-600">
            <CheckCircle className="w-5 h-5" />
            <span className="font-medium">Payment Successful!</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <CreditCard className="w-5 h-5" />
          <span>Payment Required</span>
        </CardTitle>
        <CardDescription>
          Complete payment to access {service} on Polygon Amoy
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-primary">{amount}</div>
          <div className="text-sm text-muted-foreground">
            USDC on Polygon Amoy
          </div>
          {isConnected && (
            <div className="text-xs text-muted-foreground mt-1">
              Balance: {usdcBalance} USDC
              <br />
              <span className="text-xs">
                Current Chain: {chainId} | Expected: {polygonAmoy.id}
              </span>
              {chainId !== polygonAmoy.id && (
                <span className="text-red-500 ml-2">
                  <br />
                  ⚠️ Switch to Polygon Amoy to see balance
                </span>
              )}
            </div>
          )}
        </div>

        {!isConnected ? (
          <div className="space-y-4">
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
              <div className="flex items-center space-x-2 text-yellow-800">
                <AlertTriangle className="w-4 h-4" />
                <span className="text-sm font-medium">
                  Wallet Not Connected
                </span>
              </div>
              <p className="text-sm text-yellow-700 mt-1">
                Connect your wallet to proceed with payment
              </p>
            </div>
            <ConnectWalletButton />
          </div>
        ) : chainId !== polygonAmoy.id ? (
          <div className="space-y-4">
            <div className="p-4 bg-red-50 border-2 border-red-300 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <span className="font-semibold text-red-800">
                  Wrong Network!
                </span>
              </div>
              <p className="text-sm text-red-700 mb-2">
                Current:{" "}
                <code className="bg-red-100 px-1 rounded font-mono">
                  {chainId}
                </code>
              </p>
              <p className="text-sm text-red-700">
                Required:{" "}
                <code className="bg-red-100 px-1 rounded font-mono">
                  {polygonAmoy.id}
                </code>{" "}
                (Polygon Amoy)
              </p>
            </div>
            <Button
              onClick={handleSwitchToAmoy}
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-3"
              size="lg"
            >
              🔄 Switch to Polygon Amoy Network
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3 bg-muted rounded-lg text-sm text-muted-foreground">
              <p>
                <strong>To:</strong> {MAIN_AGENT_ADDRESS}
              </p>
              <p>
                <strong>Network:</strong> Polygon Amoy
              </p>
            </div>

            <Button
              onClick={handlePayment}
              disabled={isProcessing || !paymentService}
              className="w-full"
              size="lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Processing Payment...
                </>
              ) : (
                <>
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay {amount} with X402
                </>
              )}
            </Button>

            {transactionHash && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">
                  Transaction Hash:
                </p>
                <a
                  href={`https://amoy.polygonscan.com/tx/${transactionHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline break-all flex items-center"
                >
                  {transactionHash}
                  <ExternalLink className="ml-1 h-3 w-3" />
                </a>
              </div>
            )}
          </div>
        )}

        <p className="text-xs text-center text-muted-foreground">
          Powered by X402 protocol on Polygon Amoy
        </p>
      </CardContent>
    </Card>
  );
}
