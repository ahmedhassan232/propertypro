import test from "node:test";
import assert from "node:assert/strict";
import { toCents, fromCents, addMoney, subMoney, calcPctAmount, splitInstallments } from "../src/lib/money";

test("exact integer-piaster arithmetic avoids floating-point drift", () => {
  assert.equal(addMoney("0.10", "0.20"), "0.30");
  assert.equal(subMoney("1000.00", "333.33"), "666.67");
  assert.equal(calcPctAmount("2400000", "2.5"), "60000.00");
  assert.equal(fromCents(toCents("8500.5")), "8500.50");
});

test("splitInstallments preserves exact total with remainder on last installment", () => {
  const parts = splitInstallments("1000.00", 12);
  assert.equal(parts.length, 12);
  assert.equal(parts[0], "83.33");
  assert.equal(parts[11], "83.37");
  const sumCents = parts.reduce((acc, p) => acc + toCents(p), 0);
  assert.equal(sumCents, toCents("1000.00"));
});
