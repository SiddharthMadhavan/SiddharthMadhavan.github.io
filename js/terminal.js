import { $, node, profile, projects, contacts, ist, name } from "./content.js";
import { resolve, pathOf, list, tree, root, cipher } from "./filesystem.js";
import { resume } from "../data/library.js";
const normalize = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export function vigenere(input, direction = 1) {
  let i = 0;
  return input
    .toUpperCase()
    .replace(/[A-Z]/g, (c) =>
      String.fromCharCode(
        65 + ((c.charCodeAt(0) - 65 + 26 + direction * ("WATCHER".charCodeAt(i++ % 7) - 65)) % 26),
      ),
    );
}
function suggestion(word, choices) {
  // Levenshtein distance, using only the previous row.
  if (word.length > 30) return "";
  function distance(b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (const a of word) {
      const next = [row[0] + 1];
      for (let i = 0; i < b.length; i++)
        next.push(Math.min(next[i] + 1, row[i + 1] + 1, row[i] + (a === b[i] ? 0 : 1)));
      row = next;
    }
    return row.at(-1);
  }
  const best = choices.map((c) => [c, distance(c)]).sort((a, b) => a[1] - b[1])[0];
  return best?.[1] <= 2 ? " Did you mean " + best[0] + "?" : "";
}
export function shell({ show, go, close, runTool, book, read: readProject }) {
  const history = [],
    log = node("div", null, { class: "output", role: "log", "aria-label": "Session output" });
  const form = node("form", null, { class: "prompt" });
  const prompt = node("label", null, { for: "cmd" });
  const input = node("input", null, {
    id: "cmd",
    "aria-label": "Command",
    autocomplete: "off",
    autocorrect: "off",
    autocapitalize: "off",
    spellcheck: "false",
    enterkeyhint: "send",
    maxlength: 600,
  });
  form.append(prompt, input, node("button", "↵", { "aria-label": "Submit command" }));
  let cwd = [],
    cursor = 0,
    draft = "";
  const cwdLabel = () => pathOf(cwd) + " $";
  const print = (s) => {
    if (typeof s !== "string") return;
    log.append(node("div", s));
    if (log.childElementCount > 250) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  };
  const read = (key) => root.children[key].text;
  function openURL(url) {
    window.open(url, "_blank", "noopener,noreferrer");
    return url;
  }
  function open(target) {
    const project = projects.find((p) =>
      [p.id, p.title].some((s) => normalize(s) === normalize(target)),
    );
    if (project) return go(project.id);
    if (!target) return "Usage: open <project or file>";
    const item = resolve(target, cwd)?.entry || resolve(target)?.entry;
    if (typeof item?.action === "function") {
      const destination = item.action();
      return destination.read ? readProject(destination.read) : book(destination.book);
    }
    if (item?.text && target.toUpperCase().endsWith(".URL")) return openURL(item.text);
    if (typeof item?.action === "string") return go(item.action);
    const section = Object.keys(root.children).find(
      (key) => key.split(".")[0] === target.toUpperCase(),
    );
    if (section && typeof root.children[section].action === "string")
      return go(root.children[section].action);
    return "Unknown destination. Use projects or tree.";
  }
  function cat(path) {
    const item = resolve(path, cwd)?.entry;
    if (!path || !item) return "File not found. Use ls.";
    if (item.children) return "This is a directory. Use cd.";
    if (path.toLowerCase().endsWith(".pdf")) return "Use resume to check PDF availability.";
    return item.text;
  }
  const registry = new Map();
  function add(key, help, fn) {
    registry.set(key, { help, fn });
  }
  add("help", "Show commands", () => [...registry].map(([k, v]) => k.padEnd(15) + v.help).join("\n"));
  add("whoami", "Read profile", () => name + "\n" + profile);
  add("pwd", "Show current directory", () => pathOf(cwd));
  add("ls", "List [path] · -la includes metadata", (args) => {
    const parts = args.split(/\s+/),
      path = parts.filter((p) => p !== "-la").join(" ");
    const item = resolve(path, cwd)?.entry;
    return item?.children ? list(item, parts.includes("-la")) : "Directory not found.";
  });
  add("cd", "Change directory · .. or ~", (path) => {
    const dest = resolve(path || "~", cwd);
    if (!dest?.entry.children) return "Unknown directory. Use ls or tree.";
    cwd = dest.names;
  });
  add("cat", "Read a text file", cat);
  add("tree", "Print the portfolio tree", () => "SiddOS/\n" + tree());
  add("projects", "List selected work", () =>
    projects.map((p) => p.number + "  " + p.title + " · " + p.category).join("\n"),
  );
  add("open", "Open a project or section", open);
  for (const [key, id] of Object.entries({ about: "about", lab: "lab", writing: "writings" }))
    add(key, "Open " + id, () => go(id));
  for (const file of [
    "EXPERIENCE.LOG",
    "ACHIEVEMENTS.LOG",
    "EDUCATION.TXT",
    "SKILLS.TXT",
    "CONTACT.SYS",
    "NOW.TXT",
  ])
    add(file.split(".")[0].toLowerCase(), "Read " + file, () => read(file));
  add("resume", "Check resume or open PDF", () => (resume ? openURL(resume) : go("resume")));
  for (const key of ["github", "linkedin"])
    add(key, "Open " + key + " profile", () => openURL(contacts[key]));
  add("email", "Compose an email", () => {
    return openURL(contacts.email);
  });
  add("neofetch", "Show SiddOS profile", () => {
    const icon = [
      "      |      ",
      "  +   |   +  ",
      "   .-----·   ",
      " <((  |  ))> ",
      "   '-----'   ",
      "  +   |   +  ",
      "      |      ",
    ];
    const intro = [
      "Siddharth@SiddOS",
      "OS     SiddOS 2.0",
      "Place  Kozhikode, IN",
      "Study  NITC + IITM",
      "Focus  AI / Systems",
      "Work   " + projects.length + " projects",
      "Shell  SiddShell",
      "Theme  Green phosphor",
    ];
    return intro.map((s, i) => (icon[i] || "             ") + " " + s).join("\n");
  });
  add("date", "Current date", () => new Date().toDateString());
  add("time", "Time in Asia/Kolkata", ist);
  add("history", "List this session’s commands", () =>
    history.map((s, i) => i + 1 + "  " + s).join("\n"),
  );
  add("clear", "Clear visible output", () => log.replaceChildren());
  for (const [key, help] of [
    ["reboot", "Replay the six agents"],
    ["classic", "Enter classic mode"],
    ["spatial", "Return to spatial mode"],
  ])
    add(key, help, () => runTool(key));
  add("exit", "Close terminal", close);
  add(
    "sudo",
    "Request elevated access",
    () => "Only the watcher has root. It hasn’t blinked in years.",
  );
  add("coffee", "Take a break", () => "   ( (\n  |~~~|]   coffee\n  └───┘");
  add(
    "42",
    "Ask a very large question",
    () => "The answer fits in six bits. The question won’t fit on disk.",
  );
  add(
    "fortune",
    "A debugging observation",
    () => "A bug that only appears at midnight is often a time zone.",
  );
  add(
    "credits",
    "About this site",
    () =>
      "Siddharth Madhavan · SiddOS 2.0\nCanvas projection, live HTML cards, JetBrains Mono and VT323.",
  );
  add(
    "hint",
    "A clue to .SIGNAL",
    () =>
      "Read ~/.SIGNAL. The key is WATCHER. Shift each letter back by the matching key letter, repeating WATCHER and skipping spaces.",
  );
  add("solve", "Submit the decoded signal", (s) =>
    normalize(s) === normalize(vigenere(cipher, -1))
      ? "    +    .      *\n  .   <( | )>    .\n     .  |  +\nThe watcher closes its eye. A second sky opens."
      : "No match. Type hint.",
  );
  function execute(line) {
    if (!line.trim()) return;
    history.push(line);
    cursor = history.length;
    draft = "";
    print(cwdLabel() + " " + line);
    const [cmd, ...rest] = line.trim().split(/\s+/),
      key = cmd.toLowerCase();
    const entry = registry.get(key);
    print(
      entry
        ? entry.fn(rest.join(" "))
        : "Unknown command." + suggestion(key, [...registry.keys()]) + " Type help.",
    );
    prompt.textContent = cwdLabel();
  }
  function complete() {
    const raw = input.value,
      space = raw.indexOf(" ");
    const part = raw.slice(space + 1),
      slash = part.lastIndexOf("/"),
      prefix = part.slice(0, slash + 1);
    const dir = resolve(prefix, cwd)?.entry.children || {};
    const choices =
      space < 0
        ? [...registry.keys()]
        : /^open /i.test(raw)
          ? projects.map((p) => p.id)
          : Object.keys(dir)
              .filter((k) => !k.startsWith(".") || part.startsWith("."))
              .map((k) => prefix + k + (dir[k].children ? "/" : ""));
    const matches = choices.filter((c) => c.toLowerCase().startsWith(part.toLowerCase()));
    if (matches.length === 1)
      input.value = raw.slice(0, space + 1) + matches[0] + (space < 0 ? " " : "");
    else if (matches.length) print(matches.join("  "));
  }
  input.onkeydown = (e) => {
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      log.replaceChildren();
    }
    if (e.key === "Tab" && !e.shiftKey && input.value) {
      e.preventDefault();
      complete();
    }
    if (["ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      if (cursor === history.length) draft = input.value;
      cursor = Math.max(0, Math.min(history.length, cursor + (e.key === "ArrowUp" ? -1 : 1)));
      input.value = history[cursor] ?? draft;
    }
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    const line = input.value;
    input.value = "";
    execute(line);
    if (input.isConnected && $("dialog").open) input.focus();
  };
  print("SiddOS 2.0  /  SiddShell\nPortfolio filesystem · Type help for commands.");
  function terminal(command) {
    prompt.textContent = cwdLabel();
    show("terminal", "SiddShell / Terminal", log, form);
    log.scrollTop = log.scrollHeight;
    if (command) {
      if (["cat", "cd", "open", "solve"].includes(command)) input.value = command + " ";
      else execute(command);
    }
  }
  return { terminal, registry };
}
