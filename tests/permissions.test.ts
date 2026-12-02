import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission } from "../src/lib/permissions";

test("RBAC permissions matrix enforces role boundaries", () => {
  assert.equal(hasPermission("owner", "subscriptions.manage"), true);
  assert.equal(hasPermission("admin", "properties.delete"), true);

  assert.equal(hasPermission("general_manager", "properties.create"), true);
  assert.equal(hasPermission("general_manager", "subscriptions.manage"), false);

  assert.equal(hasPermission("branch_manager", "leases.create"), true);
  assert.equal(hasPermission("branch_manager", "subscriptions.manage"), false);

  assert.equal(hasPermission("accountant", "payments.create"), true);
  assert.equal(hasPermission("accountant", "payments.refund"), false);

  assert.equal(hasPermission("technician", "maintenance.view"), true);
  assert.equal(hasPermission("technician", "payments.view"), false);

  assert.equal(hasPermission("read_only", "properties.view"), true);
  assert.equal(hasPermission("read_only", "leases.approve"), false);
  assert.equal(hasPermission("read_only", "reports.export"), false);

  assert.equal(hasPermission(null, "properties.view"), false);
  assert.equal(hasPermission(undefined, "properties.view"), false);
});
