import type { InputParams } from '@/types'

// Rovnoměrné odpisy, odpisová skupina 5 (30 let): 1,4 % + 29 × 3,4 % = 100 %.
const FIRST_YEAR_RATE = 0.014
const FOLLOWING_YEARS_RATE = 0.034
const DEPRECIATION_YEARS = 30

// Pozemek se neodepisuje — zjednodušeně počítáme, že stavba tvoří 75 % ceny.
const BUILDING_SHARE = 0.75

/** Daňový odpis v daném roce držení; 0, pokud se odpisy neuplatňují. */
export function calcDepreciation({ tax, property }: InputParams, year: number): number {
  if (!tax.depreciation || tax.regime !== 'skutecne' || year > DEPRECIATION_YEARS) return 0

  const rate = year === 1 ? FIRST_YEAR_RATE : FOLLOWING_YEARS_RATE
  return property.purchasePrice * BUILDING_SHARE * rate
}
