# API Integration

- **Client**: \src/api/client.ts\ exports an Axios instance.
- **Base URL**: \http://localhost:8069\
- **Credentials**: \withCredentials: true\ is mandatory to pass Odoo session cookies.
- **Interceptors**: 401/403 responses trigger an \uth:unauthorized\ event which can force a logout/redirect.
