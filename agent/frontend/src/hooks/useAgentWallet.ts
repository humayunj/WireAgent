import { usePrivy } from "@privy-io/react-auth";
import { useCallback, useEffect, useState } from "react";

interface AgentWallet {
  address: string;
  balance: string;
}

export function useAgentWallet() {
  const { getAccessToken, authenticated } = usePrivy();
  const [wallet, setWallet] = useState<AgentWallet | null>(null);
  const [faucetLoading, setFaucetLoading] = useState(false);

  const fetchWallet = useCallback(async () => {
    const token = await getAccessToken();
    const res = await fetch(`${import.meta.env.VITE_API_URL}/agent/wallet`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) setWallet(await res.json());
  }, [getAccessToken]);

  const faucet = useCallback(async () => {
    setFaucetLoading(true);
    try {
      const token = await getAccessToken();
      const res = await fetch(`${import.meta.env.VITE_API_URL}/agent/faucet`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setWallet((prev) => (prev ? { ...prev, balance: data.balance } : prev));
      }
    } finally {
      setFaucetLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (!authenticated) return;
    fetchWallet();
    const id = setInterval(fetchWallet, 10_000);
    return () => clearInterval(id);
  }, [authenticated, fetchWallet]);

  return { wallet, faucet, faucetLoading };
}
