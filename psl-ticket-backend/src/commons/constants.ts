import { ENV } from '../config/ENV';

export const WIREFLUID_TESTNET_NETWORK = 'eip155:92533' as `eip155:${number}`;

export const PKR_ASSET = {
  address: ENV.PKR_TOKEN_ADDRESS as `0x${string}`,
  decimals: 6,
  symbol: 'PKR',
  domain: {
    name: 'Pakistani Rupee',
    version: '1',
  },
} as const;
export const PKR_TOKEN_ADDRESS = ENV.PKR_TOKEN_ADDRESS as `0x${string}`;
