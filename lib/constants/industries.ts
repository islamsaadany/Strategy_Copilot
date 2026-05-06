// Comprehensive industry list based on GICS (Global Industry Classification Standard)
// Used across project creation and settings

export const INDUSTRIES = [
  // Technology & Communications
  'Technology & Software',
  'Telecommunications',
  'Media & Entertainment',

  // Financial
  'Banking & Finance',
  'Insurance',
  'Investment & Asset Management',

  // Healthcare & Life Sciences
  'Healthcare & Hospitals',
  'Pharmaceuticals & Biotech',
  'Medical Devices & Equipment',

  // Consumer
  'Retail & E-commerce',
  'Consumer Goods & FMCG',
  'Food & Beverage',
  'Hospitality & Tourism',
  'Restaurants & Food Service',

  // Industrial
  'Manufacturing',
  'Automotive',
  'Aerospace & Defense',
  'Chemicals',
  'Industrial Equipment & Machinery',

  // Energy & Utilities
  'Oil & Gas',
  'Renewable Energy',
  'Utilities (Electric, Water, Gas)',

  // Real Estate & Construction
  'Real Estate & Property',
  'Construction & Engineering',
  'Architecture & Design',

  // Services
  'Professional Services & Consulting',
  'Legal Services',
  'Accounting & Audit',
  'Marketing & Advertising',
  'HR & Recruitment',

  // Transportation & Logistics
  'Transportation & Logistics',
  'Shipping & Maritime',
  'Aviation & Airlines',

  // Other Sectors
  'Education & Training',
  'Agriculture & Farming',
  'Mining & Metals',
  'Government & Public Sector',
  'Non-Profit & NGO',
  'Sports & Recreation',
  'Fashion & Apparel',
  'Printing & Publishing',

  'Other',
] as const

export type Industry = typeof INDUSTRIES[number]
