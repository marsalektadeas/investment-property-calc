import type { InputParams, ExitResult, YearlyProjection } from '@/types'
import { CAPITAL_GAINS_EXEMPTION_YEARS } from '@/constants/tax'
import { realInterestRate } from '@/utils/inflation'
import { calcIrr } from './irr'

export function calcExit(
  params: InputParams,
  projections: YearlyProjection[],
  initialInvestment: number,
): ExitResult {
  const { exit } = params
  const holdingYears = exit.holdingYears

  // Vezmu projekci pro rok prodeje (nebo poslední dostupný)
  const exitProjection = projections[holdingYears - 1] ?? projections[projections.length - 1]

  const projectedValue = exitProjection.propertyValue
  const remainingLoan = exitProjection.loanBalance

  const sellingCostsAmount = projectedValue * (exit.sellingCosts / 100)
  const grossSaleProfit = projectedValue - remainingLoan - sellingCostsAmount

  const capitalGainsTaxAmount = calcCapitalGainsTax({
    params,
    projections,
    salePrice: projectedValue,
    sellingCosts: sellingCostsAmount,
  })

  const netSaleProfit = grossSaleProfit - capitalGainsTaxAmount

  // Celkový kumulativní cashflow za dobu držení (po daních, nominální)
  const totalCashflow = exitProjection.cumulativeNetCashflow

  // Rezerva je součástí počáteční investice, ale neutratí se — při prodeji se vrací.
  const returnedReserve = params.property.initialReserve

  // Celkový výnos = čistý zisk z prodeje + vrácená rezerva + cashflow - počáteční investice
  const totalReturn = netSaleProfit + returnedReserve + totalCashflow - initialInvestment

  // ROI celkové
  const totalROI = (totalReturn / initialInvestment) * 100

  // Roční výnos jako IRR — počítá i s průběžnými doplatky, takže je srovnatelný s výnosem ETF
  const annualizedROI = calcIrr([
    -initialInvestment,
    ...projections.map((projection) =>
      projection === exitProjection
        ? projection.netCashflow + netSaleProfit + returnedReserve
        : projection.netCashflow,
    ),
  ])

  // Reálné (po inflaci) varianty
  const realFactor = Math.pow(1 + params.macro.inflation / 100, holdingYears)
  const realTerminalValue = (netSaleProfit + returnedReserve) / realFactor
  const realTotalCashflow = exitProjection.cumulativeRealNetCashflow // per-year diskontovaný součet
  const realTotalReturn = realTerminalValue + realTotalCashflow - initialInvestment
  const realTotalROI = (realTotalReturn / initialInvestment) * 100
  const realAnnualizedROI =
    annualizedROI === null ? null : realInterestRate(annualizedROI, params.macro.inflation)

  return {
    projectedValue,
    remainingLoan,
    grossSaleProfit,
    sellingCosts: sellingCostsAmount,
    capitalGainsTax: capitalGainsTaxAmount,
    netSaleProfit,
    returnedReserve,
    totalCashflow,
    totalReturn,
    totalROI,
    annualizedROI,
    realTotalCashflow,
    realTotalReturn,
    realTotalROI,
    realAnnualizedROI,
  }
}

interface CapitalGainsTaxInput {
  params: InputParams
  projections: YearlyProjection[]
  salePrice: number
  sellingCosts: number
}

function calcCapitalGainsTax({
  params,
  projections,
  salePrice,
  sellingCosts,
}: CapitalGainsTaxInput): number {
  const { property, exit } = params
  if (exit.holdingYears >= CAPITAL_GAINS_EXEMPTION_YEARS) return 0

  // Už uplatněné odpisy snižují daňovou cenu nemovitosti (zůstatková cena).
  const claimedDepreciation = projections.reduce((sum, p) => sum + p.depreciation, 0)
  const acquisitionCosts = property.purchasePrice * (property.acquisitionCosts / 100)
  const deductibleCosts =
    property.purchasePrice -
    claimedDepreciation +
    acquisitionCosts +
    property.renovationCosts +
    sellingCosts

  return Math.max(0, salePrice - deductibleCosts) * (exit.capitalGainsTax / 100)
}
