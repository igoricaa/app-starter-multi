---
name: research
description: Investigate a question against high-trust primary sources and return a cited answer. Use when the user wants a topic researched, docs or API facts gathered, or reading legwork delegated to a background agent.
---

Delegate a **background research run** as a T3 child while the main agent continues other work, using the research model and effort in `AGENTS.md` → Routing, with web search, unless the caller specifies otherwise:

```
delegate_task {
  task: "<the brief below, filled in>",
  target: { /* Research model and effort from AGENTS.md → Routing */ },
  mode: "async", isolation: "shared", role: "research",
  title: "APP-12 research", clientRequestId: "app-12-research-1"
}
```

**The brief:**

```
Answer one question: <the question>. It feeds this decision: <the decision>. Already known: <facts>.
- Use primary sources: official docs, source code, specs, first-party APIs. Follow every claim back to the source that owns it.
- Use live search. If web search is unavailable, return exactly SEARCH_UNAVAILABLE.
- Cite every claim with its URL or `file:line`. A claim without a source is not a finding.
- Give an answer, never a decision.
- Write nothing, commit nothing, contact no one.
Return one Markdown report: the short answer first; then numbered findings, each with its source and a confidence (high, medium, low); then what you could not verify.
```

- A question about the repo itself goes to the repo-questions helper in `AGENTS.md` → Routing instead.
- **Many similar items:** 8–10 per child, 4–6 children at once, never one child per item. In the brief, "Write nothing" becomes "Write only to `<a file outside the repo>`", and "Return one Markdown report" becomes "Write one Markdown report there, and reply with its path and at most 80 lines"; the rest stays.
- **The main agent gives the answer,** with its sources, as a comment on the issue that asked for it, or in chat when there is none. The report itself is saved only when the owner says so, as a Linear document, never into the worktree.
