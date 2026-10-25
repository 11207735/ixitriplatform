export const PAYOUT_TIME_ZONE = "Africa/Casablanca";
export function monthlyPayoutDate(day = businessDate()) {
  const date = new Date(`${day.slice(0, 7)}-01T12:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}
export function businessDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone: PAYOUT_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) =>
    parts.find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function isFriday(date: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(`${date}T12:00:00Z`).toISOString().slice(0, 10) === date &&
    new Date(`${date}T12:00:00Z`).getUTCDay() === 5
  );
}
export function fridayPayoutDate(saleDate = businessDate()) {
  const date = new Date(`${saleDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + ((5 - date.getUTCDay() + 7) % 7));
  return date.toISOString().slice(0, 10);
}
