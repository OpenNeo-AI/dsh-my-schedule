# My schedule / 我的日程

A DeepSeek Harness plugin that adds a **My schedule** (`我的日程`) entry to the left sidebar and a personal calendar page to the main column.

- Switch between **day**, **week**, and **month** views.
- Create, edit, and delete events with a title, date, start/end time, category, place, and notes.
- Leave the times empty for an all-day event in `my_schedule`, or tick **All-day event** in the panel editor.
- Events created through the `my_schedule` agent tool are marked **From chat** (`来自对话`), so plans mentioned in conversation can be recorded on the same calendar.
- Day and week views include a time grid with all-day rows, overlap layout, and a current-time line.
- Events are stored in `$DSH_HOME/my-schedule/schedule.json` (default `~/.dsh`). Disabling the plugin removes the page and tool but leaves the file in place.

Repository: <https://github.com/OpenNeo-AI/dsh-my-schedule>

## Install

From GitHub:

```sh
dsh plugin add https://github.com/OpenNeo-AI/dsh-my-schedule
```

Alternatively, open **Plugins → Add plugin** in DSH and add the repository URL. No npm package is required.

## Using it

1. Open **My schedule** in the left sidebar.
2. Pick **日 / 周 / 月** in the calendar toolbar, or use **新建日程** to add an event.
3. In conversation, mention a concrete plan with a date and the agent can save it with `my_schedule`. Ask it to “list my schedule” to read it back.

Dates are stored as local calendar dates (`YYYY-MM-DD`) and times as 24-hour `HH:mm`; the plugin does not shift events across time zones.

## License

MIT © 2026 OpenNeo AI
