# claude-mods

Two mods for Claude Code, in one marketplace:

- **mica-theme**: a Windows 11 Mica-style background for the Claude desktop and mobile apps. It uses soft, blurred colour tints with frosted panels and Windows 11 greys, in light and dark mode.
- **usage-band**: one faint line just above the message box. It shows your 5-hour and weekly usage limits with their reset times (Singapore time), the context window fill, and an estimated session cost.

## Install

In a terminal, start Claude Code with `claude` and type each line at the prompt:

```
/plugin install mica-theme --marketplace fat-ramen/claude-mods
/plugin install usage-band --marketplace fat-ramen/claude-mods
```

Or run these from a shell. The Code tab of the desktop app does not accept the `/plugin` command, so install from a terminal once.

```bash
claude plugin marketplace add fat-ramen/claude-mods
claude plugin install mica-theme@claude-mods --scope user
claude plugin install usage-band@claude-mods --scope user
```

Both mods then load in all your Claude Code sessions, including the Code tab of the desktop app. Install only one of them if you like; each works on its own.

## Update

```bash
claude plugin marketplace update claude-mods
claude plugin update mica-theme@claude-mods
claude plugin update usage-band@claude-mods
```

In a session that is already open, type `/reload-plugins`.

## Remove

```bash
claude plugin uninstall mica-theme@claude-mods
claude plugin uninstall usage-band@claude-mods
```

## License

MIT. See [LICENSE](LICENSE).
