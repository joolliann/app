# DJ schedule in the bottom panel

Branch: `codex/dj-schedule-bottom-sheet`, starting from main after Owen’s merge (`9183a2e`).

Swipe up on the existing bottom bar, or tap **DJ schedule** on the bar. The expanded panel opens on the DJ schedule. Choose a day and tap a show to expand its DJ/description. **Recently played** switches back to the music history in the same panel. Use **Close**, drag down, or press Android Back to collapse it. Reopening defaults to the DJ schedule.

The Home screen and audio player stay mounted. The schedule uses the existing bottom-sheet library’s touchables and vertical scrolling, plus gesture-handler scrolling for the weekday selector. Colors come from the player’s current palette so both light and dark themes follow the rest of the app.

## Connect the real schedule

Copy `.env.example` to `.env.local` and set `EXPO_PUBLIC_SCHEDULE_CSV_URL` to a public HTTPS CSV feed. For Google Sheets, publish only the public-facing schedule tab through **File → Share → Publish to web**, choosing **Comma-separated values (.csv)**. Use the published CSV URL, not the editor/share link. No Google credentials or API keys are needed.

The sheet needs these columns (case/order does not matter):

| day      | start | end   | show            | dj      | description                   |
| -------- | ----- | ----- | --------------- | ------- | ----------------------------- |
| Monday   | 08:00 | 10:00 | Your show title | DJ name | Short description or host bio |
| Saturday | 23:00 | 01:00 | Late-night show | DJ name | Continues into Sunday         |

Use full day names and plain-text times like `14:00` or `2:00 PM`. End times before the start mean the following day; `00:00` or `24:00` can mark a midnight ending. Rows cannot overlap, and start/end must differ. A blank description is allowed. A header-only CSV represents an empty schedule.

All times use `America/Chicago`, including daylight saving time. Overnight shows also appear on the following day as continuations. “Scheduled now” means the show is listed for that time, not verified live studio activity.

The feed refreshes on opening the panel, returning to the schedule tab, or tapping Refresh. A failed refresh uses the last valid saved feed with its date clearly shown. Invalid CSV never replaces a good cache. The current-show badge is hidden for cached or sample data.

Without a configured feed, development builds show clearly labeled examples. Release builds show an unavailable message with a link to the station website. Sample data is never used as a fallback for a failed real feed.

Restart Metro after setting the URL, and provide the same public variable in the production build environment. Changes to rows in the same published sheet do not need an app rebuild, but Google can take time to republish. Changing the URL itself requires an updated JavaScript bundle.

## Run this branch on the Mac

With Node, Yarn, Xcode and iOS Simulator installed, run from the repo:

```sh
git fetch origin
git switch --track origin/codex/dj-schedule-bottom-sheet
yarn install --frozen-lockfile
cp .env.example .env.local
yarn ios
```

If the branch already exists locally, use `git switch codex/dj-schedule-bottom-sheet`. Enter the feed URL in `.env.local` when ready; leaving it blank gives development examples. Use the Expo development build, since this app uses native audio modules. For later sessions with the native build installed, use `yarn start`.

## Validation

`yarn test:schedule` strictly compiles and tests the CSV parser, Central Time/DST behavior, overnight/week boundaries, overlap validation, empty feeds and offline caching without native modules.

On iOS and Android, check the following before merging:

- Start streaming, swipe up and browse the schedule; audio should continue.
- Open/close show descriptions, change days, then switch to Recently played and back.
- Scroll a long schedule/history, swipe weekdays horizontally, and drag the panel down. Close/Android Back should collapse it; reopening should show the schedule.
- Check small screens, large text, light/dark themes and screen readers.
- Set a real feed, refresh, then disable networking and reopen to check the dated offline copy. Verify an initial offline failure offers Retry.

Native gesture handling and audio playback require device/simulator testing; data tests and a JavaScript bundle check do not replace that.
