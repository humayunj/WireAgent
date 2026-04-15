/**
 * Stubs optional peer `@solana/kit` when Solana wallets are unused.
 * Privy's bundle imports these symbols; Vite's optional-peer placeholders omit exports and break the build.
 * @see https://docs.privy.io/basics/troubleshooting/react-frameworks
 */

const solanaUnavailable = (): never => {
  throw new Error(
    "Solana is not installed. Add @solana/kit if you use Solana features in Privy.",
  );
};

export const pipe = <T>(value: T, ...fns: Array<(arg: unknown) => unknown>): unknown =>
  fns.reduce((acc, fn) => fn(acc) as unknown, value as unknown);

export function createTransactionMessage<T>(init: T): T {
  return init;
}

export function setTransactionMessageFeePayerSigner(_payer: unknown) {
  return (msg: unknown) => msg;
}

export function setTransactionMessageFeePayer(_payer: unknown) {
  return (msg: unknown) => msg;
}

export function setTransactionMessageLifetimeUsingBlockhash(_bh: unknown) {
  return (msg: unknown) => msg;
}

export function appendTransactionMessageInstructions(_ixs: unknown) {
  return (msg: unknown) => msg;
}

export function appendTransactionMessageInstruction(_ix: unknown) {
  return (msg: unknown) => msg;
}

export function compileTransaction<T>(msg: T): T {
  return msg;
}

export function getTransactionEncoder() {
  return {
    encode: (_tx: unknown) => new Uint8Array(),
  };
}

export function getTransactionDecoder() {
  return {
    decode: (bytes: Uint8Array) => ({
      messageBytes: bytes,
      signatures: {} as Record<string, Uint8Array>,
    }),
  };
}

export function getCompiledTransactionMessageDecoder() {
  return {
    decode: () => ({}),
  };
}

export function decompileTransactionMessage<T>(msg: T): T {
  return msg;
}

export function address(addr: string): string {
  return addr;
}

export function blockhash(b58: string) {
  return { blockhash: b58, lastValidBlockHeight: 0n };
}

export function getBase58Decoder() {
  return { decode: (data: Uint8Array) => data };
}

export function getBase58Encoder() {
  return { encode: (data: Uint8Array) => data };
}

export function getBase64Decoder() {
  return {
    decode: (b64: string) =>
      Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)),
  };
}

export async function fetchAddressesForLookupTables(): Promise<unknown[]> {
  return [];
}

const rpcStub = () => ({
  send: solanaUnavailable,
});

export function createSolanaRpc(_url: string) {
  return {
    getLatestBlockhash: rpcStub,
    getFeeForMessage: rpcStub,
    simulateTransaction: rpcStub,
    sendTransaction: rpcStub,
    getAccountInfo: rpcStub,
    getGenesisHash: rpcStub,
  };
}

export function createSolanaRpcSubscriptions(_url: string) {
  return {
    signatureNotifications: () => ({
      subscribe: async () => {
        solanaUnavailable();
      },
    }),
  };
}
