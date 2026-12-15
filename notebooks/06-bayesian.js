// ---
// title: 06 - Bayesian analysis
// id: course-06-bayesian
// ---


// %% [markdown]
// # Bayesian analysis
//
// By the end of this chapter, you'll be able to:
//
// - define what Bayesian statistics are
// - calculate basic descriptive statistics the Bayesian way with the module [`mc`](https://github.com/tangent-to/mc)
// - fit a linear model and a multilevel model with `mc`, and check that the sampling converged
//
// Bayesian statistics are a toolkit to keep in your *packsack*.
//
// ## What is it?
//
// In two words: probabilistic modelling. A probabilistic modelling approach that makes the best use of the available information. To calculate the probabilities of an unknown variable the Bayesian way, we need:
//
// - data
// - a model
// - a more or less precise idea of the result before analysing the data
//
// More formally, Bayes' theorem (which forms the basis of Bayesian analysis) says that the probability distribution of the parameters of a model (for example, the mean or a slope) is proportional to the product of the estimated probability distribution of the parameters and the probability distribution emerging from the data.
//
// In equation form,
//
// $$
// P\left(\theta | y \right) = \frac{P\left(y | \theta \right) \times P\left(\theta\right)}{P\left(y \right)},
// $$
//
// where $P\left(\theta | y \right)$, the probability of obtaining parameters $\theta$ from the data $y$, is the *posterior* probability distribution. It's calculated from your *prior* $P\left(\theta\right)$, the probability of obtaining parameters $\theta$ regardless of the data, according to your knowledge of the phenomenon, and from your observed data $P\left(y | \theta \right)$, the probability of obtaining the data $y$ given the parameters $\theta$ that govern the phenomenon. $P\left(y\right)$, the probability of observing the data, is called the *marginal likelihood*, and makes sure that the probabilities sum to 1.
//
// ## Why use it?
//
// With the frequentist notion of probability, we test the probability of observing the collected data given the absence of a real effect (which is the null hypothesis generally adopted). The Bayesian notion of probability combines the knowledge we have of a phenomenon and the observed data to estimate the probability that a real effect exists. In other words, frequentist statistics test whether the data agree with a model of reality, while Bayesian statistics evaluate, given the data, the probability that the model is real.
//
// The catch is that when we use frequentist statistics to answer a Bayesian question, we expose ourselves to misinterpretations. For example, in a project on life on Mars, frequentist statistics will evaluate whether the collected data are consistent or not with the hypothesis of life on Mars. To evaluate the *probability that life exists on Mars*, however, we have to go through Bayesian statistics (example taken from the post [Dynamic Ecology, *Frequentist vs. Bayesian statistics: resources to help you choose*](https://dynamicecology.wordpress.com/2011/10/11/frequentist-vs-bayesian-statistics-resources-to-help-you-choose/)).
//
// ## How to use it?
//
// Although the formula of Bayes' theorem is rather simple, calculating a posterior distribution requires simulation algorithms, which can demand a good deal of computing power, and appropriate tools. R has a range of tools for generic Bayesian computation ([rstan](https://mc-stan.org/rstan/), [rjags](https://cran.r-project.org/package=rjags), [MCMCpack](https://cran.r-project.org/package=MCMCpack), etc.), and other tools for particular needs ([brms](https://github.com/paul-buerkner/brms), for generalized multivariate non-linear multilevel models). Python has [PyMC](https://www.pymc.io/). We'll use here the module `mc` of tangent, inspired by PyMC, which lets you build several types of Bayesian models in a user-friendly way.
//
// In the R version of this course, the module greta required installing Python, TensorFlow and TensorFlow Probability. `mc` computes with plain JavaScript numbers: the import line of the cell below is all the installation it needs. We'll also use `ds` for the classical statistics and small calculations, `proba` for the random numbers and the probability distributions, and Plot for the figures.

// %% [javascript]
import mc from '@tangent.to/mc@0.13.1';
import ds from '@tangent.to/ds@0.20.0';
import * as Plot from '@observablehq/plot@0.6.19';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [markdown]
// ## Peregrine falcons
//
// Let's borrow an example from the book [*Introduction to WinBUGS for Ecologists: A Bayesian Approach to Regression, ANOVA and Related Analyses*](https://www.elsevier.com/books/introduction-to-winbugs-for-ecologists/kery/978-0-12-378605-0), by Marc Kéry, and examine the mass of peregrine falcons. But while Marc Kéry uses WinBUGS, a piece of software for solving problems the Bayesian way, we'll use `mc`.
//
// <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Falco_peregrinus_-_01.jpg/1024px-Falco_peregrinus_-_01.jpg" alt="A peregrine falcon" width="400">
//
// Source: [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Falco_peregrinus_-_01.jpg)
//
// For a first approach, we'll estimate the mean mass of a population of peregrine falcons.
//
// As data, let's generate random numbers. This strategy lets us validate the statistics by comparing them with the parameters we impose. Here, we impose a mean of 600 grams and a standard deviation of 30 grams. Let's generate a series of 20 samples, and another of 200. The number 5682 in `createRng(5682)` is the seed that makes the series reproducible.

