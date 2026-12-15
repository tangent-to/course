// ---
// title: 02 - Working with an AI agent
// id: course-02-ai-agents
// ---

// %% [markdown]
// # Working with an AI agent
//
// By the end of this chapter, you'll be able to
//
// - tell an assistant that answers in a chat from an agent that works on your files
// - say what you send, and to whom, when you ask a question
// - test code you didn't write, with cases chosen to break it
//
// The introduction set a rule, **delegate only what you're able to critique**. Chapter 1 taught you to read code. This chapter puts an AI next to you, and spends most of its time on the critique.

// %% [markdown]
// ## Assistants and agents
//
// An **assistant** answers in a conversation. You ask a question, it answers with text and code, and you decide what goes into your notebook. An **agent** works on your files. It reads the notebook, edits it, and, if you allow it, runs commands on your computer. Both rely on a **language model**, a program trained on a large body of text to produce the most plausible continuation of what it's given.
//
// Plausible code is often correct code. When it isn't, the error looks as plausible as the rest, the code runs, nothing tells you it's wrong. Testing is not longer an option.

// %% [markdown]
// ## What you send, and to whom
//
// Unless you run it on your own computer, the model runs on a company's servers. Your question travels there, with whatever the tool adds to it.
//
// - With each question, the assistant of tangent/note sends the code and text of every cell, and the first 500 characters of each cell's output. If a cell displays rows of your data, those rows are sent.
// - An agent can read every file of the folder you open it in. Including data files.
//
// Before you work on confidential data, such as medical records, personal information or data shared under an agreement, read the provider's terms on what it keeps and what it trains on. Or run a model on your own computer.
//
// Most services ask for an **API key**, a long string of characters that identifies you and is billed to your account. Treat it like a password. Never write it in a notebook cell, because notebooks are made to be shared and bots scan public repositories for keys. tangent/note keeps the key in the browser tab, and forgets it when you close the tab unless you ask it to remember.

// %% [markdown]
// ## A model on your computer, or in the cloud
//
// The assistant of tangent/note uses models served by [Ollama](https://ollama.com), and you choose where the model runs.
//
// - **On your computer.** It's free, you need no account and no API key, and your data stay with you. But a model that runs on a laptop is smaller, slower and makes more mistakes than the models served in the cloud.
// - **On Ollama Cloud.** The models are larger, but you need an account and an API key, and you pay for what you use. Ollama [states](https://docs.ollama.com/cloud/faq) that it doesn't store your prompts and doesn't train on them. Its servers are mainly in the United States, whoever made the model.
//
// The models tangent/note suggests come from Mistral AI, a French company. The steps to set up either option are in [the documentation of tangent/note](https://github.com/tangent-to/note/blob/main/AI.md).

// %% [markdown]
// ## An agent on your notebook files
//
// The assistant of tangent/note sees one notebook. An agent sees a whole folder, with your notebooks, your data and your notes. To let an agent work on a notebook while you run it, the notebook has to be a file on your disk, and tangent/note has to follow that file. The command `note serve` does exactly that. You ask the agent for a change, it edits the file, and the open tab shows the new cells.
//
// Several agents work this way. Claude Code runs in a terminal, Zed is a code editor with an agent panel, and Visual Studio Code has the agent mode of GitHub Copilot. [The documentation of tangent/note](https://github.com/tangent-to/note/blob/main/AI.md) explains how to install them. Whichever you use, start in the mode where the agent asks before each edit, because reading what it proposes before it acts is the best way to learn what it does.
//
// The agent writes the notebook, but it doesn't see the outputs. The cells run in your browser, and only you see the table, the error message or the chart. Run the cells it wrote, read the results, and tell it what you see, for example "cell 4 raises `unexpected token: ':'`" or "the mean is 300, but the weights are all under 50". The more precise your report, the better its correction.

// %% [markdown]
// ## Working habits
//
// - **Ask for small steps.** A cell you can read in a minute is a cell you can check. Fifty lines written at once are fifty lines you'll accept without reading.
// - **Ask why.** "Why does `sort` need an argument here?" The answer teaches you something, and an agent that can't justify a line has given you a reason to look at it twice.
// - **Keep the history.** With `note serve`, your notebooks are files. Put the folder under git, and each change made by an agent becomes a difference you can read, keep or undo.
// - **Give it the documentation.** Models learn the functions of a package from what was published before they were trained. The `llms.txt` file of a package describes the version you use.
// - **You sign the analysis.** An assistant isn't an author, as the introduction said. When a reviewer asks why you chose a model, "the agent chose it" is not an answer.

// %% [markdown]
// ## Exercises
//
// 1. Ask an assistant for a function that returns the standard deviation of an array of numbers. Does it divide by the number of values, *n*, or by *n* − 1? Compare its result with `ds.core.math.sd`, and read the documentation of `ds.core.math.sd` to find out which one it uses.
// 2. Ask an assistant for a function that returns the mean of an array that may contain missing values. Test it with the method of this chapter, including the array `[6, 1, 7, 4, 9, null, 1]` of Chapter 1.
// 3. Write a corrected `median`, which doesn't change the array it's given, and test it with the method of this chapter.