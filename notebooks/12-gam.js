// ---
// title: 12 - Generalized additive models
// id: course-12-gam
// ---


// %% [markdown]
// # Generalized additive models
//
// By the end of this chapter, you'll be able to:
//
// - recognize a relationship that a straight line describes badly
// - control how much a smooth curve may bend, and explain why more flexibility isn't better
// - read the effective degrees of freedom of a smooth term
// - read a fitted curve and its confidence interval, and say where the model knows little
//
// Linear regression assumes that relationships are straight lines. Real data rarely cooperate. At the edge between statistics and machine learning, a generalized additive model (GAM) tackles this with its flexibility, its interpretability and its statistical rigour. A GAM adds up smooth functions $f_j$ of individual variables:
//
// $$
// y = \beta_0 + f_1(x_1) + f_2(x_2) + \dots + f_p(x_p) + \epsilon
// $$
//
// GAMs are a middle ground between statistics and machine learning. The smooth functions can be tested against a null hypothesis, they're more transparent than most machine learning algorithms, and they're flexible enough to follow complex patterns.
//
// The GAMs of `tangent/ds` were inspired by the R package `mgcv` and by Noam Ross's course [GAMs in R](https://noamross.github.io/gams-in-r-course/). They're not as complete as `mgcv`, but they offer several kinds of basis (cubic regression splines, P-splines, B-splines), automatic selection of the smoothness (GCV and REML) and statistical inference (effective degrees of freedom, *p*-values, confidence intervals).
//
// Because the model adds the functions, the effect of one variable is the same whatever the values of the others. We'll come back to this assumption at the end of the chapter.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as proba from '@tangent.to/proba@0.2.5';
import * as Plot from '@observablehq/plot@0.6.19';

// %% [markdown]
// ## Non-linear regression
//
// Let's start with a curve we know: a sine wave, a classic non-linear pattern on which linear regression fails. The cell below draws 100 equally spaced values of $x$ between 0 and $2\pi$, calculates $\sin(x)$, and adds a random error from a normal distribution with a mean of 0 and a standard deviation of 0.3. The number 5 in `proba.createRng(5)` is the seed that makes the sample reproducible. The table `points` keeps the true value, `truth`, and the observed value, `y`.
//
// The red curve is $\sin(x)$, and the points are the observations.

// %% [javascript]
const rng = proba.createRng(5);
const noise = () => proba.normal.sample({ mu: 0, sigma: 0.3 }, rng);
const points = Array.from({ length: 100 }, (_, i) => {
  const x = (i / 99) * 2 * Math.PI;
  return { x, truth: Math.sin(x), y: Math.sin(x) + noise() };
});
Plot.plot({
  grid: true,
  marks: [
    Plot.dot(points, { x: "x", y: "y" }),
    Plot.line(points, { x: "x", y: "truth", stroke: "red" })
  ]
})

// %% [markdown]
// The points follow the wave, scattered around it. In a real analysis, you'd see only the points, never the red curve.
//
// The folded cell below defines two functions. `fitCurve` fits a GAM to the points with the settings we give it. `judge` returns three numbers for a fitted model:
//
// - `r2`, the proportion of the variation of the observations that the model accounts for;
// - `flexibilityUsed`, the effective degrees of freedom of the fit, explained below;
// - `distanceFromTruth`, the root mean squared error between the fitted curve and the red curve. Only `judge` uses the column `truth`.

// %% [javascript] #collapse-cell
const fitCurve = (settings) =>
  new ds.ml.GAMRegressor(settings).fit({ data: points, X: ["x"], y: "y" });

const judge = (model) => {
  const fitted = model.predict({ data: points });
  const squares = points.map((d, i) => (fitted[i] - d.truth) ** 2);
  return {
    r2: model.gam.r2,
    flexibilityUsed: model.gam.edf,
    distanceFromTruth: Math.sqrt(ds.core.math.mean(squares))
  };
};

// %% [markdown]
// ### How flexible should the curve be?
//
// A **cubic spline** cuts the horizontal axis into intervals and fits a polynomial of degree three in each one. At each join, called a *knot*, the two pieces agree in height, in slope and in curvature, so the curve has no corners. `GAMRegressor` builds the spline as a weighted sum of functions called *basis functions*. The option `nSplines` sets their number: the more functions, the more the curve can bend.
//
// Let's try 4, 10 and 40 basis functions.

// %% [javascript]
[4, 10, 40].map((nSplines) => ({
  nSplines,
  ...judge(fitCurve({ nSplines }))
}))

