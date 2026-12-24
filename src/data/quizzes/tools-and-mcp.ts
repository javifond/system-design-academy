import type { Quiz } from '../schemas';

export default {
  lesson: 'tools-and-mcp',
  q1: {
    prompt:
      'A team has one agent, which runs in its own backend. It needs to look up stock levels in the company’s warehouse service, which has a stable internal API. No other AI application needs this. A colleague suggests an MCP server, “because MCP is the standard”. What do you recommend?',
    options: [
      {
        id: 'A',
        text: 'Write a plain function in the harness that calls the warehouse API and returns a short, readable result. Move it behind MCP if a second application needs it.',
        correct: true,
        why: 'The value of MCP is reuse across applications, and here there is one. A function has no extra process, protocol or version to run. The design work, meaning the name, the description and the result, is the same either way, so moving later is easy.',
      },
      {
        id: 'B',
        text: 'Build the MCP server now. It makes the tool easier for the model to use correctly.',
        correct: false,
        why: 'The model sees a name, a description and a result, whether they come from a function or from a server. MCP standardises the connection, not the quality of the tool.',
      },
      {
        id: 'C',
        text: 'Give the agent a general HTTP tool and the warehouse API’s documentation, so that no code is needed.',
        correct: false,
        why: 'The agent must now build each request from a long document, and can call every endpoint, including those that change stock. You save an hour, and give up control over what can happen.',
      },
      {
        id: 'D',
        text: 'Generate one tool for each warehouse endpoint from the API description, so that the agent has every option.',
        correct: false,
        why: 'The agent needs one thing: a stock level. The other definitions cost tokens on each call and add chances to choose wrongly.',
      },
    ],
  },
  q2: {
    prompt:
      'Review this tool. Name: `search`. Description: “Searches documents.” Inputs: `q` (text), `type` (text), `opts` (object). It returns up to 500 results as JSON, each with a UUID, an internal type code, a relevance score, and the full text. When nothing matches, it returns an empty list. When the search service is down, it also returns an empty list. Say what will go wrong in practice, and redesign it.',
    modelAnswer: `**What will go wrong.**

1. **The name and description do not help the choice.** The agent has other ways to search. Nothing says which documents these are, or when to use this tool.
2. **The inputs are guesses.** \`type\` is free text, so the agent will try “PDF”, “policy” and “doc”. \`opts\` says nothing at all.
3. **The result floods the window.** 500 full texts can fill it in one call.
4. **The result is hard to use.** A UUID and an internal code mean nothing to the reader, and the title, which would help, is missing.
5. **Failure looks like “nothing found”.** This is the most serious one. When the service is down, the agent will tell somebody that no such policy exists.

**The redesign.**

- **Name:** \`policies_search\`.
- **Description:** “Search the company’s current personnel and travel policies. Use it for questions about rules and allowances. For a person’s own data, such as remaining holiday, use \`hr_get_employee\`. Returns short extracts; use \`policies_read\` for the full text.”
- **Inputs:**
  - \`query\`: the topic in a few words, for example “parental leave length”.
  - \`area\`: one of \`leave\`, \`travel\`, \`expenses\`, \`conduct\`. Optional.
  - \`limit\`: 5 by default, 20 at most, checked in code.
- **Result:** for each match, the title, the area, the date it took effect, an extract of two or three sentences, and a short reference for \`policies_read\`. On top: “Showing 5 of 23. Add an area to narrow the search.”
- **Nothing found:** “No policy matches ‘sabbatical’. Areas searched: all. Try a broader term.”
- **Service down:** an error, marked as one: “Policy search is unavailable. Do not conclude that the policy does not exist. Try again later, or tell the user.”

**Why two tools.** Search answers “which one?”, and read answers “what does it say?”. Splitting them keeps the first result small, and the agent loads one full text instead of 500.

**How I would check it.** Thirty real questions, with the policy that answers each one. I measure whether the right policy was opened, how many calls it took, and how many tokens. I include questions with no answer, and a run with the service switched off.`,
    rubric: [
      {
        id: 'empty-vs-down',
        criterion:
          'Finds that a failure looks the same as no results, explains the harm, and separates them.',
        points: 2,
      },
      {
        id: 'volume',
        criterion: 'Limits the size of the result, and says how to get more.',
        points: 2,
      },
      {
        id: 'description',
        criterion: 'Writes a name and description that say when to use the tool, and when not to.',
        points: 2,
      },
      {
        id: 'inputs',
        criterion: 'Replaces vague inputs with named, limited ones that are checked in code.',
        points: 2,
      },
      {
        id: 'readable',
        criterion:
          'Returns readable fields such as title and date, instead of internal codes only.',
        points: 1,
      },
      {
        id: 'test',
        criterion: 'Tests the tool with a model on real questions, including failure cases.',
        points: 1,
      },
    ],
  },
  q3: {
    prompt:
      'A company of 300 engineers uses three AI applications: a coding agent, a chat assistant and an incident agent. All three need the ticket system, the deployment system and the internal documentation. Some engineers have also begun to install third-party MCP servers found online. Design the tool strategy: what you build, where it runs, how access is controlled, and what the rules are for third-party servers.',
    modelAnswer: `**Shared systems go behind MCP.** Three applications and three systems would be nine integrations, and more with each new application. A server for each system is built once. Each server belongs to the team that owns the system, because that team knows when it changes.

**Few tools, built around tasks.**

- **Tickets:** find, read, comment, and create. No “delete”.
- **Deployments:** status, recent changes, compare two versions, and *request* a rollback. The request creates an approval; it does not roll anything back.
- **Documentation:** search and read.

That is about ten tools. Each application loads only the ones it needs: the chat assistant does not get deployments.

**Where they run.** As remote services inside the company network, over HTTP. One place to update, log and switch off. A local process on 300 laptops would mean 300 versions.

**Access.**

- Each person signs in, and the server acts with **that person’s** rights. An agent can never see a ticket that its user cannot see.
- The incident agent runs with nobody present, so it has its own identity, with read access to all three systems and permission to comment on tickets.
- The server checks every call. It does not rely on the application having checked.
- Each server accepts only tokens issued for it, and never passes a user’s token to another service.
- Every call is logged: who, which application, which tool, the arguments and the result.

**Third-party servers.** Installing one runs a stranger’s code with an engineer’s access, and puts their text into the model’s context. So:

1. An approved list. Each entry has an owner, a pinned version and a reason.
2. To join the list: read the code or trust the publisher for a stated reason, check what it can reach, and run it in a sandbox with only the credentials it needs.
3. An update is reviewed like any dependency, including changes to tool descriptions, because the model reads those as instructions.
4. The applications’ managed settings block everything that is not on the list. A written rule alone will not hold.
5. A quick route for requests. If approval takes a month, people will go around it.

**Quality.** Each server has a set of real tasks that run with a model on every change. I watch three numbers: calls for each finished task, the share of errors, and tools that are never used. Unused tools are removed.

**When I would not use MCP.** A tool that only the incident agent needs stays a function inside it.

**Trade-off.** Central servers are something to run, and an outage affects all three applications. In return there is one place for permissions, logs and fixes. I would start with documentation, since it only reads, and learn from it before connecting deployments.`,
    rubric: [
      {
        id: 'mcp-reason',
        criterion: 'Justifies MCP by reuse across the three applications, not by fashion.',
        points: 2,
      },
      {
        id: 'task-tools',
        criterion:
          'Defines few tools built around tasks, and keeps dangerous actions out or behind an approval.',
        points: 2,
      },
      {
        id: 'identity',
        criterion:
          'Acts with each user’s own rights, checks in the server, and does not pass tokens along.',
        points: 2,
      },
      {
        id: 'third-party',
        criterion:
          'Treats third-party servers as code: an approved list, pinned versions, a sandbox and reviewed updates.',
        points: 2,
      },
      {
        id: 'enforce',
        criterion: 'Enforces the list with settings, and offers a quick route for requests.',
        points: 1,
      },
      {
        id: 'measure',
        criterion: 'Tests tools with a model, and removes those that are not used.',
        points: 1,
      },
    ],
  },
} satisfies Quiz;
