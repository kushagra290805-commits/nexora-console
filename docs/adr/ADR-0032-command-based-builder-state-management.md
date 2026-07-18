# ADR 0032: Command-Based Builder State Management

## Status
Accepted

## Context
The Builder Document represents the active state of the user's project in the Canvas. Users (and future AI agents) will make thousands of mutations to this document. Reliable Undo/Redo functionality is critical.

## Problem Statement
How do we efficiently manage the history of the Builder Document and support advanced features like realtime collaboration and AI streaming, without causing massive memory overhead?

## Decision
We are adopting the **Command Pattern** with explicit `execute()` and `undo()` methods for all mutations (`builderCommands.ts`).
- Mutations to the Zustand `builderStore` are exclusively performed by these command classes (e.g., `CreateNodeCommand`, `UpdatePropertyCommand`).

## Alternatives Considered
- **Snapshot-Based History**: Saving a deep copy of the entire Builder Document on every change. Rejected because it incurs unsustainable memory overhead for complex documents and makes realtime delta-syncing nearly impossible.
- **JSON Patch (RFC 6902)**: Storing precise diffs. Rejected because semantic command classes encapsulate business intent better than raw diffs, providing better context for AI and collaboration.

## Consequences
- **Positive**: Memory-efficient history stack. Semantically clear intent (we know a node was "renamed", not just that a JSON field changed). Easily maps to event streams for realtime WebSocket synchronization.
- **Negative**: Developers must write explicit `undo()` logic for every single command class.

## Future Evolution
Commands will be serialized and transmitted over WebSockets for realtime multiplayer collaboration. AI agents will emit streams of Commands rather than generating full document replacements, creating a "watch the AI build it" experience.

## Cross-References
- ADR-0028: Builder Workspace Foundation