// %% [markdown]
// With 4 basis functions, the model accounts for 84% of the variation, and the curve lies 0.064 from the truth. With 40, it accounts for 91% of the variation, but its distance from the truth more than triples, to 0.200.
//
// The model with 40 functions has the best $R^2$ and the worst curve. Its extra bends follow the random errors that we added to $\sin(x)$. This is **overfitting**: too little smoothing misses real patterns, too much flexibility fits the noise.
//
// ### Smoothing the curve
//
// In a real analysis, there's no column `truth` to choose between these models. Instead, we give the model enough basis functions, and we penalize the bends. The penalty adds up the squared curvature of the curve, multiplied by a **smoothing parameter**: the larger it is, the smoother the curve. A straight line costs nothing. The option `smoothMethod` estimates the smoothing parameter in one of two ways:
//
// - `GCV`, generalized cross-validation, approximates the error made on observations left out of the fit. It's fast and general.
// - `REML`, restricted maximum likelihood, treats the bending coefficients as random effects, as in the mixed models of Chapter 5. Use it when the inference matters.

// %% [javascript]
["GCV", "REML"].map((smoothMethod) => ({
  smoothMethod,
  ...judge(fitCurve({ nSplines: 40, smoothMethod }))
}))

// %% [markdown]
// With the penalty, the 40 basis functions give a curve 0.053 from the truth with GCV, and 0.068 with REML, about as close as the best of the three unpenalized models (0.064).
//
// The column `flexibilityUsed` gives the **effective degrees of freedom** (EDF), counting the intercept. Without a penalty, it equals the number of basis functions. With the penalty, the 40 functions use the equivalent of 7.0 with GCV and 8.5 with REML. The EDF tells how wiggly a smooth is: about 1 is almost a straight line, 2 or 3 a modest curvature, and more than 5 a complex shape.
//
// Change the seed in `proba.createRng(5)` and run the cells again: the sine wave stays the same, but the noise changes, and so do the fits.
//
// ### The uncertainty of the curve
//
// The blue curve is the REML fit. The shaded band is its approximate 95% confidence interval at each value of $x$.

// %% [javascript]
const smooth = fitCurve({ nSplines: 40, smoothMethod: "REML" });
const band = smooth
  .predictWithInterval({ data: points }, 0.95)
  .map((d, i) => ({ ...d, x: points[i].x }));
Plot.plot({
  grid: true,
  marks: [
    Plot.areaY(band, { x: "x", y1: "lower", y2: "upper", fillOpacity: 0.2 }),
    Plot.dot(points, { x: "x", y: "y", r: 2 }),
    Plot.line(points, { x: "x", y: "truth", stroke: "red" }),
    Plot.line(band, { x: "x", y: "fitted", stroke: "blue" })
  ]
})

// %% [markdown]
// The red curve stays inside the band at all 100 positions, whereas 55 of the 100 observations fall outside it. The band concerns the mean of $y$, which is $\sin(x)$, not individual observations. To predict a new observation, you'd also have to account for the scatter around the mean, here a standard deviation of 0.3.
//
// The interval is *pointwise*: the 95% applies to each value of $x$ taken separately, not to the whole curve at once.
//
// ## Fuel economy and engine power
//
// Let's move to real data: cars sold in the 1970s and early 1980s. We keep the cars for which we know the distance travelled per gallon of fuel (`mpg`) and the engine power in horsepower (`power`), and we also keep the weight in pounds (`weight`).

// %% [javascript]
const url = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/cars.json";
const raw = await fetch(url).then((response) => response.json());
const cars = raw
  .filter((d) => d.Miles_per_Gallon !== null && d.Horsepower !== null)
  .map((d) => ({
    mpg: d.Miles_per_Gallon,
    power: d.Horsepower,
    weight: d.Weight_in_lbs
  }));
({ kept: cars.length, of: raw.length, first: cars[0] })

// %% [markdown]
// 392 of the 406 cars qualify. The first weighs 3,504 pounds, has a 130 hp engine, and travels 18 miles per gallon.
//
// If you're used to litres per 100 km, note that miles per gallon put the distance on top: the cars near the top of the figure are the most economical.

// %% [javascript]
Plot.plot({
  grid: true,
  x: { label: "Engine power (horsepower)" },
  y: { label: "Fuel economy (miles per gallon)" },
  marks: [Plot.dot(cars, { x: "power", y: "mpg", r: 2.5 })]
})

// %% [markdown]
// Among the cars with little power, fuel economy drops quickly as power increases. Among the powerful cars, the drop is less steep.
//
// Let's estimate the mean fuel economy at 50, 100, 150 and 200 hp with a straight line first.

// %% [javascript]
const powers = [50, 100, 150, 200].map((power) => ({ power }));
const line = new ds.stats.GLM({ family: "gaussian", link: "identity" })
  .fit("mpg ~ power", cars);
line.predict({ data: powers })

