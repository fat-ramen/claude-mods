# usage-band

A Claude Code mod that shows your Claude usage in one faint line just above the message box, with no card behind it.

```
5h: 10% ↻3:10pm  Week: 36% ↻Tue 12:00am  Context: 15% 30k/200k  Cost: ~$2.53
```

- `5h` and `Week` are your 5-hour and weekly usage limits. The time after the percent is when the limit resets, in Singapore time (UTC+8). A reset later today shows the time alone; another day shows the day name first. They appear only on plans that report these limits.
- `Context` is how full the conversation's context window is, with tokens used out of the window.
- `Cost` is an estimate of this session's cost, not a bill.

Percentages are blue, yellow from 70% and red from 90%. Items drop off the right end when the window is narrow, so it always stays on one line.

The line floats above the message box in the terminal and in the Code tab of the desktop app. The mobile app has no room beside the message box, so there it shows in the strip above it.

## Install

In a terminal, start Claude Code with `claude` and type:

```
/plugin install usage-band --marketplace fat-ramen/claude-mods
```

The Code tab of the desktop app does not accept `/plugin`, so install from a terminal once. See the README in the repository root for updating and removing.
