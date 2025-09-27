"use client";

import { useState, useEffect } from "react";
import { useAccount, useClient } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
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
  Info,
} from "lucide-react";
import { toast } from "sonner";
import { X402PaymentService } from "@/lib/x402-payment-service";
import USDCGuide from "./usdc-guide";

interface RealX402PaymentProps {
  amount: string;
  onPaymentSuccess: () => void;
  onPaymentError: (error: string) => void;
  service: string;
  paymentDetails: any;
}

// USDC contract address on Polygon Amoy
const USDC_ADDRESS = "0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582";
// Image generation agent address
const AGENT_ADDRESS = "0xcb26Aa42d9D271d8D8170Bd82b1a6d628D56a835";

export default function RealX402Payment({
  amount,
  onPaymentSuccess,
  onPaymentError,
  service,
  paymentDetails,
}: RealX402PaymentProps) {
  const { address, isConnected } = useAccount();
  const client = useClient();
  const [paymentService, setPaymentService] =
    useState<X402PaymentService | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [usdcBalance, setUsdcBalance] = useState<string>("0");
  const [transactionHash, setTransactionHash] = useState<string | null>(null);
  const [showUSDCGuide, setShowUSDCGuide] = useState(false);

  // Initialize payment service when wallet is connected
  useEffect(() => {
    if (isConnected && client && address) {
      setPaymentService(new X402PaymentService(client as any, { address }));
    }
  }, [isConnected, client, address]);

  // Check USDC balance when payment service is available
  useEffect(() => {
    if (paymentService) {
      checkBalance();
    }
  }, [paymentService]);

  const checkBalance = async () => {
    if (!paymentService) return;

    try {
      const balance = await paymentService.checkUSDCBalance();
      setUsdcBalance((Number(balance) / 1e6).toFixed(6));
    } catch (error) {
      console.error("Error checking balance:", error);
    }
  };

  const handlePayment = async () => {
    if (!isConnected || !paymentService) {
      toast.error("Please connect your wallet first");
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
        toast.success(
          `Payment of ${amount} successful! Processing ${service}...`
        );
      } else {
        onPaymentError(result.error || "Payment failed");
        toast.error(result.error || "Payment failed. Please try again.");
      }
    } catch (error) {
      console.error("Payment error:", error);
      onPaymentError(error instanceof Error ? error.message : "Payment failed");
      toast.error("Payment failed. Please try again.");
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

  if (showUSDCGuide) {
    return (
      <div className="space-y-4">
        <Button
          variant="outline"
          onClick={() => setShowUSDCGuide(false)}
          className="w-full"
        >
          ← Back to Payment
        </Button>
        <USDCGuide />
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <CreditCard className="w-5 h-5" />
          <span>X402 Payment Required</span>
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
            </div>
          )}
        </div>

        {!isConnected ? (
          <div className="space-y-4">
            <p className="text-sm text-center text-muted-foreground">
              Connect your wallet to proceed with payment
            </p>
            <ConnectButton />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">
                <strong>Paying to:</strong> {AGENT_ADDRESS}
              </p>
              <p className="text-sm text-muted-foreground mb-2">
                <strong>Amount:</strong> {amount} USDC
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>Network:</strong> Polygon Amoy
              </p>
            </div>

            <div className="space-y-2">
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

              <Button
                variant="outline"
                onClick={() => setShowUSDCGuide(true)}
                className="w-full"
                size="sm"
              >
                <Info className="w-4 h-4 mr-2" />
                Need USDC? Get Test Tokens
              </Button>
            </div>

            {transactionHash && (
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-2">
                  Transaction Hash:
                </p>
                <a
                  href={`https://amoy.polygonscan.com/tx/${transactionHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-blue-600 hover:underline break-all"
                >
                  {transactionHash}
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