// %% [markdown]
// The line predicts 32.0, 24.2, 16.3 and 8.4 miles per gallon: it removes 7.9 miles per gallon for every 50 hp, wherever we are on the scale.
//
// Let's do the same with a GAM of 10 basis functions, smoothed by REML.

// %% [javascript]
const curve = new ds.ml.GAMRegressor({ nSplines: 10, smoothMethod: "REML" })
  .fit({ data: cars, X: ["power"], y: "mpg" });
curve.predict({ data: powers })

// %% [markdown]
// The curve predicts 35.5, 21.8, 15.1 and 12.9 miles per gallon. Going from 50 to 100 hp costs 13.7 miles per gallon, and going from 150 to 200 hp costs only 2.2.
//
// ### Reading the summary
//
// GAMs provide rich information for statistical inference. The function `report` extracts the $R^2$ of the model, and the EDF and *p*-value of each smooth term. Here there's one term, `s(power)`.

// %% [javascript]
const report = (model) => {
  const summary = model.summary();
  return {
    r2: summary.rSquared,
    curves: summary.smoothTerms.map((d) => ({
      curve: d.term,
      flexibilityUsed: d.edf,
      pValue: d.pValue
    }))
  };
};
report(curve)

// %% [markdown]
// The model accounts for 70% of the variation in fuel economy. The smooth term uses 5.5 effective degrees of freedom; this count excludes the intercept, so a straight line would use 1. The data call for a curve.
//
// The *p*-value is too small to be distinguished from zero. It tests the hypothesis that `s(power)` contributes nothing to the model. A small *p*-value doesn't guarantee that the effect is real: it says that the data would be unlikely if the term contributed nothing. And a straight line with a slope would also give a small *p*-value, so this test doesn't tell us that a curve is needed: the EDF does.
//
// The figure superimposes the straight line (grey) and the curve (blue), with the 95% confidence band of the curve.

// %% [javascript]
const range = ds.core.math.range(46, 230, 2).map((power) => ({ power }));
const straight = line.predict({ data: range });
const curved = curve
  .predictWithInterval({ data: range }, 0.95)
  .map((d, i) => ({ ...d, power: range[i].power, line: straight[i] }));
Plot.plot({
  grid: true,
  x: { label: "Engine power (horsepower)" },
  y: { label: "Fuel economy (miles per gallon)" },
  marks: [
    Plot.areaY(curved, {
      x: "power", y1: "lower", y2: "upper", fillOpacity: 0.2
    }),
    Plot.dot(cars, { x: "power", y: "mpg", r: 2 }),
    Plot.line(curved, { x: "power", y: "line", stroke: "grey" }),
    Plot.line(curved, { x: "power", y: "fitted", stroke: "blue" })
  ]
})

// %% [markdown]
// Compared with the curve, the line passes above the points in the middle of the range and below them at both ends. At 200 hp, it predicts 4.5 miles per gallon less than the curve.
//
// The band widens on the right. At 100 hp, the interval goes from 21.0 to 22.6 miles per gallon. At 220 hp, it goes from 10.4 to 15.6, because only 10 cars have more than 200 hp. The model knows the left of the curve much better than the right.
//
// ## Multiple predictors
//
// GAMs naturally handle several variables, each with its own smooth. Cars with powerful engines also tend to be heavy, so part of what we attributed to the power may belong to the weight. Let's add a second smooth term, `s(weight)`.

// %% [javascript]
const twoCurves = new ds.ml.GAMRegressor({ nSplines: 10, smoothMethod: "REML" })
  .fit({ data: cars, X: ["power", "weight"], y: "mpg" });
report(twoCurves)

// %% [markdown]
// Together, the power and the weight account for 76% of the variation. The two terms use 4.6 and 3.2 effective degrees of freedom: both are curved, the weight a little less.
//
// Let's predict the fuel economy at the same four powers, for a car of the median weight in the sample, 2,803.5 pounds.

// %% [javascript]
const medianWeight = ds.core.math.median(cars.map((d) => d.weight));
twoCurves.predict({
  data: powers.map((d) => ({ ...d, weight: medianWeight }))
})

