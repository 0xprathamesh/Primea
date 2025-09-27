"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Loader2, CreditCard, CheckCircle, ExternalLink } from "lucide-react";
import { toast } from "sonner";

interface X402PaymentButtonProps {
  amount: string;
  onPaymentSuccess: () => void;
  onPaymentError: (error: string) => void;
  service: string;
  imageAgentUrl: string;
}

export default function X402PaymentButton({
  amount,
  onPaymentSuccess,
  onPaymentError,
  service,
  imageAgentUrl,
}: X402PaymentButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      // First, get the payment requirements from the image agent
      const response = await fetch(`${imageAgentUrl}/api/generate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          prompt: "test", // This will be replaced with actual prompt after payment
          style: "realistic",
          dimensions: "1024x1024",
          quality: "hd",
        }),
      });

      // Check if we get a payment requirement response
      if (response.status === 402) {
        const paymentData = await response.json();
        const paywallUrl = paymentData.paywallUrl || paymentData.url;

        if (paywallUrl) {
          setPaymentUrl(paywallUrl);
          toast.info("Please complete the payment in the popup window");

          // Open payment window
          const paymentWindow = window.open(
            paywallUrl,
            "x402-payment",
            "width=500,height=700,scrollbars=yes,resizable=yes"
          );

          // Listen for payment completion
          const checkPayment = setInterval(async () => {
            try {
              if (paymentWindow?.closed) {
                clearInterval(checkPayment);

                // Try to make the request again after payment
                const paidResponse = await fetch(
                  `${imageAgentUrl}/api/generate`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      prompt: "test",
                      style: "realistic",
                      dimensions: "1024x1024",
                      quality: "hd",
                    }),
                  }
                );

                if (paidResponse.ok) {
                  setIsPaid(true);
                  onPaymentSuccess();
                  toast.success(
                    `Payment of ${amount} successful! Processing ${service}...`
                  );
                } else {
                  throw new Error("Payment verification failed");
                }
              }
            } catch (error) {
              clearInterval(checkPayment);
              onPaymentError(
                error instanceof Error ? error.message : "Payment failed"
              );
              toast.error("Payment verification failed. Please try again.");
            }
          }, 1000);

          // Timeout after 5 minutes
          setTimeout(() => {
            clearInterval(checkPayment);
            if (!isPaid) {
              onPaymentError("Payment timeout");
              toast.error("Payment timed out. Please try again.");
            }
          }, 300000);
        } else {
          throw new Error("No payment URL received");
        }
      } else if (response.ok) {
        // Payment not required, proceed directly
        setIsPaid(true);
        onPaymentSuccess();
        toast.success(`${service} is free! Processing...`);
      } else {
        throw new Error(`Unexpected response: ${response.status}`);
      }
    } catch (error) {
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
        </div>

        {paymentUrl && (
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground mb-2">
              Payment window opened. Complete the transaction to proceed.
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(paymentUrl, "_blank")}
              className="w-full"
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Open Payment Window
            </Button>
          </div>
        )}

        <Button
          onClick={handlePayment}
          disabled={isProcessing}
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

        <p className="text-xs text-center text-muted-foreground">
          Powered by X402 protocol on Polygon Amoy
        </p>
      </CardContent>
    </Card>
  );
}
