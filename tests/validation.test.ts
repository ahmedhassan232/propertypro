import test from "node:test";
import assert from "node:assert/strict";
import {
  phoneEG,
  propertySchema,
  leaseSchema,
  paymentSchema,
  salesDealSchema,
  documentSchema,
} from "../src/lib/validation";

test("Egyptian phone validation accepts valid mobile numbers and rejects invalid ones", () => {
  assert.equal(phoneEG.safeParse("01001234567").success, true);
  assert.equal(phoneEG.safeParse("+201001234567").success, true);
  assert.equal(phoneEG.safeParse("12345").success, false);
  assert.equal(phoneEG.safeParse("0223456789").success, false);
});

test("propertySchema validates required fields and rejects invalid purpose", () => {
  const ok = propertySchema.safeParse({
    code: "BLD-100",
    nameAr: "برج النيل",
    governorate: "القاهرة",
    city: "مدينة نصر",
    purpose: "rent",
  });
  assert.equal(ok.success, true);

  const bad = propertySchema.safeParse({
    code: "",
    nameAr: "ب",
    governorate: "القاهرة",
    city: "مدينة نصر",
    purpose: "invalid",
  });
  assert.equal(bad.success, false);
});

test("leaseSchema enforces YYYY-MM-DD dates and positive monthlyRent", () => {
  const valid = leaseSchema.safeParse({
    propertyId: "11111111-1111-4111-8111-111111111111",
    unitId: "22222222-2222-4222-8222-222222222222",
    tenantId: "33333333-3333-4333-8333-333333333333",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    monthlyRent: 8500,
  });
  assert.equal(valid.success, true);

  const badDate = leaseSchema.safeParse({
    propertyId: "11111111-1111-4111-8111-111111111111",
    unitId: "22222222-2222-4222-8222-222222222222",
    tenantId: "33333333-3333-4333-8333-333333333333",
    startDate: "01/01/2026",
    endDate: "2026-12-31",
    monthlyRent: 8500,
  });
  assert.equal(badDate.success, false);
});

test("paymentSchema rejects zero or negative amounts", () => {
  assert.equal(paymentSchema.safeParse({ amount: 0 }).success, false);
  assert.equal(paymentSchema.safeParse({ amount: -100 }).success, false);
  assert.equal(paymentSchema.safeParse({ amount: 1500, method: "bank_transfer" }).success, true);
});

test("salesDealSchema rejects deposit greater than totalPrice", () => {
  const invalid = salesDealSchema.safeParse({
    buyerName: "أحمد علي",
    buyerPhone: "01001234567",
    type: "installment",
    totalPrice: 1000000,
    deposit: 1200000,
  });
  assert.equal(invalid.success, false);
});

test("documentSchema rejects non-http/https URLs (XSS guard)", () => {
  const xss = documentSchema.safeParse({
    entityType: "property",
    entityId: "11111111-1111-4111-8111-111111111111",
    category: "contract",
    fileName: "doc.pdf",
    fileUrl: "javascript:alert(1)",
    fileSize: 1024,
    mimeType: "application/pdf",
  });
  assert.equal(xss.success, false);

  const valid = documentSchema.safeParse({
    entityType: "property",
    entityId: "11111111-1111-4111-8111-111111111111",
    category: "contract",
    fileName: "doc.pdf",
    fileUrl: "https://storage.example.com/doc.pdf",
    fileSize: 1024,
    mimeType: "application/pdf",
  });
  assert.equal(valid.success, true);
});
