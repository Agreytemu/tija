# shadcn MCP

The shadcn MCP server is configured for OpenCode in `opencode.json` and for VS Code in `.vscode/mcp.json`.

The project registry is configured in `components.json`:

```sh
npx shadcn@latest add @shadcn/button @shadcn/card @shadcn/sidebar @shadcn/table @shadcn/badge @shadcn/avatar
```

The shadcn MCP server can search and list registry items (including namespaced registries) from the OpenCode session. Components in `apps/web/src/components/ui` use shadcn-compatible local primitives so the app works without Tailwind; MCP-generated components can be layered in when Tailwind is enabled.
