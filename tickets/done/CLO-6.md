---
title: Project settings to edit clonear.md (name, prefix, labels)
priority: low
size: M
labels: []
created: 2026-10-01
---

We usually create a `tickets/` folder for Clonear, and tickets end up as
`TIC-X`: the id prefix is guessed from the folder name (`defaultPrefix`), and
there's no way to fix it, or to rename the project, without editing
`clonear.md` by hand.

Add a **Settings** panel per project that edits a few fields of its
`clonear.md`, and ask for the prefix when creating a project.

## clonear.md fields

- `name`: display name (exists today).
- `prefix`: ticket id prefix, e.g. `CLO` (new). Uppercase letters only.
- `labels`: the project's labels, e.g. `[bug, ui, perf]` (new).

These are additions, so bump `FORMAT_VERSION` to `1.1.0` (minor, no migration).
Older boards read 1.1.0 files and ignore the new keys. Update the doc text
and template in `initClonearMd` and in our own `tickets/clonear.md`.

## Behaviour

- **Settings**: a button in the top bar (hidden when read-only) opens a drawer
  with Name, Prefix and Labels (comma-separated). Saving rewrites only those
  keys with `updateTicketText` and keeps the body and unknown keys. Use the
  same conflict check as tickets (lastModified) if the file changed on disk.
- **Create**: after the name prompt, ask for the prefix, pre-filled with
  `defaultPrefix(name)`, and write it to `clonear.md`.
- **Ids**: `nextTicketId` uses `prefix` from `clonear.md` when set; otherwise
  it falls back to today's logic (the prefix in use, else `defaultPrefix`).
  Changing the prefix renames the tickets that use the current one
  (`TIC-3.md` -> `CLO-3.md`); the drawer says how many before saving. Nothing
  is renamed if a new id is already taken. References in ticket bodies are
  not rewritten.
- **Labels**: the ticket's Labels input suggests the project labels
  (`<datalist>` or similar). Tickets can still use any free-text label.

## Acceptance criteria

- Creating a project in `tickets/` asks for the prefix, and the first ticket
  uses it, e.g. `CLO-1` rather than `TIC-1`.
- Renaming a project in Settings updates the project dropdown and the
  recent folders list.
- Changing the prefix renames the existing tickets and makes the next new
  ticket use the new prefix.
- Project labels are suggested when editing a ticket's labels.
- Unit tests: `projectFromParts` reads `prefix`/`labels`; `nextTicketId`
  prefers `prefix`; `initClonearMd` writes `prefix`.
- `dist/clonear.html` rebuilt (`just check` passes).
