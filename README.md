# Last Pass

An interactive portfolio for Siddharth Madhavan. Open `index.html` in a modern browser, or serve this folder from a static web host. No build, backend, external font requests or analytics are needed.

## The recording

SM-09 is on reserve power. During its final 90 seconds of ground contact, three stations try to copy nine projects from its recorder. This is a fictional scenario written for the portfolio. The radio dialogue is original fiction. The project and career information comes from Siddharth’s portfolio materials.

- The clock counts down until the transmitter crosses the horizon. **Hold** freezes the recording, **Play** resumes it, and the three rate keys change playback speed. **Replay** restarts at the current speed. After the final 12-second report, the simulation loops.
- The angular blue switches open **Projects**, **Profile**, and **Contact**. All files are available regardless of the simulated link. In the project reader, use **Prev** and **Next** or the left and right arrow keys to switch projects. Choose **Return to orbit** or press Escape to return.
- In **Contact**, each column of lights shows the seven ASCII bits of the character above it. Hover over a column to see its hexadecimal value. **Copy address** copies the email address. **Write email** opens your mail app. **Download PDF** saves the résumé directly.
- The pitch, yaw and roll values are the actual angles used to draw the satellite. The transfer list doubles as a project selector. Red marks files still on board, gold marks the current transfer and green marks received files.
- **Auto** hands off when another station has a clear advantage. Select a station by its name or meter to lock it manually. A poor choice can leave the copy incomplete. Press **Auto** to resume tracking. The ground copy remains readable.
- The scope plots a synthetic signal whose phase error increases as reception worsens. RMS shows the root mean square of the plotted error samples. During a dropout the trace goes flat and the receiver holds the last complete packet.
- The radio log follows the pass. **Full log** opens the messages received so far. **Sound** enables synthesized cues. The hex strip shows the latest packet of project text and its rolling CRC-16. The data stays in the browser.
- SM-09 stops charging at 23 seconds. The signal fades and briefly drops out. After contact returns, the battery voltage falls, the gyros shut down and the receivers cross their horizons in order. The final 15 seconds turn the clock red. The last 10 trigger an emergency bulletin before the picture collapses and the ground copy reports its tally.
- **CRT ON** adds a soft neon glow, scan lines, color bleed, moving static and horizontal tearing. The tracking image loses resolution in stages. **Hold** freezes the interference, and **CRT OFF** restores a clean display without changing the outcome. Opening a portfolio file stops the interference and reduces the blur. A reduced-motion preference starts the recording paused and disables the dynamic distortion. Playback also suspends while the tab is hidden.

## Source

Replace `assets/documents/resume.pdf` to update the public résumé. The `#resume` link opens Communications. The dashboard and the version without JavaScript share a download link defined in `index.html`. Opening the unbundled `index.html` directly uses **View PDF** because browsers may ignore a download request between local files. Serve this folder over HTTP to test the public download.

`records.js` contains nine project records, their verified public repository destinations and four roles. Keep the order consistent with the transfer manifest and scripted radio lines. `desk.js` handles the reader, audio, routing and controls. `pass.js` simulates the link and splits the UTF-8 bytes of each record into 96 packets. It calculates the checksum of each reconstructed record and compares it with its source. `orbit.js` draws the hardware and stations. `tube.js` simulates video noise and horizontal sync errors from the same clock. `instruments.js` renders the timer, warnings, transfer data and phase trace. `index.html`, `pass.css` and `japanese.css` hold the instrument faces and responsive layout.

The portrait comes from the owner’s previous portfolio. The satellite geometry, receiver diagrams, display graphics, and audio cues are generated locally. Fontsource distributions of Roboto Condensed, League Gothic, Archivo Black, IBM Plex Mono and Noto Sans JP include their licenses under `assets/fonts/`.

The canonical URL and `CNAME` retain the owner’s domain. Change both if hosting at a different URL. Opening the files publishes nothing.
