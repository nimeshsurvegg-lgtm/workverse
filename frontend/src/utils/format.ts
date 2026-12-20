export function getInitials(fullName: string): string {
  const clean = fullName.replace(/^\[DEMO\]\s*/i, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase() || 'WV';
}

export function formatCurrency(amount: number, _currency = 'INR'): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatSalaryRange(
  min?: number | null,
  max?: number | null,
  currency = 'INR'
): string {
  if (!min) return 'Negotiable';
  // Normalize USD-scale demo numbers if encountered, otherwise format in INR Lakhs
  const normalize = (val: number) => (currency === 'USD' && val < 500000 ? val * 15 : val);
  const minInr = normalize(min);
  const maxInr = max ? normalize(max) : null;
  const minL = (minInr / 100000).toFixed(1).replace(/\.0$/, '');
  const maxL = maxInr ? (maxInr / 100000).toFixed(1).replace(/\.0$/, '') : null;
  return maxL ? `₹${minL}L – ₹${maxL}L / yr` : `₹${minL}L+ / yr`;
}
