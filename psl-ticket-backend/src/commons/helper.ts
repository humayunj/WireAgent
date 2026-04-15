import { BadRequestException } from '@nestjs/common';
import basex from 'base-x';
import * as crypto from 'crypto';
import { TIER_PRICES } from './prices';

export function generateId(prefix: string): string {
  const base62 = basex(
    '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',
  );

  const uuid = crypto.randomBytes(6);
  const id = base62.encode(uuid);

  return `${prefix.toLowerCase()}_${id}`;
}

export function computeTicketPrice(
  items: { qty: number; tier: string }[],
): bigint {
  if (!items.length) return BigInt(0);

  const total = items.reduce((sum, item) => {
    // item must qty must be positive
    if (item.qty <= 0)
      throw new BadRequestException('Quantity must be positive');
    // item must have a valid tier
    if (!TIER_PRICES[item.tier]) throw new BadRequestException('Invalid tier');

    return sum + BigInt(item.qty) * BigInt(TIER_PRICES[item.tier]);
  }, BigInt(0));
  console.log('>>>> total', total);
  return total;
}
