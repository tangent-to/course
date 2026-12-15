# Data analysis and modeling with tangent

This course is for anyone who wants to analyse data or understand how someone else arrived at a result. You can start without any experience in programming or statistics.

I adapted these notes from my [course on mathematical ecology in R](https://github.com/essicolo/ecologie-mathematique-R). I've kept several examples from agriculture and ecology. We'll also look at house prices, fuel economy and the price of diamonds.

The [introduction](https://note.tangent.to/gh/tangent-to/course/notebooks/00-introduction.js) explains why I chose JavaScript for this version of the course.

## Chapters

Each chapter opens in [tangent/note](https://note.tangent.to). You can read the code, modify it and repeat the calculations in your browser using the [tangent packages](https://github.com/tangent-to).

| | Chapter | Package | State |
|---|---|---|---|
| 0 | [Introduction](https://note.tangent.to/gh/tangent-to/course/notebooks/00-introduction.js) | | draft |
| | **Tools** | | |
| 1 | [Reading code and notebooks](https://note.tangent.to/gh/tangent-to/course/notebooks/01-reading-code.js) | `ds` | draft |
| 2 | [Working with an AI agent](https://note.tangent.to/gh/tangent-to/course/notebooks/02-ai-agents.js) | | draft |
| 3 | [Tables](https://note.tangent.to/gh/tangent-to/course/notebooks/03-tables.js) | Arquero | draft |
| 4 | [Visualization](https://note.tangent.to/gh/tangent-to/course/notebooks/04-visualization.js) | Plot, D3 | draft |
| | **Detective: what happened?** | | |
| 5 | [Statistics](https://note.tangent.to/gh/tangent-to/course/notebooks/05-statistics.js) | `ds.stats` | draft |
| 6 | [Bayesian analysis](https://note.tangent.to/gh/tangent-to/course/notebooks/06-bayesian.js) | `mc` | draft |
| 7 | [Structural equation models](https://note.tangent.to/gh/tangent-to/course/notebooks/07-sem.js) | `sem` | draft |
| | **Explorer: what patterns do we find in the data?** | | |
| 8 | [Association and clustering](https://note.tangent.to/gh/tangent-to/course/notebooks/08-clustering.js) | `ds.ml` | draft |
| 9 | [Ordination](https://note.tangent.to/gh/tangent-to/course/notebooks/09-ordination.js) | `ds.mva` | draft |
| 10 | [Outliers and missing values](https://note.tangent.to/gh/tangent-to/course/notebooks/10-outliers-imputation.js) | `ds.ml` | draft |
| | **Oracle: what will happen?** | | |
| 11 | [Machine learning](https://note.tangent.to/gh/tangent-to/course/notebooks/11-machine-learning.js) | `ds.ml`, `nn` | draft |
| 12 | [Generalized additive models](https://note.tangent.to/gh/tangent-to/course/notebooks/12-gam.js) | `ds.ml` | draft |
| | **Mechanic: how does it work?** | | |
| 13 | [Mechanistic modelling](https://note.tangent.to/gh/tangent-to/course/notebooks/13-mech.js) | `ode` | draft |

## Working through the examples

If you're new to JavaScript, I suggest you read Chapters 1 to 3 together. They cover how to read a notebook, how to check what an AI agent writes for you, and how to import a table and select the observations to include in a calculation.

If you're already familiar with the methods, you can work through the chapters independently. Each notebook loads its own data and packages.

## Working on the course

The notebooks in `notebooks/` are the source. They are plain `.js` files in the [tangent/note format](https://github.com/tangent-to/note/blob/main/NOTEBOOK_FORMAT.md).

```sh
npm install
npm run check          # runs every code cell of every notebook in Node
npm run check 04 07    # only the notebooks whose name contains 04 or 07
```

`npm run check` installs nothing from the notebooks: it uses the versions in `package.json` and fails if a notebook pins a different one. It tells you that the cells run, not that the figures look right.

```sh
SHOW=1 npm run check 04   # also prints what each cell displays
npm run prose             # checks the prose of every notebook
npm run prose 04
```

Use `SHOW=1` to compare the results with the text. The notebooks seed their random draws, so a change in a result means a change in the code or in a package. `npm run prose` checks sentence and paragraph length, wording, headings and the size of code cells. It can't tell you whether the explanation makes sense.

A notebook opened from a GitHub link has no folder of its own, so `FileAttachment` does not work there. Load data by URL. The course's own files sit in `data/` and load from jsDelivr, `https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/<file>`, which serves them once the repository is published. `npm run check` reads those URLs from the working copy instead.

`data/penguins-torch.json`, the PyTorch network of Chapter 11, comes from `scripts/train-penguins-torch.py` (Python with torch and numpy).

`data/keeley.csv` (Chapter 7) is exported from the R package [piecewiseSEM](https://cran.r-project.org/package=piecewiseSEM), after Grace and Keeley (2006), and `data/holzinger.csv` (Chapter 7) from [lavaan](https://cran.r-project.org/package=lavaan). `data/varespec.csv` (Chapter 9) is exported from the R package [vegan](https://cran.r-project.org/package=vegan), and `data/doubs.csv` (Chapter 9) from the `doubs` data set of the R package [ade4](https://cran.r-project.org/package=ade4), after Verneaux (1973).

`legacy/observable/` holds the Observable exports the first seven chapters were converted from, and `scripts/convert-observable.mjs` the conversion.

## License

Text: [CC BY-NC-SA 4.0](LICENSE). Code cells and scripts: [MIT](LICENSE-CODE).
