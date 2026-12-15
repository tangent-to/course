// ---
// title: 07 - Structural equation models
// id: course-07-sem
// ---


// %% [markdown]
// # Structural equation models
//
// By the end of this chapter, you'll be able to:
//
// - describe a structural equation model as a set of regressions written from a causal hypothesis
// - write a model in the lavaan syntax and fit it with `sem`
// - read the $\chi^2$ test and the fit indices of a model, and compare two models
// - measure a latent variable with several indicators, in a confirmatory factor analysis
// - explain why a model that fits the data doesn't prove its arrows
//
// In Chapter 5, a model had one response variable, and we were reminded that a correlation isn't a causal link. In ecology, a variable is often the response of one process and the cause of another. The age of a shrubland influences how severely it burns, and the severity of the fire influences how much vegetation grows back. **Structural equation modelling** (SEM) writes these relations as a diagram of arrows, then fits all the regressions of the diagram at once ([Grace, 2006](https://doi.org/10.1017/CBO9780511617799)).
//
// We play the detective from the introduction. The diagram is a hypothesis about causes, written before looking at the data. The software estimates the strength of each arrow and tests whether the data contradict the diagram as a whole. It doesn't find the arrows for you, and a diagram that fits the data isn't proven.
//
// > **Information: delegate only what you're able to critique.** An assistant writes the syntax of a model in a few seconds. Only someone who knows how shrublands burn can say whether an arrow from the age of a stand to the severity of a fire belongs in the diagram, and in which direction. If you can't defend each arrow, the test evaluates a hypothesis that nobody holds.
//
// We'll use the module [`sem`](https://github.com/tangent-to/sem) to fit the models, Arquero to load the tables and Plot for the figures.

// %% [javascript]
import { sem } from '@tangent.to/sem@0.3.1';
import * as aq from 'arquero@8.0.3';
import * as Plot from '@observablehq/plot@0.6.19';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [markdown]
// ## Diagrams and syntax
//
// A structural equation model is usually drawn before it's written. By convention:
//
// - a rectangle is an observed variable, a column of the table;
// - an ellipse is a latent variable, which isn't measured directly (we'll come back to it at the end of the chapter);
// - a single-headed arrow is a regression: the variable at the tail is hypothesized to cause a change in the variable at the head;
// - a double-headed arrow is a covariance that the model doesn't explain.
//
// A variable that receives no arrow is **exogenous**: the model takes its variation as given. A variable that receives at least one arrow is **endogenous**, and the model explains part of its variation.
//
// `sem` reads the syntax of lavaan, the R package for structural equation modelling ([Rosseel, 2012](https://doi.org/10.18637/jss.v048.i02)). Each line of the model is one statement:
//
// - `y ~ x1 + x2` is a regression of `y` on `x1` and `x2`, as in the formulas of Chapter 5;
// - `f =~ a + b + c` defines the latent variable `f`, measured by `a`, `b` and `c`;
// - `a ~~ b` is a covariance between `a` and `b`.
//
// ## Path analysis: fire in Californian shrublands
//
// In 1993, extensive wildfires burned the shrublands of California. [Grace and Keeley (2006)](https://doi.org/10.1890/1051-0761(2006)016[0503:ASEMAO]2.0.CO;2) set up 90 plots of 1,000 m² in the burned areas, and followed the vegetation for five years. They observed that older stands burned more severely, and that severe fires were followed by a low recovery of the plant cover and a low richness ([abstract](https://pubs.usgs.gov/publication/1008266)). The table, distributed with the R package [piecewiseSEM](https://cran.r-project.org/package=piecewiseSEM), holds one row per plot. We'll use six of its columns: the age of the stand before the fire (`age`, in years), the severity of the fire (`firesev`), the plant cover (`cover`), the number of plant species (`rich`), the heterogeneity of the plot (`hetero`) and an index of abiotic favourability (`abiotic`).

// %% [javascript]
const keeleyUrl = "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/keeley.csv";
const keeley = aq.fromCSV(await fetch(keeleyUrl).then((r) => r.text())).objects();
({ plots: keeley.length, first: keeley[0] })

// %% [markdown]
// The folded cell below defines two functions. `standardize` converts the estimates of a fitted model into standardized coefficients, expressed in standard deviations, which allows comparing arrows between variables measured in different units. `diagram` draws a model: observed variables in rectangles, latent variables in circles, regressions as arrows and covariances as curved double-headed arrows.

