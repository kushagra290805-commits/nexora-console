# Known Limitations in Authentication Architecture

## 1. True Session Invalidation vs. Forced Logout Flag
When a Super Admin forces a logout via POST /api/v1/sessions/{id}/force-logout, the 
exora.auth.session model marks the session as orced_logout. 
Currently, Odoo's native equest.session.logout() clears the *current* request's session. Since the Super Admin request runs in their own session, they cannot natively clear the targeted user's cookie directly from the session store without deeper integrations into the werkzeug session file/database storage layer. 

**Workaround**: The API base service validates every request against the 
exora.auth.session state. If a session is flagged as orced_logout, it rejects the request, effectively neutralizing the active session for API calls.

## 2. Multi-Factor Authentication (MFA)
MFA is currently deferred. Nexora Studio will rely on internal network restrictions and basic password security until MFA is scheduled.
