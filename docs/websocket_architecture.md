# WebSocket Architecture

## Client Implementation
The WebSocketClient class (src/services/websocket.ts) handles real-time bidirectional communication.

## Features
- **Auto-Reconnect**: Exponential backoff reconnect strategy upon disconnect.
- **Heartbeat**: Ping/Pong messages sent every 30s to keep the connection alive.
- **Pub/Sub**: Components can subscribe and unsubscribe to specific event types (e.g., untime_log).
