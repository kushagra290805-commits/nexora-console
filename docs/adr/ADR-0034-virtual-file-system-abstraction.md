# ADR 0034: Virtual File System Abstraction

## Status
Accepted

## Date
2026-07-18

## Context
During Phase 10G (Deterministic Code Generation Engine), the Nexora Builder needed a mechanism to represent generated project files and folders before committing them to disk or deploying them. Direct disk writes inside generator functions would violate the deterministic nature of the generation pipeline and complicate testing, rollback, and virtual previews.

## Decision
We implemented a strict Virtual File System (VFS) abstraction (`VirtualDirectory` and `VirtualFile`) for all code generation outputs.
- Framework generators (React, Next.js, Odoo) must return a `VirtualDirectory` object representing the root of the generated project.
- No direct filesystem mutations (e.g., `fs.writeFileSync`) are permitted inside the generator implementations.
- A separate `IFileWriter` interface handles translating the virtual representation into physical artifacts, keeping the generation completely decoupled from environment specifics (browser, Node.js, mock testing).

## Consequences
- **Positive:** Generation is entirely deterministic, pure, and testable without touching the disk.
- **Positive:** Enables features like in-memory zip downloads, virtual previews, and dry-run diagnostics natively.
- **Negative:** Slightly higher memory overhead for very large projects, as the entire project tree is held in memory prior to physical dispatch.
