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
import { Loader2, CreditCard, CheckCircle } from "lucide-react";
import { toast } from "sonner";

interface PaymentButtonProps {
  amount: string;
  onPaymentSuccess: () => void;
  onPaymentError: (error: string) => void;
  service: string;
}

export default function PaymentButton({
  amount,
  onPaymentSuccess,
  onPaymentError,
  service,
}: PaymentButtonProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  const handlePayment = async () => {
    setIsProcessing(true);

    try {
      // Simulate payment processing
      // In a real implementation, this would integrate with a payment provider
      await new Promise((resolve) => setTimeout(resolve, 2000));

      setIsPaid(true);
      onPaymentSuccess();
      toast.success(
        `Payment of ${amount} successful! Processing ${service}...`
      );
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
          <span>Payment Required</span>
        </CardTitle>
        <CardDescription>Complete payment to access {service}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-primary">{amount}</div>
          <div className="text-sm text-muted-foreground">
            USDC on Base Sepolia
          </div>
        </div>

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
              Pay {amount}
            </>
          )}
        </Button>

        <p className="text-xs text-center text-muted-foreground">
          This is a demo payment. In production, this would connect to a real
          payment provider.
        </p>
      </CardContent>
    </Card>
  );
}
