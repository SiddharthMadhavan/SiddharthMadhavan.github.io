// The first seven entries are also the seven relays on the overview.
const projects = [
  {
    id: "unveil",
    title: "Unveil",
    field: "Machine learning / Bias auditing",
    context: "Google AI Solution Challenge",
    summary:
      "A model can look accurate overall and still make more mistakes for one group. Unveil compares those errors across groups.",
    work: "I built the audit pipeline to identify sensitive attributes, measure disparate impact and find proxy features. Counterfactual tests show how predictions change when a sensitive attribute changes.",
    stack: "Python · FastAPI · pandas · Gemini · React",
    repo: "Hackathons-ULT/unveil",
    live: "https://unveil-201cc.web.app/",
  },
  {
    id: "grid-x",
    title: "Grid X",
    field: "Systems / Distributed computing",
    context: "4th place · Code INIT · NIT Calicut",
    summary:
      "Grid X lets computers on a local network share Python jobs. A coordinator assigns each job to a worker, which runs it in its own Docker container.",
    work: "I built the desktop interface and connected it to the coordinator through WebSockets and REST. A heartbeat tells the coordinator when a worker drops offline.",
    stack: "Python · Docker · REST · WebSockets",
    repo: "Hackathons-ULT/the-grid-x",
  },
  {
    id: "chip-8",
    title: "CHIP-8 Emulator",
    field: "Systems / Emulation",
    context: "Finalist · Top 27 of ~250 teams · TatHack",
    summary:
      "A CHIP-8 virtual machine with instruction decoding, graphics, timers and input. Two players can play Pong across a local network.",
    work: "I extended the TatHack-Tathva starter with host and join menus, TCP networking and automated tests for the network and interface. The repository documents known issues in the original starter.",
    stack: "C++ · SDL2 · TCP",
    repo: "SiddharthMadhavan/chip8-emulator",
  },
  {
    id: "meditrack",
    title: "MediTrack AI",
    field: "Applied AI / Medical timelines",
    context: "Second round · Convolve 4.0",
    summary:
      "A hackathon prototype that organizes scattered notes and medical documents into a searchable timeline for each patient.",
    work: "FastEmbed turns notes into vectors, so a search can find related records even when the wording differs. The Flask app supports PDF export. The prototype has no clinical validation.",
    stack: "Python · Flask · Qdrant · FastEmbed",
    repo: "Hackathons-ULT/meditrack",
  },
  {
    id: "vendorhub",
    title: "VendorHub",
    field: "Full stack / E-commerce",
    context: "Top 23 of ~400 teams · DevFusion 2.0 · IIT Bombay",
    summary:
      "A local marketplace where buyers find nearby products and vendors manage stock, orders and refunds.",
    work: "Our four-person team built buyer, vendor and admin portals that share an API for onboarding, search, orders and payments. I worked on authentication, API integration, Cloudinary and state management.",
    stack: "React · Node.js · MongoDB · Cloudinary · Razorpay",
    repo: "Hackathons-ULT/fused-into-development",
    live: "https://fused-into-development.vercel.app/",
  },
  {
    id: "inboxzero",
    title: "InboxZero AI",
    field: "AI / Browser extension",
    context: "AZ Chrome Extension Hackathon",
    summary:
      "Our Chrome extension summarizes messages, sorts email by category and flags possible spam inside Gmail.",
    work: "A content script reads the open message and inserts a summary beside it. The extension pairs Gemini classification with checks for suspicious domains, phrases and links. It runs without a separate application server.",
    stack: "JavaScript · Chrome Manifest V3 · Gemini",
    repo: "Hackathons-ULT/inbox-zero",
  },
  {
    id: "reposense",
    title: "RepoSense",
    field: "Developer tools / AI",
    context: "IBM Bob Hackathon 2026",
    summary:
      "Our VS Code extension maps module dependencies and brings codebase health reports into the editor.",
    work: "IBM watsonx agents help review code and generate documentation. The extension renders dependency graphs in D3 and shows findings alongside the source. I worked on deployment, backend configuration and integration fixes.",
    stack: "TypeScript · Python · FastAPI · D3.js · IBM watsonx",
    repo: "Hackathons-ULT/bits-and-bobs",
  },
  {
    id: "vredefort",
    title: "VredeFort",
    field: "Lab / Transportation",
    context: "Collaborative simulation",
    summary:
      "What happens to emergency access when roads fill up? VredeFort models Bengaluru’s road network and lets you explore how traffic changes access to hospitals and fire services.",
    work: "The desktop map connects traffic scenarios to the street network so you can compare routes across the city.",
    stack: "Python · CustomTkinter · OpenStreetMap",
    repo: "SiddharthMadhavan/vredefort",
  },
  {
    id: "thermal-watch",
    title: "Thermal Watch",
    field: "Lab / Geospatial analysis",
    context: "Team DedSec · SIH prototype",
    summary:
      "I led a team building a map for reviewing NASA FIRMS thermal anomalies near industrial sites. Analysts check the evidence before they approve an alert.",
    work: "The prototype brings satellite observations and information about nearby facilities into a single view. It has not been validated for fire detection.",
    stack: "Python · FastAPI · React · TypeScript · PostGIS · MapLibre",
    repo: "SiddharthMadhavan/heatwatch",
  },
];

const roles = [
  {
    id: "jmr",
    title: "JMR Infotech",
    role: "AI & ML Intern",
    dates: "Dec 2026 to present",
    summary:
      "I’m working on AI and machine learning in banking, financial services and insurance at JMR Infotech in Kozhikode, Kerala.",
    more: "BFSI · Artificial intelligence · Machine learning",
  },
  {
    id: "collective",
    title: "OpenAI Student Collective",
    role: "Campus Lead",
    dates: "Sep 2026 to present",
    summary:
      "I organize hands-on AI workshops, community sessions and student initiatives at NIT Calicut. I was selected as one of 100 Campus Leads in India for the inaugural cohort.",
    more: "NIT Calicut · Workshops · Community",
  },
  {
    id: "iitm",
    title: "IIT Madras BS",
    role: "Ethics & Elections Secretary",
    dates: "Jun 2026 to present",
    summary:
      "On the Student Executive Council, I managed House Council elections from nominations and vetting through campaigning, voting and results. I handled questions from candidates throughout the process.",
    more: "About 100 nominations · 50 accepted candidates · 3,000 votes",
  },
  {
    id: "cultz",
    title: "Cultz",
    role: "Founding Engineer",
    dates: "Jul to Oct 2026",
    summary:
      "I led a six-person engineering team in Kozhikode building an event registration platform for colleges. I took features from design through testing and deployment, and fixed issues in production.",
    more: "React · Swift · Python",
  },
];