// %% [javascript] #collapse-cell
// Standardized estimates, computed from the variances implied by the model.
const standardize = (fit) => {
  const sd = (v) => {
    const i = fit.observed.indexOf(v);
    if (i >= 0) return Math.sqrt(fit.Sigma[i][i]);
    return Math.sqrt(fit.estimates.find((e) => e.op === "~~" && e.lhs === v && e.rhs === v).est);
  };
  return fit.estimates
    .filter((e) => e.op !== "~~" || e.lhs !== e.rhs)
    .map((e) => {
      const std =
        e.op === "~" ? (e.est * sd(e.rhs)) / sd(e.lhs)
        : e.op === "=~" ? (e.est * sd(e.lhs)) / sd(e.rhs)
        : e.est / (sd(e.lhs) * sd(e.rhs));
      return { lhs: e.lhs, op: e.op, rhs: e.rhs, est: e.est, std, pvalue: e.pvalue };
    });
};

// Path diagram. Each node has an id, a position (x, y) in pixels and, for a
// latent variable, latent: true. Each edge goes from one node to another, with
// a label; a covariance has type: "cov" and a bend, in pixels.
const diagram = ({ nodes, edges, width = 640, height = 260, title }) => {
  const at = new Map(nodes.map((d) => [d.id, d]));
  const box = (d) => (d.latent ? { r: 32 } : { w: d.w ?? 42, h: 15 });
  // Where the segment from a towards p leaves the shape of a, plus a small gap.
  const exit = (a, p, gap = 4) => {
    const dx = p[0] - a.x, dy = p[1] - a.y, len = Math.hypot(dx, dy);
    const b = box(a);
    const s = b.r ? b.r / len : Math.min(b.w / Math.abs(dx || 1e-9), b.h / Math.abs(dy || 1e-9));
    return [a.x + dx * s + (dx / len) * gap, a.y + dy * s + (dy / len) * gap];
  };
  const lines = [], labels = [];
  edges.forEach((e, k) => {
    const a = at.get(e.from), b = at.get(e.to);
    if (e.type === "cov") {
      // Quadratic curve bent to the side of the segment.
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      const c = [mx + ((b.y - a.y) / len) * e.bend, my - ((b.x - a.x) / len) * e.bend];
      const p0 = exit(a, c), p2 = exit(b, c);
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const u = 1 - t;
        lines.push({ k, x: u * u * p0[0] + 2 * u * t * c[0] + t * t * p2[0], y: u * u * p0[1] + 2 * u * t * c[1] + t * t * p2[1], cov: true });
      }
      labels.push({ x: 0.25 * p0[0] + 0.5 * c[0] + 0.25 * p2[0], y: 0.25 * p0[1] + 0.5 * c[1] + 0.25 * p2[1], text: e.label });
    } else {
      const p0 = exit(a, [b.x, b.y]), p1 = exit(b, [a.x, a.y]);
      lines.push({ k, x: p0[0], y: p0[1], cov: false }, { k, x: p1[0], y: p1[1], cov: false });
      const f = e.at ?? 0.5;
      labels.push({ x: p0[0] + (p1[0] - p0[0]) * f, y: p0[1] + (p1[1] - p0[1]) * f, text: e.label });
    }
  });
  const observed = nodes.filter((d) => !d.latent), latent = nodes.filter((d) => d.latent);
  return Plot.plot({
    width, height, title, margin: 0,
    x: { domain: [0, width], axis: null },
    y: { domain: [height, 0], axis: null },
    marks: [
      Plot.line(lines.filter((d) => !d.cov), { x: "x", y: "y", z: "k", markerEnd: "arrow", strokeWidth: 1.2 }),
      Plot.line(lines.filter((d) => d.cov), { x: "x", y: "y", z: "k", markerStart: "arrow-reverse", markerEnd: "arrow", strokeWidth: 1.2 }),
      Plot.rect(observed, { x1: (d) => d.x - box(d).w, x2: (d) => d.x + box(d).w, y1: (d) => d.y - 15, y2: (d) => d.y + 15, fill: "white", stroke: "currentColor" }),
      Plot.dot(latent, { x: "x", y: "y", r: 32, fill: "white", stroke: "currentColor" }),
      Plot.text(nodes, { x: "x", y: "y", text: "id", fontSize: 12 }),
      // A white box behind each estimate, so that the arrows don't cross it.
      Plot.rect(labels, { x1: (d) => d.x - 3.3 * d.text.length - 3, x2: (d) => d.x + 3.3 * d.text.length + 3, y1: (d) => d.y - 8, y2: (d) => d.y + 8, fill: "white" }),
      Plot.text(labels, { x: "x", y: "y", text: "text", fontSize: 11 })
    ]
  });
};
const label = (std, lhs, op, rhs) => {
  const text = std.find((e) => e.lhs === lhs && e.op === op && e.rhs === rhs).std.toFixed(2);
  // A typographic minus sign, and none in front of a value that rounds to zero.
  return Number(text) === 0 ? text.replace("-", "") : text.replace("-", "−");
};

