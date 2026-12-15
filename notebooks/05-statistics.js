// ---
// title: 05 - Statistics
// id: course-05-statistics
// ---


// %% [markdown]
// # Statistics
//
// By the end of this chapter, you'll be able to:
//
// - define a population, a sample, a parameter and a statistic
// - summarize a measurement with a mean, a median and a standard deviation
// - explain what a test of hypothesis tests, and avoid the usual mistakes when you interpret a *p*-value
// - compare the means of two or more groups
// - fit and interpret a linear model, a logistic regression and a mixed model
//
// Statistics help us make sense of observations, in order to answer a question that you formulated clearly before you collected the data. Bryan Howie, a statistician, put it this way:
//
// > The more time I spend as The Statistician in the room, the more I think the best skill you can cultivate is the ability to remain calm and repeatedly ask "What question are you trying to answer?"
//
// This chapter is too short to teach you everything you need to use statistics wisely, but it gives you the basics to go further. Mistakes in interpreting statistics are common, and consulting a statistician is not a luxury. Still, you can carry out most statistical analyses on your own, provided you understand the concepts you're using.
//
// In this chapter, we play the detective from the introduction. We use a sample to learn about the population it comes from, and we say how uncertain our conclusions are. We'll use `ds` for the statistics, Arquero (`aq`) to summarize tables and Plot for the figures.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as aq from 'arquero@8.0.3';
import * as Plot from '@observablehq/plot@0.6.19';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [markdown]
// ## Populations and samples
//
// Inference consists of generalizing conclusions to a whole population from a sample drawn from it. The **population** contains all the individuals we're interested in. The **sample** contains the individuals we actually observed. A well-designed study makes sure that the sample represents the population, which we can rarely observe in full.
//
// We sample a population to estimate its **parameters**, such as the typical mass of an Adélie penguin. A **statistic** is an estimate of a parameter calculated from the data, such as a mean or a standard deviation. The mean of a population, $\mu$, is estimated by the mean of the sample, $\bar{x}$. Its standard deviation, $\sigma$, is estimated by the standard deviation of the sample, $s$.
//
// Our sample consists of the 333 penguins of known sex measured on three islands of the Palmer Archipelago, in Antarctica. The population could be the penguins that breed on these islands. To extend our conclusions to the whole species, we'd have to argue that these birds represent those breeding elsewhere.
//
// Let's load the data and give the columns short names: `beak` for the length of the beak in millimetres and `mass` for the body mass in grams.

// %% [javascript]
const url = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json";
const raw = await fetch(url).then((response) => response.json());
const penguins = raw
  .filter((d) => d.Sex === "MALE" || d.Sex === "FEMALE")
  .map((d) => ({
    species: d.Species,
    sex: d.Sex,
    beak: d["Beak Length (mm)"],
    mass: d["Body Mass (g)"]
  }));
penguins[0]

// %% [markdown]
// The first row is a male Adélie whose beak measures 39.1 mm and who weighs 3,750 g.
//
// ## Descriptive statistics
//
// Before testing anything, let's describe the sample.
//
// - The **mean** is the sum of the values divided by their number.
// - The **median** is the middle value once the values are sorted: half the penguins are lighter, and half are heavier.
// - The **standard deviation** measures how far the values typically lie from the mean, in the units of the data, here grams. Its square is the **variance**.
//
// With Arquero, `groupby` splits the table by species, and `rollup` computes the statistics for each group.

// %% [javascript]
aq.from(penguins)
  .groupby("species")
  .rollup({
    count: aq.op.count(),
    mean: aq.op.mean("mass"),
    median: aq.op.median("mass"),
    sd: aq.op.stdev("mass")
  })
  .objects()

// %% [markdown]
// The sample contains 146 Adélies, 68 Chinstraps and 119 Gentoos. Adélies and Chinstraps weigh about the same, 3,706 g and 3,733 g on average, and share a median of 3,700 g. Gentoos are much heavier, at 5,092 g. Within each species, the standard deviation lies between 384 g and 501 g.
//
// A few numbers don't tell you the shape of a distribution. The histograms below count the penguins of each species in classes of body mass.

