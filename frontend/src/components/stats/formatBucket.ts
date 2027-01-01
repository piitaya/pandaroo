import { fromDay, type UsageBucket, type UsagePeriod } from "../../lib/usage";

export function formatBucket(
  { from, to }: UsageBucket,
  period: UsagePeriod,
  language: string,
): string {
  const start = fromDay(from);
  if (period === "months")
    return start.toLocaleDateString(language, {
      month: "long",
      year: "numeric",
    });
  if (period === "days")
    return start.toLocaleDateString(language, {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  return new Intl.DateTimeFormat(language, {
    day: "numeric",
    month: "short",
  }).formatRange(start, fromDay(to));
}
