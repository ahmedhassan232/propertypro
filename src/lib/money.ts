/**
 * Exact integer-piaster (cents) arithmetic for EGP financial calculations.
 * Avoids IEEE-754 floating-point drift on allocations, taxes, and installments.
 */

export function toCents(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0;
  const raw = typeof value === "number" ? value.toString() : value.trim();
  const match = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(raw);
  if (!match) {
    throw new Error(`Invalid monetary value: ${String(value)}`);
  }

  const sign = match[1] === "-" ? -1 : 1;
  const integer = match[2] || "0";
  const fraction = match[3] || "";
  const exponent = match[4] ? Number(match[4]) : 0;
  const digits = `${integer}${fraction}`;
  const decimalPosition = integer.length + exponent;

  let expanded: string;
  if (decimalPosition <= 0) {
    expanded = `0.${"0".repeat(-decimalPosition)}${digits}`;
  } else if (decimalPosition >= digits.length) {
    expanded = `${digits}${"0".repeat(decimalPosition - digits.length)}.`;
  } else {
    expanded = `${digits.slice(0, decimalPosition)}.${digits.slice(decimalPosition)}`;
  }

  const [whole = "0", decimal = ""] = expanded.split(".");
  const centsHundreds = decimal.padEnd(2, "0").slice(0, 2);
  const nextDigit = decimal.padEnd(3, "0")[2] || "0";
  let cents = Number(whole || "0") * 100 + Number(centsHundreds);
  if (nextDigit >= "5") cents += 1;
  cents *= sign;

  if (!Number.isSafeInteger(cents)) {
    throw new Error(`Invalid monetary value: ${String(value)}`);
  }
  return cents;
}

export function fromCents(cents: number): string {
  const safe = Math.round(cents);
  if (!Number.isSafeInteger(safe)) {
    throw new Error(`Invalid cents value: ${String(cents)}`);
  }
  const sign = safe < 0 ? "-" : "";
  const absolute = Math.abs(safe);
  const whole = Math.floor(absolute / 100);
  const fraction = String(absolute % 100).padStart(2, "0");
  return `${sign}${whole}.${fraction}`;
}

export function addMoney(a: number | string, b: number | string): string {
  return fromCents(toCents(a) + toCents(b));
}

export function subMoney(a: number | string, b: number | string): string {
  return fromCents(toCents(a) - toCents(b));
}

export function calcPctAmount(total: number | string, pct: number | string): string {
  const totalCents = toCents(total);
  const bps = toCents(pct || 0); // percentage * 100 -> basis points
  const numerator = BigInt(totalCents) * BigInt(bps);
  const denominator = BigInt("10000");
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const rounded = quotient + (remainder >= denominator / BigInt("2") ? BigInt("1") : BigInt("0"));
  const amountCents = Number(rounded);
  if (!Number.isSafeInteger(amountCents)) {
    throw new Error("Percentage amount exceeds the supported safe range");
  }
  return fromCents(amountCents);
}

/**
 * Splits a monetary amount evenly across `count` installments, placing any
 * rounding remainder piasters on the final installment so the sum matches exactly.
 */
export function splitInstallments(total: number | string, count: number): string[] {
  if (count <= 0) return [];
  const totalCents = toCents(total);
  const baseCents = Math.floor(totalCents / count);
  const remainder = totalCents - baseCents * count;
  return Array.from({ length: count }, (_, idx) =>
    fromCents(idx === count - 1 ? baseCents + remainder : baseCents)
  );
}
