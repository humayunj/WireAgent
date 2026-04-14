import basex from 'base-x';
import * as crypto from 'crypto';

const base62 = basex('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ');

export const generateId = (prefix: string): string => {
    const uuid = crypto.randomBytes(6);
    const id = base62.encode(uuid);
  
    return `${prefix.toLowerCase()}_${id}`;
  };