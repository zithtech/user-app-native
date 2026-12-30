/** paise -> "₹1,234.50" (drops ".00"). */
export const rupeesFromPaise = (paise: number | string | null | undefined) => {
  const r = Number(paise || 0) / 100;
  return `₹${r.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(r) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};
