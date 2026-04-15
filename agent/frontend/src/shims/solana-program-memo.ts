/** Stubs optional peer `@solana-program/memo` when Solana wallets are unused. See vite.config.ts. */
export function getAddMemoInstruction(): never {
  throw new Error(
    "Solana is not installed. Add @solana-program/memo if you use Solana in Privy.",
  );
}
