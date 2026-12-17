/** The East African Community's eight members plus Ethiopia, the region's most populous country. */
export const COUNTRIES = [
  { code: 'KE', name: 'Kenya' },
  { code: 'UG', name: 'Uganda' },
  { code: 'TZ', name: 'Tanzania' },
  { code: 'RW', name: 'Rwanda' },
  { code: 'ET', name: 'Ethiopia' },
  { code: 'BI', name: 'Burundi' },
  { code: 'SS', name: 'South Sudan' },
  { code: 'CD', name: 'DR Congo' },
  { code: 'SO', name: 'Somalia' },
] as const

export type CountryCode = (typeof COUNTRIES)[number]['code']

export const COUNTRY_CODES: readonly CountryCode[] = COUNTRIES.map((c) => c.code)

export function countryName(code: string): string {
  return COUNTRIES.find((c) => c.code === code)?.name ?? code
}

export function isCountryCode(code: string): code is CountryCode {
  return (COUNTRY_CODES as readonly string[]).includes(code)
}
