# Authentication Architecture

Authentication is entirely decoupled from the Odoo web client for the React frontend, yet it leverages Odoo's internal session management securely.

- The user submits credentials to POST /api/v1/auth/login.
- The controller calls equest.session.authenticate(db, login, password).
- On success, Odoo sets the session_id cookie natively.
- React includes withCredentials: true in Axios to attach this cookie to subsequent API calls.
- If must_change_password is True, React intercepts routing and displays the Change Password modal immediately.
