export function formatWeight(grams: number | null, language: string): string {
  if (grams == null) return "—";
  const rounded = Math.round(grams);
  if (rounded < 1000) return `${rounded} g`;
  const kilos = new Intl.NumberFormat(language, { maximumFractionDigits: 2 });
  return `${kilos.format(rounded / 1000)} kg`;
}

export function formatDate(date: string | Date, language: string): string {
  return new Date(date).toLocaleDateString(language, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
