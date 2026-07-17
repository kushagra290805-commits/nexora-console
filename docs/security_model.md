# Security Model

1. **Password Protection**: Passwords are never sent to React in plain text or hashed form.
2. **Immutability**: Usernames (login field in es.users) are strictly enforced as immutable by overriding the Odoo write() method.
3. **Account Locking**: 5 consecutive failed logins will set ccount_locked = True.
4. **Endpoint Protection**: No React client code interacts directly with /web/session/*. All communication goes through the API Gateway endpoints which validate roles.