// %% [markdown]
// At the median weight, the model predicts 30.8, 22.8, 20.7 and 19.3 miles per gallon. From 50 to 200 hp, the drop is 11.5 miles per gallon, about half the 22.6 of the model without the weight.
//
// Be careful with this comparison. The 26 cars within 100 pounds of the median weight have engines between 82 and 122 hp, and the 11 cars with at least 200 hp all weigh 3,086 pounds or more. A car of median weight with 50 or 200 hp lies outside the data: the model **extrapolates**.
//
// ### The limit of an additive model
//
// Replace `medianWeight` with another weight in the cell above: the four predictions all move by the same amount, and the drop from 50 to 200 hp stays 11.5 miles per gallon. That's the additivity. A GAM has one function per variable, so the response to the power doesn't depend on the weight. If it did, we'd speak of an **interaction**, and we'd need a function of both variables.
//
// ### Does the curve predict better?
//
// As detectives, we wanted to know how fuel economy depends on power at equal weight. As oracles, we want to know whether the curves predict better. Let's estimate the mean absolute error of prediction by fivefold cross-validation, as in Chapter 11. The function `minusError` changes the sign of the error, because the cross-validation keeps the highest score; we change it back to read the error in miles per gallon.

// %% [javascript]
const folds = { k: 5, shuffle: true, seed: 1 };
const minusError = (model, X, y) => -ds.ml.metrics.mae(y, model.predict(X));
const gam = (X, y) =>
  new ds.ml.GAMRegressor({ nSplines: 10, smoothMethod: "REML" }).fit(X, y);
const straightLine = (X, y) =>
  new ds.stats.GLM({ family: "gaussian", link: "identity" }).fit(X, y);
const validate = (fit, X) => {
  const table = { data: cars, X, y: "mpg" };
  return -ds.ml.validation.crossValidate(fit, minusError, table, folds)
    .meanScore;
};
({
  line: validate(straightLine, ["power"]),
  curve: validate(gam, ["power"]),
  twoCurves: validate(gam, ["power", "weight"])
})

// %% [markdown]
// The straight line misses by about 3.8 miles per gallon on average, the curve by 3.2 and the two curves by 2.9. The folds are drawn at random; the option `seed` draws the same folds at every run. Another seed would change the numbers a little, but not the ranking of the three models.
//
// These errors apply to cars like those of the sample. For cars made after 1982, we'd need data on more recent cars.
//
// ## Classification
//
// GAMs work for classification too. In Chapter 5, a logistic regression related the log-odds of being a male to the mass of a Gentoo. A GAM replaces the straight line on the scale of the link by a sum of smooth functions: that's what makes it a *generalized* additive model.
//
// Let's use `GAMClassifier` to identify the species of a penguin from its four body measurements, with the same 233 training penguins and 100 test penguins as in Chapter 11. The cell displays the number of test penguins correctly identified.

// %% [javascript]
const penguinsUrl = url.replace("cars", "penguins");
const allPenguins = await fetch(penguinsUrl)
  .then((response) => response.json());
const measures = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
];
const sets = ds.ml.validation.trainTestSplit(
  {
    data: allPenguins.filter((d) => d.Sex === "MALE" || d.Sex === "FEMALE"),
    X: measures,
    y: "Species"
  },
  { ratio: 0.7, shuffle: true, seed: 42 }
);
const classifier = new ds.ml.GAMClassifier({ nSplines: 6, smoothMethod: "GCV" })
  .fit({ data: sets.train.data, X: measures, y: "Species" });
const guessed = classifier.predict({ data: sets.test.data, X: measures });
guessed.filter((species, i) => species === sets.test.data[i].Species).length

// %% [markdown]
// The model identifies 99 of the 100 test penguins, the same score as the nearest neighbours of Chapter 11. When the two methods are equally accurate, prefer the GAM if you need to explain how each measurement contributes.
//
// ## Practical tips
//
// GAMs are good at finding relationships that are clearly non-linear. They're interpretable, they lend themselves to statistical tests, and they work with small samples. There are better options when the variables interact, when there are many of them (more than 20), and when prediction alone matters.
//
// As for the settings:
//
// - **`nSplines`**: start with 4 to 8, increase if the residuals show patterns, and keep a smoothing penalty as a safeguard, since too many functions overfit.
// - **`smoothMethod`**: use no penalty (`null`) only if you're confident that `nSplines` is right, `GCV` for fast, general-purpose fits, and `REML` when the inference matters.
// - **`basis`**: `cr` (cubic regression splines, the default) suits most problems, but behaves badly at the edges of the data; `ps` (P-splines) and `bs` (B-splines) are other choices.
// - **`lambda`**: fixes the smoothing parameter yourself. Heavy smoothing tends towards a straight line.
//
// ## Exercises
//
// 1. A colleague fits a spline with 60 basis functions and no penalty to 80 observations, and obtains $R^2 = 0.98$. How would you choose the smoothing, and how would you estimate the prediction error with only these 80 observations?
// 2. In an additive model, one smooth term uses 1.0 effective degree of freedom, and another uses 8.7 out of 9 possible. What would you change for each term, and how would you check the result?
// 3. Find the most powerful car in the table. Compare the difficulty of predicting the fuel economy of a car of median weight at 300 hp and at 200 hp.
