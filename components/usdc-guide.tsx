"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, Copy } from "lucide-react";
import { toast } from "sonner";

export default function USDCGuide() {
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle>How to Get USDC on Polygon Amoy</CardTitle>
        <CardDescription>
          You need USDC tokens on Polygon Amoy testnet to pay for image
          generation services
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-3">
          <h3 className="font-semibold">Step 1: Get Testnet MATIC</h3>
          <p className="text-sm text-muted-foreground">
            First, you need MATIC tokens for gas fees on Polygon Amoy testnet.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open("https://faucet.polygon.technology/", "_blank")
              }
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Polygon Faucet
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open("https://testnet.bridge.axelar.network/", "_blank")
              }
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Axelar Bridge
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">Step 2: Get Test USDC</h3>
          <p className="text-sm text-muted-foreground">
            Use the Polygon Amoy faucet to get test USDC tokens.
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                window.open("https://faucet.polygon.technology/", "_blank")
              }
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Get Test USDC
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">Step 3: Add USDC to Your Wallet</h3>
          <p className="text-sm text-muted-foreground">
            Add the USDC token to your wallet using this contract address:
          </p>
          <div className="flex items-center gap-2 p-2 bg-muted rounded">
            <code className="text-sm font-mono">
              0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582
            </code>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                copyToClipboard("0x41E94Eb019C0762f9Bfcf9Fb1E58725BfB0e7582")
              }
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="font-semibold">Step 4: Network Configuration</h3>
          <p className="text-sm text-muted-foreground">
            Make sure your wallet is connected to Polygon Amoy testnet:
          </p>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>Network Name:</strong> Polygon Amoy
            </div>
            <div>
              <strong>RPC URL:</strong> https://rpc-amoy.polygon.technology
            </div>
            <div>
              <strong>Chain ID:</strong> 80002
            </div>
            <div>
              <strong>Currency Symbol:</strong> MATIC
            </div>
          </div>
        </div>

        <div className="p-3 bg-yellow-50 border border-yellow-200 rounded">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> This is a testnet environment. All tokens are
            for testing purposes only and have no real value.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