// %% [javascript]
const massRng = proba.createRng(5682);
const y20 = proba.normal.sampleN({ mu: 600, sigma: 30 }, massRng, 20);
const y200 = proba.normal.sampleN({ mu: 600, sigma: 30 }, massRng, 200);

// %% [markdown]
// The folded cell below defines two functions for the figures of this chapter. `row` places figures side by side, and `density` estimates a density curve from a series of numbers.

// %% [javascript] #collapse-cell
const row = (...charts) => {
  const div = document.createElement("div");
  div.style.display = "flex";
  div.style.flexWrap = "wrap";
  div.style.gap = "1em";
  div.append(...charts);
  return div;
};
// Gaussian kernel density, with Silverman's bandwidth.
const density = (values, steps = 100) => {
  const n = values.length;
  const sd = ds.core.math.sd(values);
  const h = 1.06 * sd * n ** -0.2;
  const [lo, hi] = ds.core.math.extent(values);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const x = lo - 3 * h + (i * (hi - lo + 6 * h)) / steps;
    const y = ds.core.math.mean(values.map((v) => Math.exp(-0.5 * ((x - v) / h) ** 2))) / (h * Math.sqrt(2 * Math.PI));
    return { x, y };
  });
};

// %% [javascript]
const histogram = (values, bins, title) =>
  Plot.plot({
    width: 300,
    height: 220,
    title,
    x: { label: "Mass (g)" },
    y: { label: "Count", grid: true },
    marks: [
      Plot.rectY(values, Plot.binX({ y: "count" }, { x: (d) => d, thresholds: bins })),
      Plot.ruleY([0])
    ]
  });
row(histogram(y20, 5, "20 falcons"), histogram(y200, 20, "200 falcons"))

// %% [markdown]
// I create a function that returns the mean and the error on the mean or on the distribution. Let's calculate the classical statistics.

// %% [javascript]
const interval = (x, { on = "deviation", distribution = "t", level = 0.95 } = {}) => {
  const mean = ds.core.math.mean(x);
  const n = x.length;
  const quantile = distribution === "t"
    ? proba.studentT.quantile((1 + level) / 2, { nu: n - 1, mu: 0, sigma: 1 })
    : proba.normal.quantile((1 + level) / 2, { mu: 0, sigma: 1 });
  let error = ds.core.math.sd(x) * quantile;
  if (on === "error") error = error / Math.sqrt(n);
  return { low: mean - error, mean, high: mean + error };
};
({
  "deviation, 95%": interval(y20, { on: "deviation" }),
  "error, 95%": interval(y20, { on: "error" }),
  "standard deviation": ds.core.math.sd(y20)
})

// %% [markdown]
// The 20 falcons have a mean mass of 592 g and a standard deviation of 23 g. Ninety-five percent of the falcons should weigh between 543 g and 640 g (the deviation), and the 95% confidence interval on the mean goes from 581 g to 602 g (the error).
//
// By doing this, we take for granted that the data are distributed normally. In fact, we know that they should be for large samples, since we generated the data ourselves. However, an observer of the series of 20 values only sees its histogram, and 20 values are too few to judge the shape of a distribution. From this angle, the mean, as well as the standard deviation, could be biased parameters. We can justify the choice of a normal distribution by prior knowledge of the distributions of mass among bird species. Or we can transform the data to make their distribution normal.
//
// ## Statistics of a population
//
// ### Analytical calculation
//
// Assuming a normal distribution for a population implies estimating two parameters: its mean and its standard deviation. However, for this example, we assume that the standard deviation is known, which is for all practical purposes never the case, but you'll soon discover why we drop the standard deviation at this stage. We'll therefore estimate the mean of a population of falcons whose standard deviation is 30: $X \sim \mathcal{N}(\mu, 30)$.
//
// We know that a normal distribution is defined by the following function.
//
// $$
// f(x) = \frac{1}{\sigma \sqrt{2\pi} } e^{-\frac{1}{2}\left(\frac{x-\mu}{\sigma}\right)^2}
// $$
//
// Or, in JavaScript:

// %% [javascript]
const normdist = (x, mean, sd) =>
  (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mean) / sd) ** 2);

// %% [markdown]
// This is only useful for a small demonstration, since the function `proba.normal.pdf` does the same thing. The line is drawn with `proba`, and the points with `normdist`.

// %% [javascript]
const xs = ds.core.math.range(0, 2000, 100);
Plot.plot({
  height: 260,
  grid: true,
  x: { label: "x" },
  y: { label: "Density" },
  marks: [
    Plot.line(xs, { x: (x) => x, y: (x) => proba.normal.pdf(x, { mu: 750, sigma: 300 }), stroke: "pink", strokeWidth: 4 }),
    Plot.dot(xs, { x: (x) => x, y: (x) => normdist(x, 750, 300) })
  ]
})