// %% [markdown]
// ### A first model: full mediation
//
// Older stands have accumulated more fuel, so they should burn more severely ([Lefcheck, *Structural Equation Modeling in R for Ecology and Evolution*](https://jslefche.github.io/sem_book/global-estimation.html)). A more severe fire should then leave a lower plant cover, as Grace and Keeley (2006) observed. This is the diagram $age \rightarrow firesev \rightarrow cover$. It has no arrow from the age to the cover: the hypothesis is that the age acts on the cover *only* through the severity of the fire. This is called a full mediation.

// %% [javascript]
const mediation = sem(`
  firesev ~ age
  cover ~ firesev
`, { data: keeley });
mediation.summary()

// %% [markdown]
// The table of estimates holds the two arrows and three variances. Each additional year of age increases the severity of the fire by 0.060, and each unit of severity decreases the cover by 0.084. Both arrows have *p*-values below 0.001. The variance of `age` (156) is that of an exogenous variable, and the variances of `firesev` (2.14) and `cover` (0.081) are residual variances, the part of their variation that the arrows don't explain.
//
// These coefficients depend on the units of each variable. The standardized coefficients express each arrow in standard deviations.

// %% [javascript]
standardize(mediation)

// %% [markdown]
// One standard deviation of age increases the severity by 0.45 standard deviations, and one standard deviation of severity decreases the cover by 0.44 standard deviations. The effect of the age on the cover that goes through the severity is the product of the two arrows, $0.454 \times (-0.437) = -0.198$.
//
// ### How the data test a model
//
// With three observed variables, the data hold six numbers: three variances and three covariances, gathered in the covariance matrix $S$. The model reproduces these six numbers from its five parameters (the two arrows and the three variances): this is the implied covariance matrix, $\Sigma$. The fit adjusts the parameters until $\Sigma$ is as close as possible to $S$ (by maximum likelihood). The difference between the number of variances and covariances and the number of parameters, here $6 - 5 = 1$, is the number of **degrees of freedom**.
//
// With one degree of freedom, the model makes one claim that the data could contradict. Here, it's the correlation between the age and the cover. The diagram implies that it equals the effect through the severity, −0.198. The correlation observed in the 90 plots is −0.350.

// %% [javascript]
const correlation = (M, a, b, names) => {
  const i = names.indexOf(a), j = names.indexOf(b);
  return M[i][j] / Math.sqrt(M[i][i] * M[j][j]);
};
({
  observed: correlation(mediation.S, "age", "cover", mediation.observed),
  implied: correlation(mediation.Sigma, "age", "cover", mediation.observed)
})

