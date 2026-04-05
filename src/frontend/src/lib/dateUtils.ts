/** Convert a JS Date or date string to ICP nanosecond bigint */
export function toIcpTime(dateStr: string): bigint {
  const ms = new Date(dateStr).getTime();
  return BigInt(ms) * 1_000_000n;
}

/** Convert ICP nanosecond bigint to DD/MM/YYYY string */
export function fromIcpTime(ns: bigint): string {
  const ms = Number(ns / 1_000_000n);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "\u2014";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Convert ICP ns to YYYY-MM-DD for input[type=date] */
export function icpTimeToInputDate(ns: bigint): string {
  const ms = Number(ns / 1_000_000n);
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}
