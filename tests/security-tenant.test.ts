import test from "node:test";
import assert from "node:assert/strict";
import { assertTenantOwnership, assertBranchRecordAccess, getEffectiveBranchId, type OrgContext } from "../src/lib/tenant";
import { assertUuid, isValidUuid, getPagination } from "../src/lib/api";
import { isSafeHttpUrl, nextDocNumber, rateLimit } from "../src/lib/security";

function makeCtx(role: string, branchId: string | null): OrgContext {
  return {
    organizationId: "11111111-1111-4111-8111-111111111111",
    organization: {} as OrgContext["organization"],
    membership: {} as OrgContext["membership"],
    role,
    branchId,
  };
}

test("cross-tenant ownership assertion throws 404 NOT_FOUND", () => {
  assert.doesNotThrow(() =>
    assertTenantOwnership("11111111-1111-4111-8111-111111111111", "11111111-1111-4111-8111-111111111111")
  );
  assert.throws(
    () => assertTenantOwnership("22222222-2222-4222-8222-222222222222", "11111111-1111-4111-8111-111111111111"),
    (err: { status?: number; code?: string }) => err.status === 404 && err.code === "NOT_FOUND"
  );
});

test("branch scoping blocks cross-branch access for branch-scoped roles and allows org-wide roles", () => {
  const branchA = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const branchB = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

  const branchMgr = makeCtx("branch_manager", branchA);
  assert.equal(getEffectiveBranchId(branchMgr), branchA);
  assert.doesNotThrow(() => assertBranchRecordAccess(branchMgr, branchA));
  assert.throws(
    () => assertBranchRecordAccess(branchMgr, branchB),
    (err: { status?: number; code?: string }) => err.status === 403 && err.code === "BRANCH_FORBIDDEN"
  );

  const ownerCtx = makeCtx("owner", branchA);
  assert.equal(getEffectiveBranchId(ownerCtx), null);
  assert.doesNotThrow(() => assertBranchRecordAccess(ownerCtx, branchB));
});

test("UUID validation and safe pagination prevent 500 errors on malformed params", () => {
  assert.equal(isValidUuid("11111111-1111-4111-8111-111111111111"), true);
  assert.equal(isValidUuid("not-a-uuid"), false);
  assert.throws(() => assertUuid("invalid-id"), (err: { status?: number }) => err.status === 400);

  const p = getPagination(new URL("http://localhost/api/v1/properties?page=abc&pageSize=9999"));
  assert.equal(p.page, 1);
  assert.equal(p.pageSize, 100);
  assert.equal(p.offset, 0);
});

test("security helpers validate URLs, generate unique doc numbers, and enforce rate limits", () => {
  assert.equal(isSafeHttpUrl("https://cdn.example.com/file.pdf"), true);
  assert.equal(isSafeHttpUrl("javascript:alert(1)"), false);

  const n1 = nextDocNumber("RCPT");
  const n2 = nextDocNumber("RCPT");
  assert.notEqual(n1, n2);
  assert.match(n1, /^RCPT-\d{4}-[0-9A-F]{8}$/);

  const key = `test-rl-${Date.now()}`;
  assert.equal(rateLimit(key, 2, 60_000), true);
  assert.equal(rateLimit(key, 2, 60_000), true);
  assert.equal(rateLimit(key, 2, 60_000), false);
});