// %% [javascript]
Plot.plot({
  height: 360,
  x: { label: "Body mass (g)" },
  y: { grid: true, label: "Penguins" },
  fy: { label: null },
  marks: [
    Plot.rectY(
      penguins,
      Plot.binX({ y: "count" }, { x: "mass", fy: "species", thresholds: 30 })
    ),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// The masses of Adélies and Chinstraps cover the same range, from about 2,700 g to 4,800 g. Those of the Gentoos go from 3,950 g to 6,300 g. The three distributions are nearly symmetric around their means, which is what the tests below assume. The Gentoos show a hint of two humps, near the mean masses of their females (4,680 g) and of their males (5,485 g): the sex matters too, and we'll come back to it.
//
// ## Tests of hypothesis
//
// A test of hypothesis evaluates whether a difference observed in a sample could be due to chance alone.
//
// > **Information: the null hypothesis.** Tests evaluate statistical *effects*, which aren't necessarily causal effects. By convention, the **null hypothesis**, written $H_0$, is that there is no effect in the population, not in the sample. It's the devil's advocate's hypothesis 😈. The **alternative hypothesis**, written $H_1$, is that there is an effect in the population.
//
// In our sample, Gentoos weigh 1,386 g more than Adélies. Another sample would give another difference. Could the two population means be equal, and the difference come from the particular penguins we happened to measure? That's our $H_0$.
//
// The *t* test divides the difference between the two means by its standard error, which measures the uncertainty of that difference:
//
// $$
// t = \frac{\bar{x}_1 - \bar{x}_2}{SE}
// $$
//
// The farther $t$ lies from zero, the harder it is to explain the difference by chance. The version we use assumes that the observations are independent, that the masses are distributed normally within each species, and that both species have the same variance. Standard deviations of 459 g and 501 g make this last assumption reasonable. We ask for a `two-sided` test, because a difference in either direction would interest us.

// %% [javascript]
const massOf = (species) =>
  penguins.filter((d) => d.species === species).map((d) => d.mass);
const adelie = massOf("Adelie");
const chinstrap = massOf("Chinstrap");
const gentoo = massOf("Gentoo");
const twoSided = { alternative: "two-sided" };
ds.stats.hypothesis.twoSampleTTest(adelie, gentoo, twoSided)

// %% [markdown]
// The function subtracts the mean of the Gentoos (`mean2`) from that of the Adélies (`mean1`), so the difference is −1,386 g. Its standard error, `pooledSE`, is 59 g, which gives $t = -1386 / 59 \approx -23.5$. The *p*-value, `pValue`, is $1.9 \times 10^{-66}$.
//
// > **Information: the *p*-value.** The *p*-value is the probability of obtaining an effect at least as large as the one observed, if the null hypothesis were true. A small *p*-value means that the data are hard to reconcile with $H_0$. In ecology and agriculture, as in many fields, a result is called **significant** when its *p*-value is below 0.05. This threshold is arbitrary, and its use is contested, rightly so. A survey of 791 articles found that about half of them interpreted a non-significant result as the absence of an effect ([Amrhein et al., 2019](https://www.nature.com/articles/d41586-019-00857-9)). The American Statistical Association published six principles to guide the interpretation of *p*-values ([Wasserstein and Lazar, 2016](https://doi.org/10.1080/00031305.2016.1154108)):
// >
// > 1. *P*-values can indicate how incompatible the data are with a specified statistical model.
// > 2. *P*-values do not measure the probability that the studied hypothesis is true, or the probability that the data were produced by random chance alone.
// > 3. Scientific conclusions and business or policy decisions should not be based only on whether a *p*-value passes a specific threshold.
// > 4. Proper inference requires full reporting and transparency.
// > 5. A *p*-value, or statistical significance, does not measure the size of an effect or the importance of a result.
// > 6. By itself, a *p*-value does not provide a good measure of evidence regarding a model or hypothesis.
//
// A difference of 1,386 g between Adélies and Gentoos is very unlikely under $H_0$. Let's run the same test on Adélies and Chinstraps.

// %% [javascript]
ds.stats.hypothesis.twoSampleTTest(adelie, chinstrap, twoSided)

// %% [markdown]
// This time the difference is −27 g, with a standard error of 64 g, and $p = 0.67$. If the two means were equal, we'd obtain a difference at least this large two times out of three.
//
// That doesn't mean the two species have the same mass. It means that our 214 penguins can't distinguish a difference of 27 g from no difference at all.
//
// The figure shows the mean mass of each species with its 95% confidence interval: the mean plus or minus the quantile of the *t* distribution times the standard error of the mean, $s / \sqrt{n}$.

// %% [javascript]
const meanIntervals = Object.entries(Object.groupBy(penguins, (d) => d.species)).map(([species, rows]) => {
  const n = rows.length;
  const masses = rows.map((d) => d.mass);
  const mean = ds.core.math.mean(masses);
  const se = ds.core.math.sd(masses) / Math.sqrt(n);
  const t = proba.studentT.quantile(0.975, { nu: n - 1, mu: 0, sigma: 1 });
  return { species, mean, low: mean - t * se, high: mean + t * se };
});
Plot.plot({
  marginLeft: 70,
  x: { label: "Mean body mass (g)", grid: true },
  y: { label: null },
  marks: [
    Plot.ruleY(meanIntervals, { x1: "low", x2: "high", y: "species", strokeWidth: 2 }),
    Plot.dot(meanIntervals, { x: "mean", y: "species", r: 4, fill: "currentColor" })
  ]
})

// %% [markdown]
// The intervals of the Adélies (3,631 g to 3,781 g) and of the Chinstraps (3,640 g to 3,826 g) overlap widely. The interval of the Gentoos, from 5,001 g to 5,183 g, is far from both. Each interval is about 150 g to 190 g wide, while the masses of individual penguins spread over 2,000 g: the mean of a species is known far more precisely than the mass of a single penguin.
//
// > **Watch out: misinterpreting *p*-values.** At a conference, Dr Evil presents only the trials whose results are significant at the 0.05 threshold. The others don't matter, after all... By leaving them out, Dr Evil makes three mistakes.
// >
// > 1. The *p*-value doesn't measure the importance of an effect. The size of the coefficient and its confidence interval do.
// > 2. Knowing that a treatment doesn't work is as important as knowing that it works. Yet studies that show an effect are more often submitted and published than those that don't ([Decullier et al., 2005](https://doi.org/10.1136/bmj.38488.385995.8F)).
// > 3. The threshold of 0.05 is arbitrary.
//
// > **Watch out: *p*-hacking.** *p*-hacking consists of adjusting the data and the models until the *p*-values support the conclusion you were hoping for. Avoid it in every case. Always. Always. Always.
//
// ## Analysis of variance
//
// To compare the three species at once, we use an **analysis of variance** (ANOVA). Its null hypothesis is that all the population means are equal.
//
// The method compares two estimates of the variance. The first comes from the scatter of the penguins around the mean of their own species. The second comes from the scatter of the species means around the overall mean. If the population means differ, the second estimate grows and the first doesn't. Their ratio is the statistic $F$.

// %% [javascript]
const anova = ds.stats.hypothesis.oneWayAnova([adelie, chinstrap, gentoo]);
anova

// %% [markdown]
// The ratio of the variance between species (`MSbetween`) to the variance within species (`MSwithin`) is $F \approx 342$, with $p \approx 3.7 \times 10^{-81}$. At least one species differs from the others. The ANOVA doesn't tell us which ones, nor by how much.
//
// ### Comparing the species two by two
//
// We could run a *t* test on each of the three pairs of species. But each test at the 0.05 threshold has a 5% chance of raising a false alarm, and the chance of at least one false alarm grows with the number of tests. For three tests, it reaches 14%.
//
// Tukey's method compares all the pairs while keeping that overall chance at 5%. For each pair, it gives the difference and its confidence interval.

// %% [javascript]
const tukey = ds.stats.hypothesis.tukeyHSD(
  { Adelie: adelie, Chinstrap: chinstrap, Gentoo: gentoo },
  { alpha: 0.05, anovaResult: anova }
);
tukey.comparisons.map((pair) => ({
  pair: pair.groupLabels.join(" minus "),
  difference: pair.diff,
  low: pair.lowerCI,
  high: pair.upperCI
}))

// %% [markdown]
// Adélies minus Chinstraps gives −27 g, with an interval from −186 g to 132 g. The interval contains zero, so our data don't distinguish these two species. Gentoos, on the other hand, weigh 1,386 g more than Adélies (from 1,252 g to 1,520 g) and 1,359 g more than Chinstraps (from 1,194 g to 1,524 g).
//
// This is the result to report: a size, a direction and an uncertainty. A *p*-value alone gives none of the three.
//
// ## Statistical models
//
// A statistical model links a **response variable**, $y$, to one or more **explanatory variables**, $x$. Why *explanatory*? Because models built from data come in two kinds. **Predictive** models aim to predict the response reliably, and Chapter 11 covers them. **Explanatory** models aim to test which variables explain the response. In both cases, a correlation isn't a causal link.
//
// The *t* test and the ANOVA are in fact linear models whose explanatory variable is a category. With `ds`, the formula `mass ~ species` reads "mass explained by species". The option `family: "gaussian"` says that the masses are distributed normally around the mean of each species, and `link: "identity"` keeps the coefficients in grams.
//
// A model can't estimate both an overall intercept and one mean per species, because one of them would be redundant. So one species becomes the **reference**. The model estimates its mean, which is the intercept, and the differences between each other species and the reference.

// %% [javascript]
const linear = { family: "gaussian", link: "identity" };
const bySpecies = new ds.stats.GLM(linear).fit("mass ~ species", penguins);
bySpecies.summary()

// %% [markdown]
// The reference is the first species in alphabetical order, Adélie. The intercept, 3,706 g, is its mean. The coefficient `speciesChinstrap` adds 27 g (from −106 g to 160 g), and `speciesGentoo` adds 1,386 g (from 1,274 g to 1,498 g). These are the differences from Tukey's test. The intervals are a little narrower, because they don't account for the number of comparisons.
//
// The `Pseudo R²` of 0.67 says that the species accounts for 67% of the variation in mass.
//
// ### Multiple regression
//
// The mass of a penguin certainly doesn't depend on its species alone. We add explanatory variables to the formula with a `+`. Let's add the length of the beak. The model then fits one line per species, with the same slope but a different intercept.

// %% [javascript]
const byBeakAndSpecies = new ds.stats.GLM(linear)
  .fit("mass ~ beak + species", penguins);
byBeakAndSpecies.summary()

// %% [markdown]
// Within a species, each additional millimetre of beak goes with 90.3 g more (from 76.6 g to 104.0 g). The `Pseudo R²` rises to 0.78.
//
// The coefficient of the Chinstraps changed sign. At the same beak length, a Chinstrap weighs 877 g **less** than an Adélie. How can the Chinstraps weigh 27 g more on average, but 877 g less at the same beak length? Their beaks are about 10 mm longer than those of the Adélies. At 90.3 g per millimetre, these 10 mm are worth about 904 g, and $27 - 904 = -877$ g.
//
// The coefficient of a variable depends on the other variables in the model. Choosing which ones to include is your decision, and it depends on the question you're asking.
//
// The figure shows each penguin, and the line of its species from its shortest beak to its longest.

// %% [javascript]
const ends = Object.entries(Object.groupBy(penguins, (d) => d.species)).flatMap(([species, group]) =>
  ds.core.math.extent(group.map((d) => d.beak)).map((beak) => ({ species, beak }))
);
const predicted = byBeakAndSpecies.predict({ data: ends });
const lines = ends.map((d, i) => ({ ...d, mass: predicted[i] }));

Plot.plot({
  grid: true,
  color: { legend: true },
  x: { label: "Beak length (mm)" },
  y: { label: "Body mass (g)" },
  marks: [
    Plot.dot(penguins, { x: "beak", y: "mass", fill: "species", r: 2.5 }),
    Plot.line(lines, { x: "beak", y: "mass", stroke: "species" })
  ]
})

// %% [markdown]
// The three lines are parallel. The vertical distance between two lines is the difference in mass at the same beak length. The beaks of Adélies and Chinstraps overlap only between 40.9 mm and 46 mm. Outside that range, comparing the two species at the same beak length means extending a line beyond the data.
//
// ### Residual analysis
//
// The residuals are the errors of the model, $\epsilon = y - \hat{y}$: the gap between each observed mass and the mass the model predicts. The $R^2$ gives an idea of their size, but a regression should come with an analysis of the residuals. In a good linear regression, the residuals show no identifiable structure: they're spread evenly on both sides of zero, whatever the fitted value. The figure draws the residual of each penguin against its fitted mass, with the sexes in two colours.

// %% [javascript]
const fitted = byBeakAndSpecies.predict({ data: penguins });
const residuals = penguins.map((d, i) => ({
  ...d,
  fitted: fitted[i],
  residual: d.mass - fitted[i]
}));
Plot.plot({
  grid: true,
  color: { legend: true },
  x: { label: "Fitted mass (g)" },
  y: { label: "Residual (g)" },
  marks: [
    Plot.ruleY([0]),
    Plot.dot(residuals, { x: "fitted", y: "residual", fill: "sex", r: 2.5 })
  ]
})

// %% [markdown]
// The residuals range from −861 g to 1,075 g, with a standard deviation of 373 g. They aren't spread at random: the males lie mostly above zero, with a mean residual of 165 g, and the females below, at −168 g. The model is missing an explanatory variable, the sex.
//
// The histogram of the residuals should look like a normal distribution.

// %% [javascript]
Plot.plot({
  height: 220,
  x: { label: "Residual (g)" },
  y: { grid: true, label: "Penguins" },
  marks: [
    Plot.rectY(residuals, Plot.binX({ y: "count" }, { x: "residual", thresholds: 30 })),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// The histogram has a single main peak around zero, and its shape is roughly normal: mixing the two sexes widens it, but doesn't split it in two. The structure that the previous figure revealed doesn't show here. A histogram of the residuals is a useful check, but it doesn't replace a plot of the residuals against the fitted values or against the variables.
//
// Let's add the sex to the model.

// %% [javascript]
const withSex = new ds.stats.GLM(linear)
  .fit("mass ~ beak + species + sex", penguins);
withSex.summary()

// %% [markdown]
// At the same beak length and in the same species, a male weighs 547 g more than a female (from 462 g to 632 g). The `Pseudo R²` rises from 0.78 to 0.86. The coefficient of the beak drops from 90.3 g to 32.5 g per millimetre, because males have longer beaks than females: part of what the beak explained was in fact the sex.
//
// ## Generalized linear models
//
// In an ordinary linear model, a constant change in an explanatory variable gives a constant change in the response. That doesn't work when the response is a count, or a yes or a no. The **generalized linear model** extends the linear model to responses that follow other distributions, such as the Poisson or the binomial distribution.
//
// Let's take the Gentoos and ask how the probability of being a male changes with mass. We code males as 1 and females as 0. A straight line could predict probabilities below 0 or above 1. **Logistic regression** avoids that problem by fitting a straight line to the logarithm of the odds:
//
// $$
// \log\left(\frac{p}{1-p}\right) = \beta_0 + \beta_1 \times \text{mass}
// $$
//
// where $p$ is the probability of being a male. If 3 birds out of 4 are males, $p = 0.75$ and the odds are 3 to 1. We use the `binomial` family with the `logit` link, and we express the mass in kilograms.

// %% [javascript]
const gentooRows = penguins
  .filter((d) => d.species === "Gentoo")
  .map((d) => ({ male: d.sex === "MALE" ? 1 : 0, kg: d.mass / 1000 }));
const sexByMass = new ds.stats.GLM({ family: "binomial", link: "logit" })
  .fit("male ~ kg", gentooRows);
sexByMass.summary()

// %% [markdown]
// The coefficient of `kg` is 10.9 (from 6.4 to 15.4). It's expressed in log-odds per kilogram, which is hard to interpret directly. It's easier to ask the model for probabilities, here for Gentoos of 4.5 kg, 5 kg and 5.5 kg.

// %% [javascript]
sexByMass.predict({ data: [{ kg: 4.5 }, { kg: 5 }, { kg: 5.5 }] })

// %% [markdown]
// The probabilities of being a male are 0.002, 0.36 and 0.99. Between 4.5 kg and 5.5 kg, a Gentoo goes from almost certainly female to almost certainly male.
//
// The figure draws the 119 Gentoos at 0 (female) or 1 (male), and the curve of the model.

// %% [javascript]
const kgGrid = Array.from({ length: 121 }, (_, i) => ({ kg: 3.9 + i * 0.02 }));
const curve = sexByMass.predict({ data: kgGrid }).map((p, i) => ({ kg: kgGrid[i].kg, p }));
Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Body mass (kg)" },
  y: { label: "Probability of being a male", domain: [-0.05, 1.05] },
  marks: [
    Plot.dot(gentooRows, Plot.dodgeY({ x: "kg", y: "male", r: 2.5, anchor: "middle" })),
    Plot.line(curve, { x: "kg", y: "p", stroke: "red" })
  ]
})

// %% [markdown]
// The females weigh between 3.95 kg and 5.2 kg, and the males between 4.75 kg and 6.3 kg. The two groups overlap between 4.75 kg and 5.2 kg, where 38 of the 119 Gentoos lie. That's where the curve rises from near 0 to near 1. Because the sexes overlap, a single mass doesn't separate them, and the coefficients can be estimated.
//
// > **Watch out: complete separation.** If all the males in a sample were heavier than all the females, a single mass would separate the sexes perfectly. The slope of the curve could then grow without limit, and the coefficients and their standard errors would mean nothing. `ds` warns you when this happens: the summary reports that fitted probabilities of 0 or 1 occurred, as R does.
//
// ## Mixed models
//
// So far, all our explanatory variables were **fixed** effects: the variables tested in the experiment, such as a species, a treatment or a dose. **Random** effects are sources of variation that add noise to the model, such as the experimental units, or time when the same units are measured repeatedly. A model that includes both is a **mixed model**.
//
// Let's take a barley trial from Minnesota, where 10 varieties were grown at 6 sites in 1931 and 1932. Each variety was sown at each site, so that the varieties can be compared under the same growing conditions. Here is the mean yield of each site, in bushels per acre.

// %% [javascript]
const barleyUrl = url.replace("penguins", "barley");
const barley = await fetch(barleyUrl).then((response) => response.json());
const meanYield = (group) => ds.core.math.mean(group.map((d) => d.yield));
({
  rows: barley.length,
  first: barley[0],
  siteMeans: Object.entries(Object.groupBy(barley, (d) => d.site)).map(([site, group]) => [site, meanYield(group)])
})

// %% [markdown]
// The 120 yields range from a mean of 24.9 bushels per acre at Grand Rapids to 48.1 at Waseca. Two yields from Waseca resemble each other more than a yield from Waseca resembles one from Grand Rapids. The observations aren't independent.
//
// The figure shows every yield: one panel per site, one row per variety, one colour per year.

// %% [javascript]
Plot.plot({
  height: 640,
  marginLeft: 110,
  grid: true,
  color: { legend: true, type: "categorical" },
  x: { label: "Yield (bushels per acre)" },
  y: { label: null },
  fy: { label: null },
  marks: [
    Plot.dot(barley, {
      x: "yield",
      y: "variety",
      fy: "site",
      fill: (d) => String(d.year),
      r: 3
    })
  ]
})

// %% [markdown]
// The differences between sites are larger than those between varieties. The mean yields of the sites range from 24.9 to 48.1 bushels per acre, and those of the varieties from 30.4 (Svansota) to 39.4 (Trebi and Wisconsin No. 38). The order of the varieties changes from one site to another, more at Grand Rapids and University Farm than elsewhere.
//
// One site stands apart. At five sites, the yields of 1931 exceed those of 1932 for nine or ten varieties out of ten. At Morris, it's the opposite: 1932 exceeds 1931 for all ten varieties. William Cleveland, who drew this figure in *Visualizing Data* (1993), suspected that the years had been swapped at Morris. A figure lets you see what a table of coefficients hides.
//
// Let's first fit a model that ignores the sites, and look at the coefficient `varietyTrebi`: the difference between the variety Trebi and the reference variety, Glabron.

// %% [javascript]
const ignoringSites = new ds.stats.GLM(linear).fit("yield ~ variety", barley);
ignoringSites.summary()

// %% [markdown]
// Trebi yields 6.1 bushels per acre more than Glabron, with an interval from −2.3 to 14.4. The interval contains zero. In this model, the differences between sites end up in the residuals, where they hide the differences between varieties.
//
// The term `(1 | site)` gives each site its own intercept, drawn from a normal distribution. The sites become a random effect.

// %% [javascript]
const withSites = new ds.stats.GLM({ family: "gaussian" })
  .fit("yield ~ variety + (1 | site)", barley);
withSites.summary()

// %% [markdown]
// Trebi still yields 6.1 bushels per acre more than Glabron, because each variety was grown at each site and the effects of the sites cancel out. But the standard error dropped from 4.2 to 2.8, and the interval now goes from 0.5 to 11.6. Under `Random Effects`, the sites have a standard deviation of 8.0 bushels per acre, and the residuals 6.9.
//
// Neither model accounts for the year. Before recommending a variety, we'd also want to know whether the varieties ranked the same way from one year to the next, and from one site to another.
//
// ## Going further
//
// For the principles of experimental design, I recommend *Principes d'expérimentation : planification des expériences et analyse de leurs résultats* by Pierre Dagnelie (2012), [available online as a PDF](http://www.dagnelie.be/docpdf/ex2012.pdf), and *Introductory Statistics with R* by Peter Dalgaard (2008).
//
// ## Exercises
//
// 1. Houses in a city sell for a mean price of $620,000 and a median price of $410,000. What does the gap tell you about the prices? Which number would you give a buyer, and why?
// 2. A report gives $p = 0.03$ and concludes that "there is a 3% chance that the treatment has no effect". Correct this sentence.
// 3. Explain why the coefficient of the Gentoos goes from 1,386 g to 597 g when we add the length of the beak to the model. For which question would you report each number?
// 4. A colleague fits `pressure ~ month` to 240 measurements of blood pressure: 40 patients measured once a month for six months. Which observations are correlated? Write a formula that gives each patient its own intercept.
