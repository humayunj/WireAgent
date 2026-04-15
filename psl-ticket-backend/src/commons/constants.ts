export const WIREFLUID_TESTNET_NETWORK = 'eip155:92533' as `eip155:${number}`;

if (!process.env.PKR_TOKEN_ADDRESS?.startsWith('0x')) {
  throw new Error(
    'PKR_TOKEN_ADDRESS env var is required and must start with 0x',
  );
}
export const PKR_ASSET = {
  address: process.env.PKR_TOKEN_ADDRESS as `0x${string}`,
  decimals: 6,
  symbol: 'PKR',
  domain: {
    name: 'Pakistani Rupee',
    version: '1',
  },
} as const;
export const PKR_TOKEN_ADDRESS = process.env.PKR_TOKEN_ADDRESS as `0x${string}`;
