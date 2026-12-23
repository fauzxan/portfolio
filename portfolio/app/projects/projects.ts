/** Page colours. The home window-zoom fades to BG, so the hand-off has no flash. */
export const BG = "#f1f1ee";
export const INK = "#14211e";

export type Project = {
  slug: string;
  name: string;
  /** 2–4 words, above the name on the tile. */
  kind: string;
  /** Shown on the tile and as the detail page headline. */
  oneLiner: string;
  /** First paragraph of the detail page. */
  summary: string;
  sections: { heading: string; body: string }[];
  highlights: string[];
  stack: string[];
  role: string;
  /** Public links only; private repos are never linked. */
  links: { label: string; url: string }[];
  /** Tile and hero image in /public/projects/<slug>/; without one the panel shows the name. */
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
    fit?: "cover" | "contain";
  };
  /** Panel colour behind the image, and the ink that sits on it. */
  color: string;
  onColor: string;
};

/** Order on the page. Content is drafted from each repo; see the PR for sources. */
export const PROJECTS: Project[] = [
  {
    slug: "vantage",
    name: "Vantage",
    kind: "iOS and Mac app",
    oneLiner:
      "A budget tracker that logs spending from bank alerts, now on iPhone.",
    summary:
      "Vantage is an open-source personal finance app, and the original was built for Android by someone else. I forked it and added iOS support, then a Mac app. My fork is in beta with 3 users.",
    sections: [
      {
        heading: "The iPhone problem",
        body: "The original app reads your banking notifications and turns each one into a transaction. Android lets an app do that. iOS doesn’t let one app read another’s notifications. So I went through Apple’s Shortcuts: when a bank alert arrives, an automation hands the text to Vantage, which works out the bank, amount and merchant. It works with the phone locked and the app fully closed.",
      },
      {
        heading: "Losing alerts",
        body: "My first version lost some. About 3 of the last 22 real alerts were logged but never became transactions, because every failure was swallowed quietly. Now the phone saves the alert before doing anything else, and only then sends it on. Each time the app opens, it compares the alerts it logged with the transactions it has, and creates any that are missing. If two Shortcuts send the same alert, the second is dropped.",
      },
      {
        heading: "What else I added",
        body: "You can import a bank statement as a PDF. It is read on the device, and if the rows don’t add up to the statement’s own balance, that account isn’t imported. I added CPF, Singapore’s retirement savings: mark a salary, and the app works out the contributions. The Mac app shows and edits the same data, but captures nothing. Anything that runs on its own stays on the phone.",
      },
    ],
    highlights: [
      "One Shortcuts action for every supported bank. It detects the bank from the alert.",
      "Alerts are saved on the phone first, then retried until they become transactions.",
      "PDF statement import for three banks, checked against the statement’s own balance.",
      "CPF accounts, with contributions worked out from the salary that reached the bank.",
      "A Mac app for viewing and editing the same accounts, budgets and transactions.",
    ],
    stack: [
      "Flutter",
      "Dart",
      "Swift (App Intents)",
      "SQLite",
      "Supabase (Postgres)",
      "Python",
      "FastAPI",
      "AWS EC2",
      "Claude API",
    ],
    role: "Sole developer of the fork. The original Android app, its design and its AI chat are the upstream author’s work.",
    links: [],
    color: "#10b981",
    onColor: "#0a0b0e",
  },
  {
    slug: "desk-uae",
    name: "Desk UAE",
    kind: "Desktop app for accountants",
    oneLiner:
      "Checks whether a UAE free zone company qualifies for 0% corporate tax.",
    summary:
      "Desk UAE is a desktop app for chartered accountants who look after free zone companies in the UAE. A free zone company can pay 0% corporate tax on its qualifying income, but only if it meets a list of conditions. I built an AI agent that reads the company’s documents, asks the accountant what is missing, and shows the page behind each document it cites.",
    sections: [
      {
        heading: "What the accountant does",
        body: "The accountant adds a company and uploads its trade licence, trial balance and financial statements. The app reads the licence, turns the trial balance into one standard format, and splits the financial statements into sections it can search. Then the accountant starts the eligibility check. The agent suggests which qualifying activities the company carries on, and the accountant confirms or edits the list. There is also a chat for questions about the company’s documents.",
      },
      {
        heading: "How the check works",
        body: "There are seven conditions. Code checks the free zone licence, and Claude assesses the other six against the documents, the accountant’s answers and the government guide. Every pass or fail needs an exact quote. Code looks for that quote in the source, and if nothing checks out, the condition goes back to unknown. The agent can ask up to three rounds of new questions. Code sets the final verdict from the conditions. If it still can’t tell, the verdict is undetermined.",
      },
      {
        heading: "What I learned",
        body: "Trial balances come in all sorts of layouts, so Claude copies the lines out and code checks that they add up to zero. My first check allowed a difference of 1.00. That would have failed a correct trial balance, because a sheet that shows whole numbers has already rounded every line, and the rounding adds up. Now the allowance grows with the number of lines. If the check still fails, the file is kept and marked, because accountants sometimes work from drafts that don’t balance.",
      },
    ],
    highlights: [
      "An eligibility agent with six AI steps. The order of the steps and the verdict are in code.",
      "Quotes are checked against the source before they count. Document citations show the page and section.",
      "Trial balances from Excel, CSV or PDF become one standard CSV, with a check that the balances sum to zero.",
      "Search over financial statements and the government guide using BM25, with no vector database.",
      "A macOS app that updates itself, with 32 releases so far.",
    ],
    stack: [
      "Tauri",
      "Rust",
      "React",
      "TypeScript",
      "Go",
      "AWS Lambda",
      "S3",
      "Supabase (Postgres)",
      "Claude API",
      "Next.js",
    ],
    role: "Co-founder and sole developer. I built the desktop app, the backend, the database and the website.",
    links: [
      { label: "Visit the website", url: "https://deskcx.taxassistants.org/" },
    ],
    color: "#1b3a5c",
    onColor: "#f4f7fa",
  },
  {
    slug: "knowledge-review",
    name: "knowledge-review",
    kind: "Local study app",
    oneLiner: "Quizzes me on what I’ve read and tracks what I still remember.",
    summary:
      "Knowledge Review is a local web app that quizzes me on books, articles and websites I’ve studied. I type my answers, Claude grades them against a rubric, and each topic gets a score that drops as time passes. When a topic is due, it goes back to the top of the list.",
    sections: [
      {
        heading: "How a review works",
        body: "I add a source and tick the chapters I’ve read. Claude writes questions from those chapters, each with a rubric of two to five points. I answer in my own words, one question at a time. After each answer I see a score, short feedback, and which rubric points I covered or missed. It also names the section and pages the question came from, so I know what to re-read.",
      },
      {
        heading: "How the score works",
        body: "Questions follow Bloom’s taxonomy, six levels from Remember to Create. Each level has a cap, so recalling definitions alone gets a topic to 30 out of 100 at most. Scores decay on a forgetting curve. A round at 80 or above makes the next decay 2.5 times slower. A round below 60 speeds it up again and offers practice one level down. No review is ever scheduled more than 30 days out.",
      },
      {
        heading: "Where Claude fits",
        body: "The app has no API key. It calls Claude Code on my machine, one request at a time, and asks for JSON that matches a schema. Claude looks things up through a small MCP server I wrote, which opens the database read-only. Only the app writes. If Claude asks that server for a textbook chapter I haven’t ticked, it gets an error instead of the text.",
      },
      {
        heading: "Files move",
        body: "My study material sits in a synced folder, and I rename and move things. So the app identifies a file by a hash of its contents and treats the path as the last place it was seen. If a book moves, its questions and scores stay attached. If the same book is added twice under one topic, the two entries merge and keep the reading progress and answers from both.",
      },
    ],
    highlights: [
      "Scoring model with six Bloom levels, a 60-point pass mark and a forgetting curve for each level of each topic.",
      "Read-only MCP server with four tools: topic progress, source details, past questions and chapter text.",
      "Chapter picker built from a PDF’s own bookmarks, so questions can be limited to the sections I’ve read.",
      "Folder sync that finds moved or renamed files by SHA-256 hash and merges duplicates.",
      "Practice rounds one level down after a failed review, which never change the score.",
    ],
    stack: [
      "TypeScript",
      "Next.js",
      "React",
      "Tailwind CSS",
      "SQLite",
      "Node.js",
      "Claude Code (headless)",
      "MCP",
      "PDF.js",
    ],
    role: "Sole developer, working with Claude Code",
    links: [],
    color: "#155dfc",
    onColor: "#fff",
  },
  {
    slug: "orca-graph",
    name: "orca-graph",
    kind: "Local developer tool",
    oneLiner: "A live graph of which AI agent is doing what.",
    summary:
      "Orca is an app for running many AI agents at once, where a coordinator agent hands out tasks to worker agents. I built a local web page that draws those agents as a live graph: who dispatched whom, what each one is doing, and the last thing it said. I can also click an agent, read its session and send it a message.",
    sections: [
      {
        heading: "Why I built it",
        body: "A coordinator can start workers, and those workers can start their own. Each one sits in its own session, often in its own copy of the code. I wanted to see all of it on one screen. Green is done, blue is working, yellow needs my input, red is an error. When I exit an agent, its node disappears on the next poll.",
      },
      {
        heading: "How it works",
        body: "A small Node server asks the Orca command line tool for its runs, workers, terminals and worktrees, every five seconds by default. It joins them into nodes and edges, and a React page lays them out as a tree with coordinators on top. Finished tasks are cached, so a poll only re-reads the workers that are still active. It all runs on my own machine.",
      },
      {
        heading: "The awkward parts",
        body: 'Orca doesn’t say which Claude transcript belongs to which tab. So the server takes the latest prompt and reply on the tab’s screen and looks for the transcript that contains both. The "needs input" flag was another one. It can stay on after a worker has moved on, so a node only turns yellow if the worker has also been quiet for 60 seconds with no command running.',
      },
      {
        heading: "Cleaning up after agents",
        body: "Agents leave worktrees behind. The graph lists the ones whose agent has closed, with the branch, the last outcome and any uncommitted changes, and I can remove them one by one or in bulk. The branch is kept, and Orca refuses to remove a worktree with uncommitted changes. The server only acts on sessions it saw itself, never on a path sent by the browser.",
      },
    ],
    highlights: [
      "Draws coordinators, workers and the workers they start as one tree, refreshed every 5 seconds by default.",
      "Opens any agent as a chat thread, with its thinking and tool calls folded away.",
      "Sends messages, images and skill commands to an agent from the graph.",
      "Finds worktrees left behind by closed agents and removes them, one by one or in bulk.",
      "Listens on localhost only, and rejects cleanup and send requests from other websites.",
    ],
    stack: ["TypeScript", "React", "React Flow", "Dagre", "Node.js", "Vite"],
    role: "Sole developer",
    links: [
      {
        label: "GitHub",
        url: "https://github.com/fauzxan/orca-graph",
      },
    ],
    color: "#141413",
    onColor: "#ebeae6",
  },
];

export const bySlug = (slug: string) =>
  PROJECTS.findIndex((p) => p.slug === slug);