// %% [markdown]
// The $\chi^2$ test asks whether a gap this large between $S$ and $\Sigma$ could come from sampling alone, if the model were right. Its null hypothesis is that the model is right: a small *p*-value rejects the model, and a large one only fails to reject it. Here, $\chi^2 = 3.30$ with one degree of freedom, and $p = 0.069$. At the 5% threshold, the data don't reject the full mediation.
//
// The summary also reports **fit indices**. The comparative fit index (CFI) and the Tucker-Lewis index (TLI) compare the model with a baseline model in which the variables are unrelated: values close to 1 mean a good fit. The root mean square error of approximation (RMSEA) and the standardized root mean square residual (SRMR) measure the gap between the model and the data: 0 is a perfect fit. [Hu and Bentler (1999)](https://doi.org/10.1080/10705519909540118) proposed cutoffs that are widely used: a CFI and a TLI close to 0.95 or more, an RMSEA close to 0.06 or less, and an SRMR close to 0.08 or less.
//
// Here, the SRMR (0.062) passes, the CFI (0.943) is close, and the TLI (0.828) and the RMSEA (0.160) fail. The RMSEA is calculated as
//
// $$
// RMSEA = \sqrt{\frac{\max(\chi^2 - df, 0)}{df \times (N - 1)}} = \sqrt{\frac{3.30 - 1}{1 \times 89}} = 0.16.
// $$
//
// With one degree of freedom and 90 plots, the test and the indices all rest on the same single number, the gap between −0.198 and −0.350. They don't add evidence to one another.
//
// ### A second model: partial mediation
//
// Could older stands have less cover after the fire for another reason than the severity of the fire? Let's add an arrow from the age to the cover. The diagram then has a direct path, $age \rightarrow cover$, and an indirect one, $age \rightarrow firesev \rightarrow cover$. This is called a partial mediation.

// %% [javascript]
const partial = sem(`
  firesev ~ age
  cover ~ firesev + age
`, { data: keeley });
partial.summary()

// %% [markdown]
// The direct arrow decreases the cover by 0.0048 per year of age, with $p = 0.067$. The $\chi^2$ is 0, with 0 degrees of freedom, and the CFI and the TLI equal 1. This perfect fit says nothing about the hypothesis. The model has six parameters for six variances and covariances: it's **saturated**, and it reproduces $S$ exactly, whatever the data. A saturated model makes no claim that the data could contradict.
//
// Both models can still be compared, because the full mediation is the partial mediation with the direct arrow set to 0. The difference between their $\chi^2$, $3.30 - 0 = 3.30$, follows a $\chi^2$ distribution with $1 - 0 = 1$ degree of freedom if the direct arrow is 0. It gives $p = 0.069$, the same test as before, since the partial mediation fits perfectly. The Akaike (AIC) and Bayesian (BIC) information criteria can also be compared. Both weigh the fit of a model against its number of parameters, the BIC more heavily, and the lowest value wins.

// %% [javascript]
[
  { model: "full mediation", ...mediation.fit },
  { model: "partial mediation", ...partial.fit }
].map(({ model, chisq, df, aic, bic }) => ({ model, chisq: +chisq.toFixed(2), df, aic, bic }))

// %% [markdown]
// The AIC prefers the partial mediation by 1.3 points (1,071.4 against 1,072.7), and the BIC prefers the full mediation by 1.2 points (1,085.2 against 1,086.4). Neither the test nor the criteria separate the two hypotheses: 90 plots aren't enough to decide whether the age acts directly on the cover. The choice comes back to the ecology. If you can't name a mechanism by which older stands would recover less, other than burning more severely, keep the simpler diagram, and report that the direct arrow wasn't ruled out.

// %% [javascript]
const mediationStd = standardize(mediation), partialStd = standardize(partial);
const fireNodes = [
  { id: "age", x: 70, y: 200 },
  { id: "firesev", x: 160, y: 60 },
  { id: "cover", x: 250, y: 200 }
];
const row = (...charts) => {
  const div = document.createElement("div");
  div.style.display = "flex";
  div.style.flexWrap = "wrap";
  div.style.gap = "1em";
  div.append(...charts);
  return div;
};
row(
  diagram({
    title: "Full mediation", width: 320, height: 240, nodes: fireNodes,
    edges: [
      { from: "age", to: "firesev", label: label(mediationStd, "firesev", "~", "age") },
      { from: "firesev", to: "cover", label: label(mediationStd, "cover", "~", "firesev") }
    ]
  }),
  diagram({
    title: "Partial mediation", width: 320, height: 240, nodes: fireNodes,
    edges: [
      { from: "age", to: "firesev", label: label(partialStd, "firesev", "~", "age") },
      { from: "firesev", to: "cover", label: label(partialStd, "cover", "~", "firesev") },
      { from: "age", to: "cover", label: label(partialStd, "cover", "~", "age") }
    ]
  })
)

