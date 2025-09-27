"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import {
  createPublicClient,
  createWalletClient,
  custom,
  http,
  Address,
} from "viem";
import { polygonAmoy } from "viem/chains";

declare global {
  interface Window {
    ethereum?: any;
  }
}

interface WalletContextType {
  isConnected: boolean;
  address: Address | null;
  chainId: number | null;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  switchToPolygonAmoy: () => Promise<void>;
  publicClient: any;
  walletClient: any;
}

const WalletContext = createContext<WalletContextType | null>(null);

export function useWallet() {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error("useWallet must be used within a WalletProvider");
  }
  return context;
}

export function WalletProvider({ children }: { children: ReactNode }) {
  const [isConnected, setIsConnected] = useState(false);
  const [address, setAddress] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [publicClient, setPublicClient] = useState<any>(null);
  const [walletClient, setWalletClient] = useState<any>(null);

  // Initialize clients
  useEffect(() => {
    const pubClient = createPublicClient({
      chain: polygonAmoy,
      transport: http(),
    });
    setPublicClient(pubClient);
  }, []);

  // Check if wallet is already connected
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0) {
          setAddress(accounts[0] as Address);
          setIsConnected(true);

          const chainId = await window.ethereum.request({
            method: "eth_chainId",
          });
          setChainId(parseInt(chainId, 16));

          // Create wallet client
          const walletClient = createWalletClient({
            chain: polygonAmoy,
            transport: custom(window.ethereum),
          });
          setWalletClient(walletClient);
        }
      } catch (error) {
        console.error("Error checking connection:", error);
      }
    }
  };

  const connectWallet = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_requestAccounts",
        });

        if (accounts.length > 0) {
          setAddress(accounts[0] as Address);
          setIsConnected(true);

          const chainId = await window.ethereum.request({
            method: "eth_chainId",
          });
          setChainId(parseInt(chainId, 16));

          // Create wallet client
          const walletClient = createWalletClient({
            chain: polygonAmoy,
            transport: custom(window.ethereum),
          });
          setWalletClient(walletClient);
        }
      } catch (error) {
        console.error("Error connecting wallet:", error);
        throw error;
      }
    } else {
      throw new Error("MetaMask not found");
    }
  };

  const disconnectWallet = () => {
    setIsConnected(false);
    setAddress(null);
    setChainId(null);
    setWalletClient(null);
  };

  const switchToPolygonAmoy = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        await window.ethereum.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: `0x${polygonAmoy.id.toString(16)}` }],
        });
        setChainId(polygonAmoy.id);
      } catch (error: any) {
        // Chain not added, try to add it
        if (error.code === 4902) {
          try {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: `0x${polygonAmoy.id.toString(16)}`,
                  chainName: polygonAmoy.name,
                  nativeCurrency: polygonAmoy.nativeCurrency,
                  rpcUrls: ["https://rpc-amoy.polygon.technology/"],
                  blockExplorerUrls: ["https://amoy.polygonscan.com/"],
                },
              ],
            });
            setChainId(polygonAmoy.id);
          } catch (addError) {
            console.error("Error adding network:", addError);
            throw addError;
          }
        } else {
          console.error("Error switching network:", error);
          throw error;
        }
      }
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (typeof window !== "undefined" && window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else {
          setAddress(accounts[0] as Address);
        }
      };

      const handleChainChanged = (chainId: string) => {
        setChainId(parseInt(chainId, 16));
      };

      window.ethereum.on("accountsChanged", handleAccountsChanged);
      window.ethereum.on("chainChanged", handleChainChanged);

      return () => {
        window.ethereum.removeListener(
          "accountsChanged",
          handleAccountsChanged
        );
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      };
    }
  }, []);

  const value: WalletContextType = {
    isConnected,
    address,
    chainId,
    connectWallet,
    disconnectWallet,
    switchToPolygonAmoy,
    publicClient,
    walletClient,
  };

  return (
    <WalletContext.Provider value={value}>{children}</WalletContext.Provider>
  );
}