// %% [markdown]
// Let's go back to our Bayes equation.
//
// $$
// P\left(\theta | y \right) = \frac{P\left(y | \theta \right) \times P\left(\theta\right)}{P\left(y \right)}
// $$
//
// The Bayesian way, we must define the prior knowledge, $P\left(\theta\right)$, as unobserved random variables following a distribution. Take the example of the peregrine falcons. Let's say that we don't know what the mean of the group looks like a priori. We could use an uninformative prior, where the mean mass can take any value between 0 and 2,000 grams, without preference: we would then give it a prior following a uniform distribution. The same goes for the standard deviation. These are called *flat* priors. But it's rather advised ([Gelman et al., 2013](http://www.stat.columbia.edu/~gelman/book/)) to use *vague* priors rather than flat or uninformative ones. Indeed, masses of 0 g or 2,000 g aren't as likely as a mass of 750 g. If you study peregrine falcons (which isn't my case), you'll have an idea of their mass, if only by going through the literature on the subject. But let's say that I estimate very vaguely that a sample mean mass should be around 750 g, with a wide standard deviation of 200 g on the mean. This is the standard deviation of the mean, not the standard deviation of the sample, which we assume to be known. Note that the prior can take whatever shape we want: it's only a matter of creating an array. However, generating this array with known distributions is as practical as it is elegant.

// %% [javascript]
const grid = ds.core.math.range(400, 1200);
const normalize = (values) => {
  const total = ds.core.math.sum(values);
  return values.map((v) => v / total);
};
const prior = normalize(grid.map((mass) => proba.normal.pdf(mass, { mu: 750, sigma: 200 })));
const curve = (type, values) => grid.map((mass, i) => ({ mass, type, probability: values[i] }));
Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Mean mass (g)" },
  y: { label: "Probability" },
  marks: [Plot.line(curve("Prior", prior), { x: "mass", y: "probability" }), Plot.ruleY([0])]
})

// %% [markdown]
// A note on the jargon: since this prior will have the same distribution as the posterior, we say that this prior is *conjugate*.
//
// We'll also use our data to create a likelihood function, $P\left(y | \theta \right)$, which is the probability distribution that arises from the data. For each possible mean, it multiplies the densities of the 20 masses under a normal distribution with this mean and the known standard deviation of 30 g.

