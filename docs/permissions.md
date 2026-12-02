# Permissions Matrix

Roles: owner, admin, general_manager, branch_manager, property_manager, leasing_manager, sales_manager, accountant, financial_manager, maintenance_manager, technician, crm_agent, broker, receptionist, legal, auditor, read_only.

Key grants (see `src/lib/permissions.ts` for full map):
- properties.create/update: owner, admin, gm, branch_manager, property_manager
- properties.delete: owner, admin only
- leases.create: + leasing_manager, legal; leases.approve: owner/admin/gm/leasing_manager/legal; terminate: owner/admin/gm
- payments.create: + accountant/financial/branch; approve/refund: financial/owner/admin
- expenses/invoices: financial roles + branch_manager
- maintenance.manage/assign: maintenance_manager/property/branch
- users.invite/manage, branches/settings: owner/admin/gm (+branch invite)
- reports.view: broad; export: financial/managers; audit.view: owner/admin/financial/auditor
- subscriptions.manage: owner/admin only. Branch scope enforced when membership.branchId set.
