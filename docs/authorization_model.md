# Authorization Model

Authorization uses standard Odoo Security Groups.

## Groups
- group_nexora_super_admin: Full access to Nexora Odoo backend.
- group_nexora_admin: Manage developers and view logs.
- group_nexora_developer: Can access the React console but has NO access to the Odoo backend (ase.group_user is removed).
- group_nexora_viewer: Read-only access to the React console.

React uses RoleGuard and PermissionGuard to hide UI elements, but true security is enforced by @http.route methods verifying user.has_group() on the server side.
