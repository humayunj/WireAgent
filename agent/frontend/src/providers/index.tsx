import { PrivyProvider } from "@privy-io/react-auth";
import { wirefluidTestnet } from "../utils/chain";
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PrivyProvider
      appId={import.meta.env.VITE_PRIVY_APP_ID}
      clientId={import.meta.env.VITE_PRIVY_CLIENT_ID}
      config={{
        appearance: {
          accentColor: "#6366f1",
          theme: "dark",
          logo: undefined,
        },
        loginMethods: ["github", "google", "email", "wallet"],
        embeddedWallets: {
          ethereum: {
            createOnLogin: "users-without-wallets",
          },
        },
        defaultChain: wirefluidTestnet,
        supportedChains: [wirefluidTestnet],
      }}
    >
      {children}
    </PrivyProvider>
  );
}
