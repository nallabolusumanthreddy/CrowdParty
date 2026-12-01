# Baby Mystery – Crack the Code

A local baby reveal party game. Pick a side, solve five puzzles in 25 minutes, and open the virtual treasure chest. The parents share the surprise in person.

## Run locally on Windows

Open PowerShell in `D:\src\CrowdParty`. With Node.js 24 or later installed, run:

```powershell
npm.cmd install
npm.cmd run dev
```

Open [http://localhost:3000](http://localhost:3000). If PowerShell cannot find npm and Node was installed in the default Windows location, run `$env:Path = 'C:\Program Files\nodejs;' + $env:Path` in that shell and retry.

Run `npm.cmd test` for the game rules and `npm.cmd run build` for a production build. The host dashboard, TV display and leaderboard are Phase 1 previews. Game progress is stored in the browser used to play.