// %% [javascript]
const likelihood = normalize(grid.map((mass) =>
  y20.reduce((product, y) => product * proba.normal.pdf(y, { mu: mass, sigma: 30 }), 1)
));
Plot.plot({
  height: 260,
  grid: true,
  color: { legend: true },
  x: { label: "Mean mass (g)" },
  y: { label: "Probability" },
  marks: [
    Plot.line([...curve("Prior", prior), ...curve("Likelihood", likelihood)], { x: "mass", y: "probability", stroke: "type" }),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// Our posterior distribution is proportional to the product of the prior and the likelihood. Then we'll normalize the posterior so that the probabilities sum to 1.

// %% [javascript]
const posterior = normalize(prior.map((p, i) => p * likelihood[i]));
Plot.plot({
  height: 260,
  grid: true,
  color: { legend: true },
  x: { label: "Mean mass (g)" },
  y: { label: "Probability" },
  marks: [
    Plot.line(
      [...curve("Prior", prior), ...curve("Likelihood", likelihood), ...curve("Posterior", posterior)],
      { x: "mass", y: "probability", stroke: "type" }
    ),
    Plot.ruleY([0])
  ]
})

// %% [javascript]
({
  likelihoodMean: ds.core.math.sum(grid.map((m, i) => m * likelihood[i])),
  posteriorMean: ds.core.math.sum(grid.map((m, i) => m * posterior[i])),
  posteriorSd: Math.sqrt(ds.core.math.sum(grid.map((m, i) => (m - ds.core.math.sum(grid.map((g, j) => g * posterior[j]))) ** 2 * posterior[i])))
})

// %% [markdown]
// The posterior distribution is almost set on the data: its mean is 591.7 g, against 591.5 g for the likelihood, and the two curves overlap. Not surprising, since the prior is very vague. A more assertive prior, with a smaller standard deviation, would weigh more on the posterior.
//
// > **Exercise.** Change the prior and look at the effect on the posterior.
//
// Now, imagine adding the standard deviation. The calculation remains feasible analytically, but normalizing the probabilities gets complicated. Add yet another variable and the Bayesian calculation becomes a real headache. In fact, in Bayesian statistics, the difficulty of scaling to more than one parameter makes it rare to multiply probability distributions. That's why we prefer to simulate them, by sampling the posterior distribution with various algorithms. `mc` is designed for that.
//
// ### `mc`
//
// Let's take the prior used above. In `mc`, a model is built by adding variables to it, each with its prior distribution.

// %% [javascript]
const falcons = new mc.Model("falcons");
falcons.addVariable("mean", new mc.distributions.Normal(750, 200));
falcons.getFreeVariableNames()

// %% [markdown]
// The standard deviation of a sample can't be negative. For standard deviations, it's common to use a distribution truncated at 0. We could use a truncated normal distribution, but the truncated Cauchy distribution is often recommended (e.g. [Gelman, 2006](http://www.stat.columbia.edu/~gelman/research/published/taumain.pdf)), since its tail, thicker than that of the normal distribution, allows more flexibility. Let's say that we assume a standard deviation centred on 50, with a scale of 100, truncated at 0. A Cauchy distribution is a Student *t* distribution with one degree of freedom, which `proba` provides.

// %% [javascript]
Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Standard deviation (g)" },
  y: { label: "Density" },
  marks: [
    Plot.line(ds.core.math.range(0, 500, 10), {
      x: (x) => x,
      y: (x) => proba.studentT.pdf(x, { nu: 1, mu: 50, sigma: 100 })
    }),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// `mc` has no Cauchy distribution. We declare the standard deviation with a uniform prior between 0 and an upper bound far above any plausible value, which only sets its limits, then add the logarithm of the Cauchy density to the model with `autoPotential`. This logarithm, up to a constant, is $-\log\left(1 + \left(\frac{\sigma - 50}{100}\right)^2\right)$. It's written with the operations of `mc.ops`, because JavaScript can't apply `+` or `*` to the variables of a model. The function `truncatedCauchy` will serve again further on.

// %% [javascript]
const { add, sub, mul, div, log, neg, square, matmul } = mc.ops;
const truncatedCauchy = (model, name, { location, scale, upper }) => {
  model.addVariable(name, new mc.distributions.Uniform(0, upper));
  model.autoPotential(`${name} prior`, (v) =>
    neg(log(add(1, square(div(sub(v[name], location), scale)))))
  );
};
truncatedCauchy(falcons, "sd", { location: 50, scale: 100, upper: 10000 });
falcons.getFreeVariableNames()

// %% [markdown]
// The posterior includes the likelihood function as well as the prior knowledge. The likelihood is declared with `observe`: the masses `y20` follow a normal distribution whose mean and standard deviation are the variables of the model. The whole forms a model to appreciate the mass of peregrine falcons.

// %% [javascript]
falcons.observe("mass", (v) => new mc.distributions.Normal(v.mean, v.sd), y20);
falcons.summary()

// %% [markdown]
// The summary shows the two parameters, `mean` and `sd`, each attached to its prior distribution. The observed masses are attached to both, through the likelihood.
//
// Let's run the model with 1,000 kept draws per chain, after a warm-up phase of 1,000 iterations. The warm-up gives the sampling the opportunity to converge before it's considered as the posterior distribution. These numbers, 1,000 and 1,000, could be higher. I keep them low to speed up the calculations.
//
// The thinning rate, `thin`, specifies that we keep only one draw out of the value given, which lets us control the autocorrelation in the Markov chain. In this case, we'll use 2: after the warm-up, each chain runs 2,000 iterations and keeps 1,000. The default value is 1.
//
// The sampling can use as many Markov chains as the computer has processors: `mc` runs each chain in its own worker, when the browser allows it. The sampler is the No-U-Turn Sampler (NUTS), as in Stan and PyMC. The option `seed` makes the draws reproducible. The sampling takes a few seconds.

// %% [javascript]
const falconDraws = await new mc.samplers.NUTS().sample(
  falcons,
  { mean: 750, sd: 50 },
  { chains: 4, nSamples: 1000, nWarmup: 1000, thin: 2, seed: 1 }
);

// %% [markdown]
// The draws are in `falconDraws.trace`, pooled across the chains, and in `falconDraws.byChain`, chain by chain. The folded cell below defines `combo`, which draws, for each parameter, the histogram of its draws and its trace: the value drawn at each iteration, one colour per chain.

// %% [javascript] #collapse-cell
const chainsOf = (draws, name, j = null) =>
  draws.byChain[name].map((chain) => (j === null ? chain : chain.map((d) => d[j])));
const combo = (parameters) =>
  row(...parameters.flatMap(({ name, chains }) => [
    Plot.plot({
      width: 300,
      height: 180,
      title: name,
      x: { label: null },
      y: { label: "Count", grid: true },
      marks: [Plot.rectY(chains.flat(), Plot.binX({ y: "count" }, { x: (d) => d })), Plot.ruleY([0])]
    }),
    Plot.plot({
      width: 300,
      height: 180,
      title: name,
      x: { label: "Iteration" },
      y: { label: null, grid: true },
      color: { type: "categorical" },
      marks: [
        Plot.line(
          chains.flatMap((chain, c) => chain.map((value, i) => ({ i, value, chain: c + 1 }))),
          { x: "i", y: "value", stroke: "chain", strokeWidth: 0.5, strokeOpacity: 0.7 }
        )
      ]
    })
  ]));

// %% [javascript]
combo([
  { name: "mean", chains: chainsOf(falconDraws, "mean") },
  { name: "sd", chains: chainsOf(falconDraws, "sd") }
])

// %% [markdown]
// On the left, we get the distribution of the parameters. On the right, we can observe that the sampling seems stable: the *caterpillar* is straight with a constant noise, and the four chains overlap. If it weren't, we'd have to revise the model, perhaps by changing its structure or the convergence parameters. `mc` also computes two numbers that say the same thing: the $\hat{R}$, which compares the chains with one another and should be below 1.01, and the effective sample size, the number of independent draws the chains are worth, which should exceed 100 per chain ([Vehtari et al., 2021](https://doi.org/10.1214/20-BA1221)).

// %% [javascript]
["mean", "sd"].map((name) => ({
  name,
  rhat: mc.diagnostics.rhat(falconDraws.byChain[name]),
  ess: mc.diagnostics.ess(falconDraws.byChain[name])
}))

// %% [markdown]
// We can calculate credible intervals.

// %% [javascript]
const drawsMean = interval(falconDraws.trace.mean, { on: "deviation", distribution: "normal" });
const drawsSd = interval(falconDraws.trace.sd, { on: "deviation", distribution: "normal" });
({ mean: drawsMean, sd: drawsSd })

// %% [markdown]
// The prior being vague, the results of the Bayesian analysis are comparable to the frequentist statistics.

// %% [javascript]
interval(y20, { on: "error", level: 0.95 })

// %% [markdown]
// The results of the two approaches must nevertheless be interpreted differently. As far as the mean is concerned:
//
// - **Frequentist.** If we repeated the sampling and the calculation many times, 95% of the intervals obtained this way would contain the true mean. This one goes from 581 to 602 grams.
// - **Bayesian.** Given my (vague) knowledge of the mean and of the standard deviation before carrying out the analysis (the prior), there's a 95% probability that the mean mass of the population lies between 581 and 603 grams.
//
// We have an idea of the distribution of the parameters... but not of the mass in the population. No problem: we have draws of means and of standard deviations. We can sample them with replacement to generate possible distributions, then draw a mass from each of these sampled distributions. Let's say... 10,000?
//
// <img src="https://media.giphy.com/media/ZEaHzwGBp2qC0LN9Ye/giphy.gif" alt="Source: Star Wars, A New Hope" width="400">
//
// Yep, 10,000. Each mass uses a mean and a standard deviation from the same draw, because the two parameters were drawn together.

// %% [javascript]
const drawRng = proba.createRng(10000);
const noiseRng = proba.createRng(10001);
const pickDraw = () => Math.floor(falconDraws.trace.mean.length * drawRng.float());
const unitNormal = () => proba.normal.sample({ mu: 0, sigma: 1 }, noiseRng);
const simulatedMass = Array.from({ length: 10000 }, () => {
  const i = pickDraw();
  return falconDraws.trace.mean[i] + falconDraws.trace.sd[i] * unitNormal();
});
const massLimits = interval(simulatedMass, { on: "deviation", distribution: "normal", level: 0.95 });
massLimits

// %% [markdown]
// The distribution with which I created the data `y20` above had a mean of 600 and a standard deviation of 30. I overlay it here, in red, with the distribution modelled by our small Bayesian model, in blue. The dashed lines mark the 95% interval of the simulated masses.

// %% [javascript]
Plot.plot({
  height: 300,
  grid: true,
  x: { label: "Mass (g)", domain: [450, 750] },
  y: { label: "Density" },
  marks: [
    Plot.line(ds.core.math.range(450, 750, 5), {
      x: (x) => x,
      y: (x) => proba.normal.pdf(x, { mu: 600, sigma: 30 }),
      stroke: "red",
      strokeDasharray: "2,3"
    }),
    Plot.line(density(simulatedMass).filter((d) => d.x >= 450 && d.x <= 750), { x: "x", y: "y", stroke: "steelblue" }),
    Plot.ruleX([massLimits.low, massLimits.high], { stroke: "steelblue", strokeDasharray: "4,4" }),
    Plot.text([massLimits.low, massLimits.high], {
      x: (d) => d,
      y: 0.001,
      text: (d) => Math.round(d),
      dx: 16,
      fill: "steelblue"
    }),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// Bayesian reasoning: given my vague knowledge of the mean and of the standard deviation before carrying out the analysis, there's a 95% probability that the mass of a falcon of the population lies between 540.8 and 641.9 grams.
//
// We now have an idea of the distribution of the mean of the population. But an analysis rarely stops at this stage. We often have to compare the parameters of two, or even several, groups. For example, compare populations living in different ecosystems, or compare a treatment with a placebo. Or compare, within the same population of peregrine falcons, the wingspan of the males and that of the females.
//
// ## *t* test: difference between groups
//
// To compare groups, we generally state a null hypothesis, which typically holds that there's no difference between the groups. Then we choose a statistical test **to determine whether the distributions of the observed data are plausible if the null hypothesis is true** (Chapter 5).
//
// In other words, the statistical test expresses the probability of obtaining data at least as different as the data obtained if there were no difference between the groups.
//
// For example, if
//
// 1. you obtain a *p*-value below 0.05 after a comparison test, and
// 2. the null hypothesis holds that there's no difference between the groups,
//
// this means that there's a probability of 5% that you'd have obtained data at least this different if there were in fact no difference between the groups. It would therefore be unlikely that your data were generated as such if there were in fact no difference.
//
// Let's generate the wingspans, in centimetres, of 30 females and 20 males, with means of 105 cm and 77.5 cm and a common standard deviation of 2.75 cm.

// %% [javascript]
const wingRng = proba.createRng(21526);
const femaleWingspan = () => proba.normal.sample({ mu: 105, sigma: 2.75 }, wingRng);
const maleWingspan = () => proba.normal.sample({ mu: 77.5, sigma: 2.75 }, wingRng);
const wingspans = [
  ...Array.from({ length: 30 }, () => ({ sex: "Female", wingspan: femaleWingspan() })),
  ...Array.from({ length: 20 }, () => ({ sex: "Male", wingspan: maleWingspan() }))
];
Plot.plot({
  height: 260,
  grid: true,
  color: { legend: true },
  x: { label: "Wingspan (cm)" },
  y: { label: "Count" },
  marks: [Plot.rectY(wingspans, Plot.binX({ y: "count" }, { x: "wingspan", fill: "sex" })), Plot.ruleY([0])]
})

// %% [markdown]
// And the statistics of the two groups.

// %% [javascript]
Object.entries(Object.groupBy(wingspans, (d) => d.sex)).map(([sex, rows]) => [sex, {
  mean: ds.core.math.mean(rows.map((d) => d.wingspan)),
  sd: ds.core.math.sd(rows.map((d) => d.wingspan)),
  n: rows.length
}])

// %% [markdown]
// Whether there's a significant difference can be evaluated with a *t* test (or Student's test).

// %% [javascript]
const wingspanOf = (sex) => wingspans.filter((d) => d.sex === sex).map((d) => d.wingspan);
ds.stats.hypothesis.twoSampleTTest(wingspanOf("Female"), wingspanOf("Male"), { alternative: "two-sided" })

// %% [markdown]
// The probability that the data were generated this way if the two groups were alike is very low ($p = 5.4 \times 10^{-37}$). We'd obtain much the same results with a linear regression.

// %% [javascript]
const wingspanModel = new ds.stats.GLM({ family: "gaussian", link: "identity" })
  .fit("wingspan ~ sex", wingspans);
wingspanModel.summary()

// %% [markdown]
// The linear model is more informative. It tells us that the wingspan of the males is on average 27.5 cm smaller than that of the females (`sexMale`), with a confidence interval from −29.0 cm to −26.0 cm.
//
// Let's use the information derived from classical statistics in our priors. Yes, yes, we can do that. But beware: a prior that's too precise, or too close to our data, will steer the model towards a solution set in advance, which would be no progress over the prior. For both groups, we'll use as prior the mean of all the wingspans, and as dispersion twice their standard deviation. Remember that this standard deviation is the prior standard deviation on the mean, not on the population.

// %% [javascript]
const allWingspans = wingspans.map((d) => d.wingspan);
({ mean: ds.core.math.mean(allWingspans), twiceSd: 2 * ds.core.math.sd(allWingspans) })

// %% [markdown]
// Let's build the `mc` model. We'll use the linear regression rather than the *t* test. The intercept is the mean wingspan of the females, and the coefficient is the difference between the males and the females: `isMale` is 1 for a male and 0 for a female. To give both groups the same prior, the coefficient is centred on 0. The standard deviation of the wingspans gets a Cauchy distribution centred on 0, with a scale of 10, truncated at 0.

// %% [javascript]
const isMale = wingspans.map((d) => (d.sex === "Male" ? 1 : 0));
const priorMean = ds.core.math.mean(allWingspans);
const priorSd = 2 * ds.core.math.sd(allWingspans);
const wings = new mc.Model("wingspans");
wings.addVariable("intercept", new mc.distributions.Normal(priorMean, priorSd));
wings.addVariable("coefficient", new mc.distributions.Normal(0, priorSd));
truncatedCauchy(wings, "sd", { location: 0, scale: 10, upper: 1000 });
wings.observe(
  "wingspan",
  (v) => new mc.distributions.Normal(add(v.intercept, mul(v.coefficient, isMale)), v.sd),
  allWingspans
);
wings.summary()

// %% [markdown]
// Let's use 1,000 draws, a warm-up of 1,000 and a thinning of 1 (the default), and go!

// %% [javascript]
const wingDraws = await new mc.samplers.NUTS().sample(
  wings,
  { intercept: priorMean, coefficient: 0, sd: 5 },
  { chains: 4, nSamples: 1000, nWarmup: 1000, seed: 1 }
);

// %% [markdown]
// And the results.

// %% [javascript]
combo(["intercept", "coefficient", "sd"].map((name) => ({ name, chains: chainsOf(wingDraws, name) })))

// %% [javascript]
({
  intercept: interval(wingDraws.trace.intercept, { on: "deviation", distribution: "normal", level: 0.95 }),
  coefficient: interval(wingDraws.trace.coefficient, { on: "deviation", distribution: "normal", level: 0.95 })
})

// %% [markdown]
// The mean wingspan of the females lies between 104.3 and 106.3 cm, and the males are 27.5 cm smaller, with an interval from −29.0 to −26.0 cm. These intervals are close to the confidence intervals of the linear model: with priors this vague and 50 birds, the data dominate.
//
// ## Multilevel modelling
//
// Do you remember what a random effect is? As a reminder, it's an effect that's null overall, but varies from one group to another, while a fixed effect isn't constrained to be null. In linear modelling, the random effect can be on the intercept or on a slope (or several slopes). This concept carries over naturally to Bayesian modelling, by adding to the intercept or to a slope an effect whose prior is a distribution spread around zero (null overall, but variable).
//
// Let's take back the model of Chapter 5: the barley trial, where 10 varieties were grown at 6 sites, and where the sites are a random effect on the intercept.

// %% [javascript]
const barley = await fetch("https://cdn.jsdelivr.net/npm/vega-datasets@2/data/barley.json")
  .then((response) => response.json());
const withSites = new ds.stats.GLM({ family: "gaussian" })
  .fit("yield ~ variety + (1 | site)", barley);
withSites.summary()

// %% [markdown]
// In `mc`, we'll work with a model matrix of the fixed effects: one column per variety, holding 1 if the row comes from that variety and 0 otherwise. Glabron, the first variety in alphabetical order, is the reference, as in `ds`: it has no column. A second matrix does the same with the sites.

// %% [javascript]
const varieties = [...new Set(barley.map((d) => d.variety))].sort();
const sites = [...new Set(barley.map((d) => d.site))].sort();
const varietyMatrix = barley.map((d) => varieties.slice(1).map((v) => (d.variety === v ? 1 : 0)));
const siteMatrix = barley.map((d) => sites.map((s) => (d.site === s ? 1 : 0)));
varietyMatrix.slice(0, 6)

// %% [markdown]
// We must define our priors on the parameters of the model. We have the intercept, as well as the slopes of the fixed effects and of the random effects. We could create one prior per parameter, or a single set of priors for the slopes and the intercept. I prefer to separate them. The yields are around 35 bushels per acre: a normal prior centred on 0, with a standard deviation of 100, is vague for the intercept. The nine coefficients of the varieties share a normal prior centred on 0, with a standard deviation of 10. A variable declared with an array as its initial value, further on, becomes a vector.

// %% [javascript]
const multilevel = new mc.Model("barley");
multilevel.addVariable("intercept", new mc.distributions.Normal(0, 100));
multilevel.addVariable("b", new mc.distributions.Normal(0, 10));
multilevel.getFreeVariableNames()

// %% [markdown]
// The random effects work by giving an offset per identifier, here per site. The offsets follow a normal distribution centred on 0, whose standard deviation, `siteSd`, is itself a parameter. Rather than drawing the offsets directly, the documentation of `mc` recommends drawing standard normal values `z`, one per site, and multiplying them by `siteSd`: the offsets have the same distribution, and the sampler moves more easily. `siteSd` gets the truncated Cauchy distribution, centred on 0 with a scale of 10 bushels per acre.

// %% [javascript]
truncatedCauchy(multilevel, "siteSd", { location: 0, scale: 10, upper: 1000 });
multilevel.addVariable("z", new mc.distributions.Normal(0, 1));
multilevel.getFreeVariableNames()

// %% [markdown]
// The model is built by adding to the fixed effects values that depend on the site. In this case, these are indeed random effects on the intercept. The error of the model also gets a truncated Cauchy prior.

// %% [javascript]
truncatedCauchy(multilevel, "sd", { location: 0, scale: 10, upper: 1000 });
multilevel.observe(
  "yield",
  (v) => new mc.distributions.Normal(
    add(
      v.intercept, // intercept of the model (fixed effect)
      matmul(varietyMatrix, v.b), // slopes of the model (fixed effects)
      mul(v.siteSd, matmul(siteMatrix, v.z)) // offset per site on the intercept (random effect)
    ),
    v.sd
  ),
  barley.map((d) => d.yield)
);
multilevel.summary()

// %% [markdown]
// The model can take a minute or two to sample.

// %% [javascript]
const barleyDraws = await new mc.samplers.NUTS().sample(
  multilevel,
  { intercept: 35, b: Array(9).fill(0), siteSd: 5, z: Array(6).fill(0), sd: 5 },
  { chains: 4, nSamples: 500, nWarmup: 1000, thin: 10, seed: 1 }
);

// %% [markdown]
// We can extract the intercept.

// %% [javascript]
combo([{ name: "intercept", chains: chainsOf(barleyDraws, "intercept") }])

// %% [markdown]
// And the coefficients of the fixed effects.

// %% [javascript]
const coefficients = varieties.slice(1).map((variety, j) => ({ name: variety, chains: chainsOf(barleyDraws, "b", j) }));
combo(coefficients)

// %% [markdown]
// The intercept and the coefficients seem to have been sampled well. The intervals can be presented this way: the point is the mean of the draws, the thick line holds 50% of them, and the thin line 90%.

// %% [javascript]
const coefficientSummary = coefficients.map(({ name, chains }) => {
  const values = chains.flat().sort((a, b) => a - b);
  return {
    name,
    mean: ds.core.math.mean(values),
    q05: ds.core.math.quantile(values, 0.05),
    q25: ds.core.math.quantile(values, 0.25),
    q75: ds.core.math.quantile(values, 0.75),
    q95: ds.core.math.quantile(values, 0.95)
  };
});
Plot.plot({
  height: 300,
  marginLeft: 120,
  x: { label: "Difference with Glabron (bushels per acre)", grid: true },
  y: { label: null, domain: varieties.slice(1) },
  marks: [
    Plot.ruleX([0], { stroke: "#aaa" }),
    Plot.ruleY(coefficientSummary, { y: "name", x1: "q05", x2: "q95" }),
    Plot.ruleY(coefficientSummary, { y: "name", x1: "q25", x2: "q75", strokeWidth: 4 }),
    Plot.dot(coefficientSummary, { y: "name", x: "mean", fill: "white", stroke: "currentColor", r: 4 })
  ]
})

// %% [markdown]
// Or better still, we can take advantage of Bayesian statistics to represent them as distributions.

// %% [javascript]
Plot.plot({
  height: 420,
  marginLeft: 120,
  x: { label: "Difference with Glabron (bushels per acre)", grid: true },
  y: { axis: null },
  fy: { label: null, domain: varieties.slice(1) },
  marks: [
    Plot.ruleX([0], { stroke: "#aaa" }),
    Plot.areaY(
      coefficients.flatMap(({ name, chains }) => density(chains.flat()).map((d) => ({ ...d, name }))),
      { x: "x", y: "y", fy: "name", fill: "steelblue", fillOpacity: 0.4, stroke: "steelblue" }
    )
  ]
})

// %% [markdown]
// The draws of each coefficient are in `barleyDraws.trace.b`, one array of nine values per draw, pooled across the chains. I calculate their means and intervals with the function defined earlier in this chapter.

// %% [javascript]
coefficients.map(({ name, chains }) => {
  const { low, mean, high } = interval(chains.flat(), { on: "deviation", distribution: "normal" });
  return { name, low, mean, high };
})

// %% [markdown]
// The coefficients differ from those of the mixed model of `ds` by at most 0.5 bushel per acre. Trebi, for instance, yields 5.6 bushels per acre more than Glabron, with an interval from 0.5 to 10.6, against 6.1, from 0.5 to 11.6, with `ds`.
//
// Let's now look at the random effects per site: the offset of each site is `siteSd` times its `z`.

// %% [javascript]
const siteEffects = sites.map((site, j) => ({
  name: site,
  chains: chainsOf(barleyDraws, "siteSd").map((chain, c) =>
    chain.map((sd, i) => sd * barleyDraws.byChain.z[c][i][j])
  )
}));
combo(siteEffects)

// %% [javascript]
({
  siteSd: interval(barleyDraws.trace.siteSd, { on: "deviation", distribution: "normal" }),
  siteSdQuantiles: [0.025, 0.5, 0.975].map((q) => ds.core.math.quantile(barleyDraws.trace.siteSd, q)),
  sd: interval(barleyDraws.trace.sd, { on: "deviation", distribution: "normal" }),
  siteEffects: siteEffects.map(({ name, chains }) => ({ name, mean: ds.core.math.mean(chains.flat()) }))
})

// %% [markdown]
// Waseca yields 13.5 bushels per acre more than the intercept predicts, and Grand Rapids 9.0 less: the same order as the mean yields of the sites in Chapter 5. The residual standard deviation, 6.9 bushels per acre, is the same as with `ds`. The standard deviation of the sites has a mean of 9.3, against 8.0 with `ds`, but six sites are few to estimate it: its draws are spread out and skewed to the right. Our function `interval`, the mean plus or minus 1.96 standard deviations, gives an interval from 2.7 to 15.9. Yet 95% of the draws lie between 4.9 and 17.8, the quantiles 2.5% and 97.5%. For a skewed distribution, the quantiles give the better interval.
//
// ## Going further
//
// The module `mc` is part of [tangent](https://github.com/tangent-to). Its [examples](https://github.com/tangent-to/mc/tree/main/examples) show other models, among them a hierarchical model with partial pooling.
//
// The books of Marc Kéry, although written for calculations in R and WinBUGS, offer a well-structured approach that translates into `mc`, which is more modern than WinBUGS.
//
// - [Introduction to WinBUGS for Ecologists (2010)](https://www.amazon.com/Introduction-WinBUGS-Ecologists-Bayesian-regression/dp/0123786053)
// - [Bayesian Population Analysis using WinBUGS: A Hierarchical Perspective (2011)](https://www.amazon.com/Bayesian-Population-Analysis-using-WinBUGS/dp/0123870208)
// - [Applied Hierarchical Modeling in Ecology: Analysis of distribution, abundance and species richness in R and BUGS (2015)](https://www.amazon.com/Applied-Hierarchical-Modeling-Ecology-distribution/dp/0128013788)
//
// Finally, if like me you enjoy getting the rust off in Python, the module PyMC, which inspired `mc`, is very well documented, in particular in the free book [*Probabilistic Programming & Bayesian Methods for Hackers*](http://camdavidsonpilon.github.io/Probabilistic-Programming-and-Bayesian-Methods-for-Hackers/), by Cam Davidson-Pilon.
//
// ## Exercises
//
// 1. An assistant fits a model with `mc` and reports: "$\hat{R}$ = 1.08 for the intercept, the chains converged, here is the posterior mean." What do you check before using this mean?
// 2. A report gives a 95% credible interval for the mean mass of the falcons, from 581 g to 603 g, and writes that "95% of the falcons weigh between 581 g and 603 g". Correct the sentence.
// 3. Replace the prior of the mean mass of the falcons with a normal distribution centred on 750 g, with a standard deviation of 10 g. Where does the posterior land? Whom would you have to convince of this prior before publishing the result?
// 4. In the wingspan model, an assistant copied the prior of the falcons for the intercept, a normal distribution centred on 600 with a standard deviation of 30. Run the model with this prior. Does the posterior reveal the mistake? Would it with three birds per group?
// 5. In the barley model, why is the standard deviation of the sites known so much less precisely than the residual standard deviation?
