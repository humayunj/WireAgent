import { Injectable } from '@nestjs/common';
import type { IncomingHttpHeaders } from 'http';
import Decimal from 'decimal.js';

export type PaymentVerifyResult =
  | { ok: true; txHash: string; finalityMs: number }
  | { ok: false; reason: string };

/** x402-style: read `X-PAYMENT` after the client retries with payment proof. */
@Injectable()
export class PaymentVerificationService {
  /** True if the client attached a payment proof header (retry after 402). */
  hasPaymentHeader(headers: IncomingHttpHeaders): boolean {
    return this.getHeader(headers, 'x-payment') != null;
  }

  verify(
    headers: IncomingHttpHeaders,
    expectedAmount: string,
  ): PaymentVerifyResult {
    const raw = this.getHeader(headers, 'x-payment');
    if (!raw) {
      return { ok: false, reason: 'X-Payment header is missing or empty' };
    }

    const decoded = this.decodePaymentJson(raw);
    if (!decoded.ok) {
      return { ok: false, reason: decoded.reason };
    }

    const json = decoded.value;
    if (json.amount == null || json.amount === '') {
      return {
        ok: false,
        reason: 'Payment payload must include a non-empty amount',
      };
    }
    try {
      if (!new Decimal(json.amount).equals(new Decimal(expectedAmount))) {
        return {
          ok: false,
          reason: `Payment amount does not match order total (expected "${new Decimal(expectedAmount).toString()}", got "${new Decimal(json.amount).toString()}")`,
        };
      }
    } catch {
      return {
        ok: false,
        reason: 'Payment amount is not a valid number',
      };
    }

    const txHash = this.normalizeTxHash(json.txHash);
    const finalityMs =
      typeof json.finalityMs === 'number' && Number.isFinite(json.finalityMs)
        ? json.finalityMs
        : 4900;
    return { ok: true, txHash, finalityMs };
  }

  private decodePaymentJson(raw: string):
    | {
        ok: true;
        value: {
          amount?: string;
          txHash?: string;
          finalityMs?: number;
        };
      }
    | { ok: false; reason: string } {
    const tryParse = (encoding: 'base64url' | 'base64'): unknown => {
      return JSON.parse(Buffer.from(raw, encoding).toString('utf8'));
    };

    try {
      const value = tryParse('base64url') as {
        amount?: string;
        txHash?: string;
        finalityMs?: number;
      };
      return { ok: true, value };
    } catch {
      try {
        const value = tryParse('base64') as {
          amount?: string;
          txHash?: string;
          finalityMs?: number;
        };
        return { ok: true, value };
      } catch {
        return {
          ok: false,
          reason:
            'X-Payment is not valid Base64/Base64URL or does not contain valid JSON',
        };
      }
    }
  }

  private normalizeTxHash(txHash?: string): string {
    if (txHash && txHash.length > 0) {
      return txHash.startsWith('0x') ? txHash : `0x${txHash}`;
    }
    return '0x0000000000000000000000000000000000000000000000000000000000000000';
  }

  private getHeader(
    headers: IncomingHttpHeaders,
    name: string,
  ): string | undefined {
    const v = headers[name];
    if (Array.isArray(v)) return v[0];
    return v;
  }
}
