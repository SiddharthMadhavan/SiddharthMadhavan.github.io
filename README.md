# SiddOS 2.0

Siddharth Madhavan’s spatial portfolio, built with semantic HTML, CSS, JavaScript modules and two Canvas renderers. The project runs directly on GitHub Pages. The six-agent sequence, tilted card stack, perspective grid and original classic page are preserved.

## Run locally

From the folder containing `index.html`, run `python3 -m http.server 3000` and visit [localhost:3000](http://localhost:3000/). Use HTTP because browsers restrict ES modules under `file://`. No build, package installation, database or API key is needed to serve the site. Preserve `CNAME` and the existing repository layout.

The first visit to the root plays the 6.2-second build. A completed or skipped intro sets `siddos-boot` in local storage. Subsequent visits to the root use 450 ms. To repeat the build, choose System → Replay intro or run `reboot`. Deep links and reduced motion bypass the sequence. With storage disabled, the full intro can repeat.

## Explore

| Control | Action |
| --- | --- |
| Wheel or swipe | Travel through the card stack. Longer cards scroll internally first. |
| ↑ / ← / Page Up | Previous card |
| ↓ / → / Page Down / Space | Next card when no focused control consumes the key |
| Home / End | Home / Contact |
| Tab / Shift+Tab | Move between interactive controls, including the skip link |
| Enter | Follow the focused link, open a selection or submit a command |
| Escape | Skip boot, close the current utility, or return from a project card to the overview |
| Backtick or tilde | Launch the terminal outside a text field |
| Ctrl+K / Cmd+K | Find a project, skill, section, command or contact |
| Arrows inside a utility | Move among results, files or project tiles |
| Terminal ↑ / ↓ | Previous / next command in this page session |
| Terminal Tab | Complete commands, paths and project names |
| Terminal Ctrl+L | Clear output |

The System menu lists every section. Files opens the directory browser. Select a project folder and choose Open, README or a linked resource. The finder remembers up to five recent selections in session storage. No information is sent to a server by the shell.

Direct visits support `#home`, `#projects`, `#unveil`, `#grid-x`, `#chip-8`, `#meditrack`, `#vendorhub`, `#inboxzero`, `#reposense`, `#about`, `#experience`, `#achievements`, `#lab`, `#writings`, `#now`, `#resume`, `#contact`, `#terminal` and `#classic`. Legacy aliases include `#work`, `#chip8`, `#skills`, `#current`, `#education`, `#coursework`, `#persona` and `#system`. The full coursework archive lives at `classic.html#coursework`.

## SiddShell commands

| Commands | Purpose |
| --- | --- |
| `help`, `whoami`, `neofetch` | Built-in reference, profile and ASCII system portrait |
| `pwd`, `ls [path]`, `ls -la`, `tree` | Inspect the in-memory portfolio directory and UTF-8 text sizes |
| `cd <directory>`, `cd ..`, `cd ~`, `cat <file>` | Navigate and read files with absolute or relative paths |
| `projects`, `open <project>` | List projects or jump to a card. Try `open Grid X`. |
| `about`, `lab`, `writing` | Visit a section |
| `experience`, `achievements`, `education`, `skills`, `now`, `contact` | Read public records in place |
| `resume`, `github`, `linkedin`, `email` | Open the résumé or availability notice, profiles or email client |
| `date`, `time`, `history`, `clear` | Local date, India time, session history and clear |
| `reboot`, `classic`, `spatial`, `exit` | Replay the intro, switch views or close the terminal |
| `sudo`, `coffee`, `42`, `fortune`, `credits` | Small text-only extras |
| `hint`, `solve <message>` | Optional Vigenère puzzle. Start with `ls -la` in the home directory. |

A sample session is `cd projects/grid-x`, `ls -la`, `cat readme.txt`, `cd ~`, then `open chip8`. The registry only operates on portfolio data and predefined actions. It never runs commands on the host. The puzzle contains no sensitive data.

## Maintain the content

**New project.** Copy one `article.scene.project` in `index.html` after the last project and before About. Give it a unique lowercase URL-safe ID, `data-category` and `data-event`. Use an `h2` for the title, one short paragraph for the card, then a `details` block with a summary and technical paragraphs. End the details with a stack paragraph. Keep role attribution precise. Add only verified `a.source` and `a.live` links. For an original screenshot add a lazy image from `project-media/` with accurate width, height and alt text. Otherwise add a decorative drawing under the same ID in `js/content.js`, or use the automatic number fallback. The card, grid, rail, finder, explorer, shell and count are derived from the record. Keep the first two projects in place if you want the same build targets.

**New achievement.** In `#achievements .records`, add a list item with a status span, a link such as `<a href="#grid-x">Grid X · Fourth place at Code INIT</a>` and an optional time. The first matching result after the middle dot is displayed on the project and overview. Place dated records in descending order and leave unknown dates out. Use plain text for a record with no linked project.

**Experience, profile and lab.** Edit the named articles in `index.html`. Roles use native details and summary pairs. Lab entries use `.lab-entry`, a public source link, a status span and a paragraph. Only add work intended for public release. The separate `classic.html` is a preserved standalone archive including older work and coursework. Edit that archive separately only when revising its historical content.

**Writing.** Edit `writings` in `data/library.js`. Add an object with `file`, `title` and `text` to the appropriate array. Use a unique uppercase filename with a .TXT extension, without a path. Plain text accepts newlines and blank lines. A JavaScript template literal can span multiple lines. Escape backticks and interpolation characters, or use a JSON-quoted string. The browser displays the text literally. Empty categories are supported.

**NOW.TXT.** Edit the heading and text pairs in `data/now.js`. Change `updated` only when editing the notes. The date is editorial and never reads the visitor’s clock.

**Résumé.** Place the real PDF at `assets/documents/resume.pdf`, creating the directory if necessary. Set `export const resume = "assets/documents/resume.pdf";` in `data/library.js`. To replace it later, overwrite the file at that path. Leave the value null until a public PDF is present. The current page offers experience, education and an email request.

**Brand assets.** The social preview uses the live home card, grid and Watcher. `assets/favicon.svg` and `assets/touch.png` use the same eye. Update the canonical and social metadata only if the public domain changes.

## Architecture and tests

The index remains readable without JavaScript. `js/content.js` extracts semantic records before enhancing the articles. `js/app.js` owns routing, overlays, shortcuts and classic mode. `flight.js` projects the world and live cards. `build.js` projects the corners of actual targets with DOMMatrix. `js/watcher.js` caches glyphs, projects orbital geometry and redraws the animated eye while visible. `js/tools.js`, `js/filesystem.js` and `js/terminal.js` implement search, browsing and the shell. The spatial and classic entry points load no audio. The archived Reload page and its earlier assets are retained separately.

For optional browser checks install Python Playwright and Chromium. Run the server as above, then in a second terminal run the following.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/spatial.py
```

The test runner uses a system Chromium if available, otherwise Playwright’s browser. It prints the screenshot directory. Set `SHOTS` to choose your own folder. Run individual groups with e.g. `python3 tests/spatial.py terminal sizes`. External shell destinations are intercepted so tests do not send email or require sign-in. The legacy Node checks cover the earlier interface and do not measure SiddOS.

```sh
for test in tests/*.mjs; do node "$test" || exit 1; done
```

Fonts are local Latin subsets of JetBrains Mono, VT323, Inter and Libre Baskerville via Fontsource. Their SIL Open Font Licenses are bundled under `assets/fonts/`. The original project captures and historical assets retain their existing attribution. Archived artwork is based on the owner’s supplied photos. The earlier Reload design was informed by [deltea’s menu recreation](https://github.com/deltea/p3r-pause-menu). The previous owner-supplied music and clips remain in the archive and are not claimed as original or open-licensed work.
