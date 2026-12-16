const MIN_RATE = -0.99
const MAX_RATE = 10
const BISECTION_STEPS = 100

function netPresentValue(cashflows: number[], rate: number): number {
  return cashflows.reduce((sum, cashflow, year) => sum + cashflow / Math.pow(1 + rate, year), 0)
}

/**
 * Vnitřní výnosové procento (% ročně) z ročních toků, index 0 = dnes.
 * Na rozdíl od CAGR zohledňuje i průběžné doplatky a jejich načasování.
 * Vrací null, když výnos není definovaný (např. se nevrátí žádné peníze).
 */
export function calcIrr(cashflows: number[]): number | null {
  if (netPresentValue(cashflows, MIN_RATE) <= 0 || netPresentValue(cashflows, MAX_RATE) >= 0) {
    return null
  }

  let low = MIN_RATE
  let high = MAX_RATE
  for (let step = 0; step < BISECTION_STEPS; step++) {
    const middle = (low + high) / 2
    if (netPresentValue(cashflows, middle) > 0) low = middle
    else high = middle
  }
  return ((low + high) / 2) * 100
}