// %% [markdown]
// The figure shows the standardized coefficients. In the partial mediation, the effect of the age on the cover splits in two: −0.19 directly, and $0.45 \times (-0.35) = -0.16$ through the severity. Their sum, −0.35, is the correlation observed between the age and the cover. The total effect of one variable on another is the sum of its direct and indirect effects, and it equals the correlation implied by the model: these are the last two of the rules of path coefficients compiled by Grace (2006), presented in [Lefcheck's book](https://jslefche.github.io/sem_book/global-estimation.html). Since the partial mediation is saturated, the implied correlation is the observed one.
//
// ### Arrows in the other direction
//
// The $\chi^2$ test compares covariances, and covariances have no direction. Let's reverse both arrows of the full mediation, as if the cover determined the severity of the fire, which in turn determined the age of the stand.

// %% [javascript]
const reversed = sem(`
  firesev ~ cover
  age ~ firesev
`, { data: keeley });
[mediation, reversed].map((fit) => ({ chisq: fit.fit.chisq, df: fit.fit.df, pvalue: fit.fit.pvalue }))

// %% [markdown]
// The reversed model, which makes no ecological sense (a fire can't change the age the stand had before it burned), fits the data exactly as well as the full mediation. Models that imply the same covariances are called **equivalent models**, and no fit statistic can tell them apart. The direction of the arrows comes from what you know of the system, here the order of events in time, not from the data.
//
// ## When the data contradict the diagram
//
// Let's extend the model to the number of species. The hypothesis: the richness of a plot increases with the plant cover, with the heterogeneity of the plot and with the abiotic conditions, and the age and the severity of the fire act on the richness only through the cover.
//
// > **Watch out: check `converged`.** The variances of the columns range from 0.013 for the heterogeneity to 226 for the richness. Such different scales can keep an optimizer from finding the maximum of the likelihood: before version 0.3.1, `sem` stopped on these data after 5,000 iterations, with estimates slightly off. lavaan warns when variances differ by a factor of more than 1,000. Before reading the estimates, check that `converged` is `true`, as the cell below does.

// %% [javascript]
const richness = sem(`
  firesev ~ age
  cover ~ firesev
  rich ~ cover + hetero + abiotic
`, { data: keeley });
richness.converged

// %% [javascript]
richness.summary()

// %% [markdown]
// The six variables give $6 \times 7 / 2 = 21$ variances and covariances, and the model estimates 14 parameters: 7 degrees of freedom. The $\chi^2$ is 15.6, with $p = 0.029$: the data reject the diagram at the 5% threshold. The RMSEA (0.117) and the SRMR (0.084) are above their cutoffs, and the CFI (0.92) below.
//
// > **Information: the baseline model.** The CFI and the TLI depend on a baseline model, which programs don't all define the same way when a model has several exogenous variables. lavaan, and `sem` since version 0.3.1, let the exogenous variables (here the age, the heterogeneity and the abiotic conditions) covary in the baseline model, and report a CFI of 0.917 and a TLI of 0.857 for this model. `sem` 0.3.0 didn't, and reported 0.921 and 0.832. Report the program and its version with the indices.
//
// Where does the model fail? The **residual correlations** compare, for each pair of variables, the correlation observed in the data with the correlation implied by the model. The cell lists the five largest gaps.

// %% [javascript]
const residuals = (fit) => {
  const names = fit.observed;
  return names.flatMap((a, i) => names.slice(0, i).map((b) => ({
    pair: `${b} and ${a}`,
    observed: correlation(fit.S, a, b, names),
    implied: correlation(fit.Sigma, a, b, names)
  })))
    .map((d) => ({ ...d, residual: d.observed - d.implied }))
    .sort((p, q) => Math.abs(q.residual) - Math.abs(p.residual));
};
residuals(richness).slice(0, 5)

// %% [markdown]
// The largest gaps are all negative: the observed correlations are lower than the model implies. The cover and the heterogeneity are correlated at −0.17 in the plots, while the model implies almost no correlation between them (0.02). The richness falls with the severity of the fire (−0.37) more than the path through the cover explains (−0.19), and the same holds, to a lesser degree, for the age of the stand. Grace and Keeley (2006) found the highest richness where the fires had been least severe and the stands were young before the fire.
//
// > **Watch out: model dredging.** It's tempting to add the arrows that the residuals point to, until the fit indices pass. Lefcheck warns: "Adding paths in that are suggested by the data but not anticipated by the user only in an effort to achieve adequate fit might be appropriate in other applications, but ignore the basic philosophy behind SEM that relationships are based on a priori knowledge and intuition." A model modified after looking at the residuals has been suggested by these data. Testing it on the same data is no longer a test: it's a new hypothesis, to be tested on new data.

