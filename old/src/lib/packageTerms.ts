
export const SUPPORT_MONTHS = 3; // CONFIRM: must match the FAQ ("3 months of support")
export const MANAGED_NOTICE_DAYS = 30; // CONFIRM: must match your managed service agreement

export const managedFees: Record<string, [number, number, number] | null> = {
  website: [49, 99, 199],
  webapp: [99, 199, 449],
  iot: [79, 179, 399],
  ai: [79, 179, 399],
  mobile: [99, 199, 399],
  ecommerce: [69, 149, 299],
  automation: [39, 89, 199],
  data: [59, 129, 299],
  branding: null,
  marketing: null, // CONFIRM: if marketing is a monthly retainer, it needs a different pricing model
  cloud: [79, 199, 449],
  security: [59, 149, 349],
};

export function getManagedFee(categoryId: string, tierIndex: number): number | null {
  return managedFees[categoryId]?.[tierIndex] ?? null;
}