# SiddOS 2.0 verification

## Scope

The baseline was the public portfolio at `8776cc5b0b87b4a2057bed66153bd08ce85cfb59`. All changes are local to the `siddos-2` branch. No publishing, DNS or production branch changes were made.

The original home used the 6.2-second build, a fixed HUD, 11 scroll positions and the rail. In Chromium at 1440×900 and 390×844, Arrow Down from Home landed on Unveil at `#work`, End went to Contact, and Home returned to the hero. The original classic iframe read from the production domain. The revised mode uses the local file. The original linear sequence is retained with additional stops before Contact. Navigation now maintains browser history, snaps after native scrolling and bounds trackpad gestures.

The desktop and mobile comparison captures show the same green CRT, large two-line name, depth grid and receding project cards. The agent paths still follow projected corners. The new celestial eye uses projected orbital rings, glyphs, and a pointer-responsive iris. The right-side rail keeps compact targets on phones. Files and System offer larger alternatives. Small screens can scroll the contents of longer cards.

## Browser checks

Headless Linux Chromium 156.0.8078.79 with Python Playwright, local HTTP. The executable checks are in `tests/spatial.py`. The screenshot gallery includes baseline and revised views.

| Area | Observed result |
| --- | --- |
| Boot | First and repeat visits, skip button, Escape, replay, a new hash during boot and reduced motion passed. Construction captures checked visually. |
| Travel | Wheel through all 16 stops, keyboard jumps, interrupted destination, every rail button, history, refresh of each stop, legacy work, chip8 and skills links passed. |
| Projects | All seven overview selections, README opening, Escape and return to overview passed. Existing screenshots opened as local image resources. |
| Utilities | All 38 registered commands exercised. History, path and command completion, invalid paths, case-insensitive lookup, clear, Ctrl+L, reopening and literal markup handling passed. GitHub, LinkedIn and mail actions were intercepted to check destinations without sending messages. |
| Search and files | Both Ctrl+K and Cmd+K, empty results, arrows, Enter, Escape, focus return, keyboard file selection, project and document navigation passed. |
| Content | Clipboard copy with browser permission, classic switching, missing PDF route, mobile terminal entry and reduced keyboard viewport passed. A temporary in-memory writing fixture preserved blank lines. No test writing was saved to the portfolio. |
| Puzzle | Verified both Vigenère directions against the stored ciphertext and tested the success scene. |
| Mobile | Emulated touch swipe reached Unveil. Tap navigation through Files opened Grid X and the mobile submit control ran neofetch. |
| Fallback | At 320×568 with JavaScript disabled, all 16 articles and the classic link were visible in a 320px-wide document. The 404 terminal link opened the shell. |
| Accessibility | A separate axe-core scan found zero reported violations on Home, Unveil, Projects, Experience, Achievements, Contact, Find, Files and Terminal. This is an automated check only. |
| Legacy checks | All five Node scripts passed. Three already failed on the baseline because the earlier Reload markup moved. The legacy checks now target the archived page and its corrected RepoSense URL. |
| Runtime | No page exceptions, console errors or HTTP errors observed in the final local browser checks. |

The reduced-motion layout sweep covered each card at 320×568, 360×640, 375×812, 390×844, 412×915, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080, 844×390 and 568×320. No horizontal overflow or header/footer intrusion was detected in those checks. Browser zoom was also checked at 150% and 200% using Chromium’s default zoom setting. The hero fit at both settings.

## Rendering measurements

The same three-second stationary hero sample counted full world-canvas fills before and after the change. The original drew the environment repeatedly after the camera settled. The revised renderer wakes for motion, input, layout or visibility changes. The decorative eye redraws separately on a timer while visible.

| Viewport | Original world fills | Revised world fills | Revised eye redraws |
| --- | ---: | ---: | ---: |
| 1440×900 | 90 | 0 | 35 |
| 390×844 | 91 | 0 | 34 |

These counts measure canvas work in a single headless sample. They do not establish a device frame rate, battery saving or memory guarantee. No sustained hardware FPS or long-duration heap profile was recorded.

## Content and link review

Project details use the previous spatial page, classic archive, user brief and the following public source snapshots. Only documented contributions are attributed to Siddharth.

| Project | Source snapshot | Material reviewed |
| --- | --- | --- |
| Unveil | Hackathons-ULT/unveil · 4d9ec0e | docs/README.md and backend/pipeline.py |
| Grid X | Hackathons-ULT/the-grid-x · ec6dfba | README, scheduler and worker UI tree |
| CHIP-8 | SiddharthMadhavan/chip8-emulator · f25aa9e | Only public branch found was main. README retains the starter warning. Verified host/join menus and LAN game code, network and UI test files. No claim of a defect-free emulator. |
| MediTrack | Hackathons-ULT/meditrack · bfad3ef | README and Flask app |
| VendorHub | Hackathons-ULT/fused-into-development · ca5eaea | README team table and order service |
| InboxZero | Hackathons-ULT/inbox-zero · 29ca4e3 | README, Gmail extension layout and spam checker |
| RepoSense | Hackathons-ULT/bits-and-bobs · 6a58ed1 | README, backend parser and extension layout |

HTTP GET checks followed redirects. All seven selected repository pages, the GitHub profile, the Lab repositories and other GitHub URLs in the baseline index and classic page returned HTTP 200. Unveil and VendorHub returned HTTP 200 with matching page titles. MediTrack returned HTTP 503 with a suspended-service page, so its live button is omitted. LinkedIn returned HTTP 999 to automated access. Its original address is retained but the profile could not be verified. No application transactions, email sending, account sign-in or emulator execution was performed. Project images are the three original portfolio captures.

## Files and limitations

- Modified `index.html`, `spatial.css`, `flight.js`, `build.js`, `classic.html`, `assets/favicon.svg` and `README.md`. The archived `reload.html` has a corrected RepoSense source link. Updated legacy checks in `tests/check.mjs`, `tests/projects.mjs` and `tests/effects.mjs`.
- Added `js/app.js`, `js/content.js`, `js/filesystem.js`, `js/terminal.js`, `js/tools.js`, `js/watcher.js`, `data/library.js`, `data/now.js`, `tests/spatial.py`, `404.html`, `robots.txt`, `sitemap.xml`, `assets/social.png`, `assets/touch.png`, `favicon.ico`, and this verification report.
- Added four local fonts in `assets/fonts/` with matching license files for JetBrains Mono, VT323, Libre Baskerville and Inter. `CNAME` and existing media files are unchanged.
- The résumé PDF and public writing were absent. The résumé action explains how to request a copy and the writing categories are empty. The maintenance guide covers enabling both. NOW.TXT summarizes existing public roles, studies and projects with an editorial date of 11 December 2026. Review it before release.
- Several awards have no verified month or year. They appear without invented dates. No unverified private experiments or project simulations were included.
- Testing used Chromium and emulation. Physical mobile keyboards, assistive devices, Safari and Firefox remain unverified. The preview requires the cloud workspace to stay available.
