// ---
// title: 00 - Introduction
// id: course-00-introduction
// ---

// %% [markdown]
// # Introduction
//
// This course teaches you to analyse data and to build models with JavaScript.
//
// ## JavaScript for data science: but... why?
//
// The first version of this course was based on [R](https://github.com/essicolo/ecologie-mathematique-R), and still teached as a graduate course at Laval University. For years, I've been developping scientific computing packages of the [tangent suite](https://github.com/tangent-to). Why?
//
// - **Getting started is fast.** Your browser already runs JavaScript. Each chapter opens from a link in [tangent/note](https://note.tangent.to), a notebook that runs in the browser, and loads the packages it needs. The analyses can also be run on [Observable](https://observablehq.com). There's nothing to install.
// - **Sharing is easy.** An analysis started on a Mac continues on Linux (even on Windows) without changing the code or reinstalling anything. In a scientific paper, I can link to the notebook that holds the data and the code behind the figures and tables. A reviewer, and later any reader, opens the link and reproduces the results on the spot. A model fitted with `tangent/ds` or `tangent/nn` can also be published as a web application on a static website, without any server cost. The model can even come from Python: in Chapter 11, we load into `tangent/nn` the weights of a neural network trained with PyTorch.
//
// ## Why not Python, or R?
//
// Python and R are excellent languages for scientific computing, and they offer far more packages than JavaScript. It would be a mistake to treat these languages as rivals. They express things in similar ways and borrow from one another: learning to work with one is learning to work with the others. Anyways, data scientists tend to work with more than one language.
//
// ## Why not Matlab or SAS?
//
// Seriously?
//
// ## Who this course is for
//
// This course introduces anyone who works with data analysis and modelling in their own field, whether to support their research or to give them a toolkit for their professional life. More specifically, you'll discover tools that let you get a grip on your data, bring out the information they hold, and build models. Most of the course is inspired by life and earth sciences, but it really applies to the whole field of data science.
//
// The goal of this course isn't to train you in mathematics, but to help you use them. In that sense, it's a driving course, not a course in mechanics. You'll still do a little mechanics, to better understand how the machine reacts, though.
//
// Knowing some programming and statistics will help you a lot, but you don't need either. Whatever your background, you'll need to work on your own. I'll point you to resources and references, but I strongly suggest that you build your own note stack (on Notion, Obsidian, Zettlr, etc.), suited to your needs and to the way you understand things.
//
// ## Free software
//
// All the tools used in this course are free software.
//
// > "Free software" means software that respects users' freedom and community. Roughly, it means that the users have the freedom to run, copy, distribute, study, change and improve the software. Thus, "free software" is a matter of liberty, not price. To understand the concept, you should think of "free" as in "free speech," not as in "free beer". [GNU Project](https://www.gnu.org/philosophy/free-sw.html)
//
// So: open source code, often community development, and no fees. Free software lets you carry your tools with you, from one employer to the next, at the office or at home, without worrying about buying costly licences.
//
// Errors in the code of community software are still possible. These risks are the same as with proprietary software. For scientists, an error can lead to a study being retracted, and even to ill-advised public policies. For engineers, the consequences could be dramatic. But remember that in every circumstance, **as a professional, you're responsible for the tools you use: you must make sure that a piece of software is of good quality, whether it's proprietary or open source**.
//
// ## And the AI assistants?
//
// The same goes for code written by an AI assistant. An assistant can write in a few seconds the code you would have spent an hour writing, and you'd be wrong to deprive yourself of it. But an assistant isn't responsible for an analysis: you are. Scientific journals already draw that line, and the International Committee of Medical Journal Editors [recommends](https://www.icmje.org/recommendations/browse/artificial-intelligence/ai-use-by-authors.html) that AI tools not be listed as authors.
//
// My rule is simple: **delegate only what you're able to critique**. You don't have to remember how to write every instruction in JavaScript. You do have to understand what the code does to your data, and be able to say whether the result makes sense. That's why this course spends more time on the *why* than on the *how*. Chapter 2 shows what an assistant or an agent does with your notebook, and how to check what it writes.
//
// ## Contents of the course
//
// I favour an intuitive approach over mathematical developments. We'll cover inferential, predictive and mechanistic analysis and modelling. I like to think of these as four roles the analyst can play:
//
// - the **detective** asks what happened, and how sure we can be;
// - the **explorer** looks for structures in the data;
// - the **oracle** predicts what comes next;
// - the **mechanic** writes down how a system works, and simulates it.
//
// Chapters 1 to 4 give you the tools. The detective works in Chapters 5 to 7, the explorer in Chapters 8 to 10, the oracle in Chapters 11 and 12, and the mechanic in Chapter 13.
//
// **Chapter 1, Reading code and notebooks.** What is JavaScript? How do we approach it, and how do we check code written by someone else, or by an assistant?
//
// **Chapter 2, Working with an AI agent.** An agent can write the code of an analysis in a few seconds. How do we set one up to work on a notebook, what does it send and where, and how do we check what it wrote?
//
// **Chapter 3, Tables.** Tables hold information in a format ready for analysis. How do we load them, filter them and summarize them?
//
// **Chapter 4, Visualization.** How do we present the information in a long table at a glance?
//
// **Chapter 5, Statistics.** It's bold to devote a single chapter to such a vast subject. We'll stick to the essentials, to give you the tools to go deeper.
//
// **Chapter 6, Bayesian analysis.** A brief introduction for anyone interested in Bayesian analysis.
//
// **Chapter 7, Structural equation models.** The age of a shrubland influences how severely it burns, and the severity of the fire influences how much vegetation grows back. How do we test such a diagram of causes against the data?
//
// **Chapters 8 and 9, Clustering and ordination.** Observations differ, but in what ways are they similar, and in what ways do they differ? Clustering and ordination are the tools of choice to answer these questions.
//
// **Chapter 10, Outliers and missing values.** An outlier stands out from the rest, for one reason or another. How do we detect them systematically? And what do we do when a value is missing? Can we impute it? How?
//
// **Chapter 11, Machine learning.** The applications of artificial intelligence are limited only by your imagination. Still, you have to use it... intelligently.
//
// **Chapter 12, Generalized additive models.** When a straight line isn't enough, curves can follow the data while remaining easy to interpret.
//
// **Chapter 13, Mechanistic modelling.** Models are simplified mock-ups. How do we build them with differential equations, for a population that grows, a population that is harvested, and predators and their prey? The chapter opens with a game, Conway's game of life.
//
// Chapters 1 to 3 are the foundations. The others can be read one at a time, although they follow a logical sequence.
//
// ## Contributing
//
// I welcome comments and suggestions. To contribute directly, go to the [course repository on GitHub](https://github.com/tangent-to/course) and open an *issue* to discuss it.
//
// The text of this course is distributed under the [Creative Commons BY-NC-SA 4.0 licence](https://creativecommons.org/licenses/by-nc-sa/4.0/): you may share and adapt it for non-commercial purposes, with credit, under the same licence. The code in the notebooks is under the MIT licence.

// %% [javascript]