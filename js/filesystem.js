import { name, profile, roles, lines, awards, projects, contacts, lab, now, books } from "./content.js";
import { writings, resume } from "../data/library.js";
export const file = (text, action) => ({ text, action });
const directory = (children, action) => ({ children, action });
const records = (items, make) => Object.fromEntries(items.map((item) => make(item)));
const projectFolders = records(projects, (p) => [
  p.id.toUpperCase(),
  directory(
    {
      "README.TXT": file(p.text, () => ({ read: p.id })),
      ...(p.source && { "SOURCE.URL": file(p.source) }),
      ...(p.live && { "LIVE.URL": file(p.live) }),
      ...(p.img && { "MEDIA.URL": file(p.img.src) }),
    },
    p.id,
  ),
]);
export const cipher = "PHX XVMU OEXU FSL";
export const root = directory(
  {
    "HOME.EXE": file(name + "\n" + profile, "home"),
    PROJECTS: directory(projectFolders, "projects"),
    "EXPERIENCE.LOG": file(roles.map((r) => r.join("\n")).join("\n\n"), "experience"),
    "ACHIEVEMENTS.LOG": file(awards.map((a) => a.text).join("\n"), "achievements"),
    LAB: directory(
      records(lab, (l) => [
        l.name.toUpperCase().replaceAll(" ", "-") + ".TXT",
        file(l.text + "\n" + l.href, "lab"),
      ]),
      "lab",
    ),
    WRITINGS: directory(
      records(Object.keys(writings), (cat) => [
        cat.toUpperCase(),
        directory(
          records(
            books.filter((e) => e.category === cat),
            (e) => [e.file.toUpperCase(), file(e.text, () => ({ book: e.file }))],
          ),
        ),
      ]),
      "writings",
    ),
    "ABOUT.TXT": file(profile + "\n" + lines("#education p") + "\n" + lines("#skills"), "about"),
    "EDUCATION.TXT": file(lines("#education p"), "about"),
    "SKILLS.TXT": file(lines("#skills"), "about"),
    "NOW.TXT": file(now, "now"),
    "RESUME.PDF": file(resume || "PDF unavailable. Request a copy by email.", "resume"),
    "CONTACT.SYS": file(Object.values(contacts).join("\n"), "contact"),
    ".SIGNAL": file(
      "Vigenère / A=0 / repeat the key across letters only.\n" +
        cipher +
        "\nThe eye has a name. Try hint or solve <message>.",
    ),
  },
  "home",
);
export function resolve(path, cwd = []) {
  const names = /^(~|\/)/.test(path) ? [] : cwd.slice();
  for (const part of path.toUpperCase().split("/")) {
    if (!part || part === "." || part === "~") continue;
    if (part === "..") names.pop();
    else names.push(part);
  }
  let entry = root;
  for (const part of names) {
    if (!Object.hasOwn(entry.children || {}, part)) return null;
    entry = entry.children[part];
  }
  return { entry, names };
}
export const pathOf = (names) => "~/" + names.join("/");
export function list(entry, all = false) {
  if (!entry.children) return "";
  return (
    Object.entries(entry.children)
      .filter(([k]) => all || !k.startsWith("."))
      .map(([k, v]) => {
        const meta = v.children
          ? "DIR   " + Object.keys(v.children).length + " entries"
          : k.endsWith(".PDF")
            ? "PDF   " + (resume ? "linked" : "pending")
            : "TEXT  " + new TextEncoder().encode(v.text).length + " B";
        return (all ? meta.padEnd(20) : "") + k + (v.children ? "/" : "");
      })
      .join("\n") || "(empty directory)"
  );
}
export function tree(entry = root, prefix = "") {
  const children = Object.entries(entry.children || {}).filter(([k]) => !k.startsWith("."));
  return children
    .map(([name, v], i) => {
      const last = i === children.length - 1;
      return (
        prefix +
        (last ? "└─ " : "├─ ") +
        name +
        (v.children ? "/\n" + tree(v, prefix + (last ? "   " : "│  ")) : "\n")
      );
    })
    .join("");
}
