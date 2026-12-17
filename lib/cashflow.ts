import type { InputParams, MonthlyCashflow, YearlyProjection } from '@/types'

/**
 * Roční provozní náklady (bez hypotéky)
 */
export function calcAnnualOperatingCosts(params: InputParams): number {
  const { costs } = params
  const managementCost = costs.managementFee * 12

  return (
    costs.repairFund * 12 +
    costs.insurance +
    costs.propertyTax +
    managementCost +
    costs.repairs +
    costs.tenantChangeCost +
    costs.legalCosts
  )
}

/**
 * Výpočet daně dle zvoleného režimu
 */
export function calcTax(
  params: InputParams,
  effectiveAnnualRent: number,
  annualOperatingCosts: number,
  annualInterest: number,
  mortgagePayment: number,
): number {
  const { tax } = params

  let taxableIncome: number

  if (tax.regime === 'pausal') {
    // Paušál 30 % (max 600 000 Kč výdajů)
    const flatExpenses = Math.min(effectiveAnnualRent * 0.3, 600_000)
    taxableIncome = Math.max(0, effectiveAnnualRent - flatExpenses)
  } else {
    // Skutečné náklady — odpisy jsou zahrnuty v annualOperatingCosts při volání z projections.ts
    const deductible = annualOperatingCosts + annualInterest
    taxableIncome = Math.max(0, effectiveAnnualRent - deductible)
  }

  return taxableIncome * (tax.incomeTaxRate / 100)
}

/**
 * Měsíční pohled na rok 1. Čte přímo projekci, aby se karta nemohla rozejít
 * s grafem a tabulkou.
 */
export function calcMonthlyCashflow(firstYear: YearlyProjection): MonthlyCashflow {
  return {
    grossRent: firstYear.rent / 12,
    effectiveRent: firstYear.effectiveRent / 12,
    operatingCosts: firstYear.operatingCosts / 12,
    mortgagePayment: firstYear.mortgagePayment / 12,
    noi: firstYear.noi / 12,
    cashflow: firstYear.cashflow / 12,
    tax: firstYear.tax / 12,
    netCashflow: firstYear.netCashflow / 12,
  }
}
