/** Stubs optional peer `@solana-program/system` when Solana wallets are unused. See vite.config.ts. */
export function getTransferSolInstruction(): never {
  throw new Error(
    "Solana is not installed. Add @solana-program/system if you use Solana in Privy.",
  );
}
