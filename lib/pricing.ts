import type { CartOptions } from '../types';

export const SIZE_UP_PRICE = 500;
export const SHOT_PRICE = 500;
export const MAX_SHOT = 3;
export const MAX_QUANTITY = 20;

export const calcOptionPrice = (options?: CartOptions): number => {
  if (!options) return 0;
  return (options.size === 'Large' ? SIZE_UP_PRICE : 0) + options.shot * SHOT_PRICE;
};