// %% [javascript]
const richnessStd = standardize(richness);
diagram({
  title: "Richness model", width: 640, height: 290,
  nodes: [
    { id: "age", x: 60, y: 60 },
    { id: "firesev", x: 210, y: 60 },
    { id: "cover", x: 360, y: 60 },
    { id: "hetero", x: 360, y: 145 },
    { id: "abiotic", x: 360, y: 230 },
    { id: "rich", x: 560, y: 145 }
  ],
  edges: [
    { from: "age", to: "firesev", label: label(richnessStd, "firesev", "~", "age") },
    { from: "firesev", to: "cover", label: label(richnessStd, "cover", "~", "firesev") },
    { from: "cover", to: "rich", label: label(richnessStd, "rich", "~", "cover") },
    { from: "hetero", to: "rich", label: label(richnessStd, "rich", "~", "hetero") },
    { from: "abiotic", to: "rich", label: label(richnessStd, "rich", "~", "abiotic") }
  ]
})

// %% [markdown]
// The figure omits the covariances between the three exogenous variables, which `sem` estimates without being asked.
//
// ## Latent variables
//
// Some quantities can't be measured directly: the ability of a student, the fertility of a soil, the body condition of an animal. A **latent variable** is measured through several observed variables, its **indicators**. Each indicator is modelled as the effect of the latent variable plus an error of its own. A model that only defines latent variables and their indicators is a **confirmatory factor analysis** (CFA). It's confirmatory because we state in advance which indicator measures which latent variable. Chapter 9 covers ordination, which finds the axes from the data instead.
//
// The classic example of the [lavaan tutorial](https://lavaan.ugent.be/tutorial/cfa.html) comes from Holzinger and Swineford (1939). The table holds the scores of 301 children of the seventh and eighth grades, from two schools (Pasteur and Grant-White), at 9 tests: visual perception (`x1`), cubes (`x2`), lozenges (`x3`), paragraph comprehension (`x4`), sentence completion (`x5`), word meaning (`x6`), speeded addition (`x7`), speeded counting of dots (`x8`) and speeded discrimination between straight and curved capitals (`x9`). It's distributed with lavaan.

// %% [javascript]
const holzingerUrl = "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/holzinger.csv";
const holzinger = aq.fromCSV(await fetch(holzingerUrl).then((r) => r.text())).objects();
({ children: holzinger.length, schools: Object.entries(Object.groupBy(holzinger, (d) => d.school)).map(([school, rows]) => [school, rows.length]) })

// %% [markdown]
// The hypothesis is that the tests measure three abilities: a visual ability (`x1` to `x3`), a textual ability (`x4` to `x6`) and a speed (`x7` to `x9`). The operator `=~` reads "is measured by".

// %% [javascript]
const threeAbilities = sem(`
  visual =~ x1 + x2 + x3
  textual =~ x4 + x5 + x6
  speed =~ x7 + x8 + x9
`, { data: holzinger });
threeAbilities.summary()

// %% [markdown]
// A latent variable has no unit. `sem` gives it the unit of its first indicator, by fixing the first loading to 1: this is why the loadings of `x1`, `x4` and `x7` are 1, without a standard error. The model estimates 6 loadings, 9 residual variances, 3 variances of the abilities and 3 covariances between them, 21 parameters in total. The 9 tests give $9 \times 10 / 2 = 45$ variances and covariances, which leaves 24 degrees of freedom.
//
// The $\chi^2$ is 85.3, with $p < 0.001$: the data reject the model. The SRMR (0.065) passes the cutoff of Hu and Bentler (1999), but the CFI (0.931), the TLI (0.896) and the RMSEA (0.092) don't. Let's look at the standardized estimates.

// %% [javascript]
const threeStd = standardize(threeAbilities);
threeStd

// %% [markdown]
// The three textual tests have standardized loadings from 0.84 to 0.86. The weakest indicator is the cubes test (`x2`), at 0.42: the visual ability accounts for $0.42^2 = 18\%$ of the variance of its scores, and the remaining 82% is error, or an ability that this test is the only one to measure. The three abilities are correlated: 0.46 between the visual and the textual abilities, 0.47 between the visual ability and the speed, and 0.28 between the textual ability and the speed.

