export interface Subscription {
  id: string
  name: string
  cost: number
  billing_cycle: string
  category: string
  start_date: string
}

export const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

// Normalize a subscription's cost to a monthly figure.
export function monthlyCost(sub: Subscription): number {
  const cycle = sub.billing_cycle?.toLowerCase()
  if (cycle === 'yearly' || cycle === 'annual' || cycle === 'annually') {
    return sub.cost / 12
  }
  return sub.cost
}
