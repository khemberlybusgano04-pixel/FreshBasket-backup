// Small helpers: merge class names (used like cn(...) in JSX className).
import { clsx } from 'clsx';

export function cx(...inputs) {
  return clsx(inputs);
}

export const cn = cx;