// %% [javascript]
const testNodes = Array.from({ length: 9 }, (_, i) => ({ id: `x${i + 1}`, x: 40 + i * 70, y: 230, w: 22 }));
diagram({
  title: "Three abilities", width: 640, height: 290,
  nodes: [
    { id: "visual", x: 110, y: 100, latent: true },
    { id: "textual", x: 320, y: 100, latent: true },
    { id: "speed", x: 530, y: 100, latent: true },
    ...testNodes
  ],
  edges: [
    ...["visual", "textual", "speed"].flatMap((f, j) =>
      [1, 2, 3].map((k) => {
        const x = `x${3 * j + k}`;
        return { from: f, to: x, label: label(threeStd, f, "=~", x), at: 0.62 };
      })
    ),
    { from: "visual", to: "textual", type: "cov", bend: 30, label: label(threeStd, "visual", "~~", "textual") },
    { from: "textual", to: "speed", type: "cov", bend: 30, label: label(threeStd, "textual", "~~", "speed") },
    { from: "visual", to: "speed", type: "cov", bend: 80, label: label(threeStd, "visual", "~~", "speed") }
  ]
})

// %% [markdown]
// Is it worth distinguishing three abilities, rather than a single general ability? Let's fit the competing hypothesis, in which one latent variable, `general`, is measured by the 9 tests.

// %% [javascript]
const oneAbility = sem(`
  general =~ x1 + x2 + x3 + x4 + x5 + x6 + x7 + x8 + x9
`, { data: holzinger });
const difference = oneAbility.fit.chisq - threeAbilities.fit.chisq;
const dfDifference = oneAbility.fit.df - threeAbilities.fit.df;
[
  { model: "three abilities", ...threeAbilities.fit },
  { model: "one ability", ...oneAbility.fit }
].map(({ model, chisq, df, cfi, rmsea, aic, bic }) => ({ model, chisq, df, cfi, rmsea, aic, bic }))
  .concat({ difference, dfDifference, pvalue: 1 - proba.chi2.cdf(difference, { k: dfDifference }) })

// %% [markdown]
// The single ability is the three-ability model with the correlations between the abilities fixed to 1, so the two models are nested. The $\chi^2$ rises from 85.3 to 312.3, a difference of 227.0 for 3 degrees of freedom: the *p*-value is so small that it rounds to 0. The AIC (7,738 against 7,517) and the BIC (7,805 against 7,595) also prefer three abilities. The three-ability model fits much better than a single ability, and still not well. Both statements are true at once: a model can be the best of the hypotheses you compared and remain rejected by the data.
//
// ## Going further
//
// [Grace (2006)](https://doi.org/10.1017/CBO9780511617799) is the reference book on structural equation models for ecologists. [Grace et al. (2010)](https://doi.org/10.1890/09-0464.1) discuss how to specify a model for an ecological system. [Lefcheck's online book](https://jslefche.github.io/sem_book/) works through the same examples in R, with lavaan and piecewiseSEM.
//
// `sem` 0.3.1 fits models by maximum likelihood on complete numeric data. It doesn't handle means and intercepts, several groups, missing values, ordinal indicators or robust corrections. For these, use lavaan, or piecewiseSEM, which fits each regression separately and accepts generalized and mixed models.
//
// ## Exercises
//
// 1. An assistant proposes a model with every possible arrow between the age, the severity and the cover, and reports: "perfect fit, $\chi^2 = 0$, CFI = 1". What does this fit tell you about the hypothesis?
// 2. Fit the model in which the severity of the fire causes both the age and the cover (`age ~ firesev` and `cover ~ firesev`). Compare its $\chi^2$ with that of the full mediation. What would you need, other than the data, to choose between the two?
// 3. Add the arrow `rich ~ firesev` to the richness model. How do the $\chi^2$ and the fit indices change? Can you present the new model as a tested hypothesis?
// 4. Fit the three-ability model to the 145 children of the Grant-White school alone. Do the conclusions about the fit change?
// 5. A report concludes: "the CFI of our model is 0.96, which confirms the causal relations of the diagram." What would you ask the authors?
