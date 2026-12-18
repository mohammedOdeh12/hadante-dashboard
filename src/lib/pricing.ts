// Subscription price rules (in JOD / dinars).
// Final price = base price + (fee per late hour × late hours)

export const DEFAULT_BASE_PRICE = 140;
export const LATE_HOUR_FEE = 10;

export function finalPrice(basePrice: number, extraHours: number) {
  return basePrice + LATE_HOUR_FEE * extraHours;
}