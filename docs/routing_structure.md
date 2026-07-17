# Routing Structure

- \/\: Dashboard (Protected)
- \/login\: Authentication (Public)
- Guards:
  - \ProtectedRoute\: Requires \isAuthenticated === true\ from AuthStore.
  - \PublicRoute\: Redirects to \/\ if already authenticated.
