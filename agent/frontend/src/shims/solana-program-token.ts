/** Stubs optional peer `@solana-program/token` when Solana wallets are unused. See vite.config.ts. */
export async function findAssociatedTokenPda(): Promise<never> {
  throw new Error(
    "Solana is not installed. Add @solana-program/token if you use Solana in Privy.",
  );
}

export function getCreateAssociatedTokenIdempotentInstruction(): never {
  throw new Error(
    "Solana is not installed. Add @solana-program/token if you use Solana in Privy.",
  );
}

export function getTransferInstruction(): never {
  throw new Error(
    "Solana is not installed. Add @solana-program/token if you use Solana in Privy.",
  );
}
