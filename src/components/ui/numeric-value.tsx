/** Keep complete amounts readable as totals grow, including on small screens. */
export function NumericValue({ value }: { value: string | number }) {
  const digits = String(value).replace(/\D/g, "").length;
  const integerDigits = String(value)
    .split(/[.,](?=\d{2}$)/)[0]
    .replace(/\D/g, "").length;
  const size =
    integerDigits >= 5 || digits >= 8
      ? Math.max(0.5, 0.82 - Math.max(0, digits - 7) * 0.04)
      : 1;
  return (
    <span
      className="ix-number"
      data-number-size={size < 1 ? "compact" : "normal"}
      style={{ fontSize: `${size}em` }}
    >
      {value}
    </span>
  );
}
