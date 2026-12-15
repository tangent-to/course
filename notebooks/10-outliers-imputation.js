// ---
// title: 10 - Outliers and missing values
// id: course-10-outliers-imputation
// ---

// %% [markdown]
// # Outliers and missing values
//
// By the end of this chapter, you'll be able to:
//
// - detect outliers in one variable at a time, and in several variables at once
// - decide whether to correct, remove or keep an outlier
// - describe how values went missing, and why it matters
// - impute missing values, and check the quality of an imputation
//
// Data are collected at different scales, on different sites, by different people, sometimes over several years. Most tables therefore contain missing values and outliers, from all sorts of sources ([Alameddine et al., 2010](https://ascelibrary.org/doi/10.1061/%28ASCE%29EE.1943-7870.0000271)). They should be dealt with before the analysis: ignoring them can cost precision, and can strongly bias the models ([Filzmoser et al., 2008](https://doi.org/10.1016/j.cageo.2007.05.011)).
//
// We'll start with outliers, because an outlier left in the table can pull an imputation in an unexpected direction.
//
// > **Note.** The R version of this chapter was originally written by Zonlehoua Coulibali, who kindly agreed to contribute to these course notes.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as Plot from '@observablehq/plot@0.6.19';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [markdown]
// We'll work with the penguins of Chapter 5: the 333 penguins of known sex. The columns `beak` and `depth` are the length and the depth of the beak, `flipper` is the length of the flipper, all three in millimetres, and `mass` is the body mass in grams.

// %% [javascript]
const url = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json";
const raw = await fetch(url).then((response) => response.json());
const penguins = raw
  .filter((d) => d.Sex === "MALE" || d.Sex === "FEMALE")
  .map((d) => ({
    species: d.Species,
    sex: d.Sex,
    beak: d["Beak Length (mm)"],
    depth: d["Beak Depth (mm)"],
    flipper: d["Flipper Length (mm)"],
    mass: d["Body Mass (g)"]
  }));
const columns = ["beak", "depth", "flipper", "mass"];
penguins[0]

// %% [markdown]
// This table is clean. To see whether the methods find errors, we need errors whose location we know, so let's plant four of them. The first three copy a real penguin and spoil one of its values, as a data entry error would. The fourth is an invented Adélie, whose values are all plausible taken one at a time. The column `note` describes each error. The detection methods never read it.

// %% [javascript]
const planted = [
  { ...penguins[0], mass: 37500, note: "mass typed with an extra zero" },
  { ...penguins[1], flipper: 18.6, note: "flipper in cm, not mm" },
  { ...penguins[2], beak: 403, note: "beak with a lost decimal point" },
  {
    species: "Adelie", sex: "MALE",
    beak: 38, depth: 21, flipper: 228, mass: 3400,
    note: "invented Adelie"
  }
];
const dirty = [...penguins.map((d) => ({ ...d, note: "" })), ...planted];
planted

// %% [markdown]
// ## Outliers
//
// In one variable, an outlier is an observed value that seems abnormal compared with the values of the other observations. In several variables, an outlying observation doesn't share the relations between the variables that the rest of the population shows ([Planchon, 2005](https://www.researchgate.net/publication/26406403_Traitement_des_valeurs_aberrantes_concepts_actuels_et_tendances_generales)).
//
// Outliers have three origins ([Barnett and Lewis, 1994](https://www.wiley.com/en-us/Outliers+in+Statistical+Data%2C+3rd+Edition-p-9780471930945)):
//
// - the **natural variability** of the population, rare but real;
// - **measurement errors**, from the method, the instrument, the rounding or the recording;
// - **execution errors**, made while handling or assembling the data.
//
// We look for outliers to decide whether to remove them, keep them or correct them. An extreme value can come from an unusual event that is nonetheless worth studying: in that case, keep it.
//
// ### One variable at a time
//
// Graphics are the first detection tool. A boxplot draws, for each group, a box from the first to the third quartile, with the median inside. Points far from the box are drawn individually.
//
// Look for outliers within each species. If you pooled the masses of bees of different species caught in the same traps, you'd risk discarding a whole species that is smaller or larger than the others.

// %% [javascript]
Plot.plot({
  marginLeft: 70,
  x: { label: "Flipper length (mm)", grid: true },
  y: { label: null },
  marks: [Plot.boxX(dirty, { x: "flipper", y: "species" })]
})

// %% [markdown]
// The flipper measured in centimetres, at 18.6, sits alone far to the left of the Adélies. The other Adélies have flippers between 172 and 210 mm.
//
// #### The interquartile rule
//
// According to the classic definition of a boxplot, a value $x$ is an outlier if
//
// $$
// x < Q_{25\%} - 1.5 \times IQR \quad \text{or} \quad x > Q_{75\%} + 1.5 \times IQR,
// $$
//
// where $Q_{25\%}$ and $Q_{75\%}$ are the first and third quartiles, and $IQR$ is the distance between them. The quartiles and the multiplier of 1.5 are arbitrary. The function is simple enough to write ourselves. The cell below applies it to each column, within each species, and lists the values it flags.

// %% [javascript]
const iqrOutliers = (rows, column) => {
  const values = rows.map((d) => d[column]);
  const q1 = ds.core.math.quantile(values, 0.25);
  const q3 = ds.core.math.quantile(values, 0.75);
  const limit = 1.5 * (q3 - q1);
  return rows.filter((d) => d[column] < q1 - limit || d[column] > q3 + limit);
};
Object.entries(Object.groupBy(dirty, (d) => d.species)).flatMap(([species, rows]) =>
  columns.flatMap((column) =>
    iqrOutliers(rows, column).map((d) => ({
      species, column, value: d[column], note: d.note
    }))
  )
)

// %% [markdown]
// The rule flags 10 values, and the four planted errors are among them. The invented Adélie is caught by its flipper of 228 mm: a plausible flipper for a Gentoo, but longer than any Adélie flipper. Looking within each species made the difference.
//
// The six other flagged values belong to real penguins, such as an Adélie flipper of 172 mm or a Chinstrap of 2,700 g. They're unusual, not wrong.
//
// #### The Z score
//
// The Z score is the distance from the mean, measured in standard deviations. A value 3 standard deviations from the mean has a Z score of 3. There's no standard limit: it's your decision, but 3 is a common choice.

// %% [javascript]
Object.entries(Object.groupBy(dirty, (d) => d.species)).flatMap(([species, rows]) =>
  columns.flatMap((column) => {
    const mean = ds.core.math.mean(rows.map((d) => d[column]));
    const sd = ds.core.math.sd(rows.map((d) => d[column]));
    return rows
      .filter((d) => Math.abs(d[column] - mean) / sd > 3)
      .map((d) => ({ species, column, value: d[column], note: d.note }));
  })
)

// %% [markdown]
// The Z score flags only four values: the three data entry errors, and the longest Gentoo beak, at 59.6 mm. It misses the invented Adélie.
//
// The errors themselves are to blame. A mass of 37,500 g inflates the mean and the standard deviation of the Adélies, and the other values look closer to the mean than they are. The interquartile rule resists this better, because quartiles hardly move when a few values are extreme.
//
// ### Several variables at once
//
// The invented Adélie would have escaped us if we had looked at all the penguins together, without separating the species. Its beak depth of 21 mm and its flipper of 228 mm both lie within the range of the whole table. What makes it strange is the combination. The figure shows the beak depth against the flipper length of the real penguins, with the invented Adélie as a red cross.

// %% [javascript]
Plot.plot({
  grid: true,
  color: { legend: true },
  x: { label: "Flipper length (mm)" },
  y: { label: "Beak depth (mm)" },
  marks: [
    Plot.dot(penguins, { x: "flipper", y: "depth", fill: "species", r: 2.5 }),
    Plot.dot([planted[3]], {
      x: "flipper", y: "depth", symbol: "times", stroke: "red", r: 8
    })
  ]
})

// %% [markdown]
// Among penguins, deep beaks go with short flippers. The red cross has the deep beak of an Adélie and the long flippers of a Gentoo. It sits alone, far from the three clouds.
//
// #### The Mahalanobis distance
//
// Methods based on distances detect outliers by calculating the distance between each observation and the centre of the data, usually the Mahalanobis distance:
//
// $$
// \mathscr{M} = \sqrt{(\vec{x}-\vec{\mu})^T S^{-1} (\vec{x}-\vec{\mu})},
// $$
//
// where $\vec{\mu}$ is the multivariate mean and $S$ is the variance-covariance matrix. Because it uses the covariances, the distance grows when an observation contradicts the correlations between the variables, as the red cross does.
//
// When the data follow a normal distribution, the squared distances follow a $\chi^2$ distribution with as many degrees of freedom as there are variables. By convention, an observation whose squared distance exceeds the 97.5% quantile of that distribution is considered an outlier ([Filzmoser et al., 2005](https://doi.org/10.1016/j.cageo.2004.11.013)). With our four variables, that limit is $\chi^2_{4;\,0.975} \approx 11.1$.
//
// The cell below calculates the squared distance of each of the 337 rows and draws it, on a logarithmic scale, with the limit as a dashed line. The planted errors are in red.

// %% [javascript]
const detector = new ds.ml.MahalanobisDistance({ contamination: 0.012 })
  .fit({ data: dirty, columns });
const squared = detector
  .score_samples({ data: dirty, columns })
  .map((score) => score * score);
const limit = proba.chi2.quantile(0.975, { k: 4 });
Plot.plot({
  height: 300,
  grid: true,
  x: { label: "Row" },
  y: { type: "log", label: "Squared Mahalanobis distance" },
  color: { legend: true, domain: ["real", "planted"], range: ["#999", "red"] },
  marks: [
    Plot.ruleY([limit], { strokeDasharray: "4,4" }),
    Plot.dot(dirty, {
      x: (d, i) => i,
      y: (d, i) => squared[i],
      fill: (d) => (d.note ? "planted" : "real"),
      r: (d) => (d.note ? 5 : 2)
    })
  ]
})

// %% [markdown]
// Four rows exceed the limit, and they're the four planted errors. The three data entry errors reach squared distances between 146 and 318. The invented Adélie, at 12.5, barely exceeds the limit. No real penguin goes beyond 5.7.
//
// The invented Adélie barely passes because the other errors inflate the variance-covariance matrix, which shrinks every distance. Robust estimators of the centre and of the covariance, such as the minimum covariance determinant, resist this effect ([Filzmoser et al., 2008](https://doi.org/10.1016/j.cageo.2007.05.011)). `ds` doesn't offer them yet.
//
// In practice, `ds` doesn't ask you for a limit. Each detector takes an option `contamination`: the share of observations to flag.
//
// The detector doesn't find out how many outliers the table holds. You tell it how many to flag, and it flags the most distant ones. The folded cell below defines a small function, `detect`, which runs a detector and returns the number of flagged rows and the notes of the planted errors among them.

// %% [javascript] #collapse-cell
const detect = (model, rows) => {
  const result = model.fit_transform({ data: rows, columns });
  const flagged = result.filter((d) => d.outlier === -1);
  return {
    flagged: flagged.length,
    planted: flagged.filter((d) => d.note).map((d) => d.note)
  };
};

// %% [markdown]
// The table holds 4 errors in 337 rows, or 1.2%. Let's flag 1.2% of the rows, then 5%.

// %% [javascript]
const mahalanobis = (share) =>
  new ds.ml.MahalanobisDistance({ contamination: share });
({
  at1percent: detect(mahalanobis(0.012), dirty),
  at5percent: detect(mahalanobis(0.05), dirty)
})

// %% [markdown]
// At 1.2%, the Mahalanobis distance flags exactly the four planted errors. At 5%, it flags 16 rows: the four errors and 12 real penguins.
//
// What are those real penguins? The cell below flags 5% of the clean table, which contains no error at all, and draws the flagged penguins in red.

// %% [javascript]
const cleanFlags = mahalanobis(0.05).fit_transform({ data: penguins, columns });
Plot.plot({
  grid: true,
  color: { legend: true, domain: ["kept", "flagged"], range: ["#bbb", "red"] },
  x: { label: "Flipper length (mm)" },
  y: { label: "Beak depth (mm)" },
  marks: [
    Plot.dot(cleanFlags, {
      x: "flipper", y: "depth", r: 2.5,
      fill: (d) => (d.outlier === -1 ? "flagged" : "kept")
    })
  ]
})

// %% [markdown]
// The detector flagged 16 penguins in a table with no error, because we asked it to. Some sit at the edges of the clouds. Others sit inside, because they're unusual in the two variables that the figure doesn't show, such as a Chinstrap with a beak of 58 mm. They're unusual penguins, not errors, and removing them without looking would remove real observations.
//
// This figure shows two of the four variables. To see the four at once, we can project the penguins on the biplot of a principal component analysis, covered in Chapter 9. We use scaling 1, which preserves the distances between the points.

// %% [javascript]
const pca = new ds.mva.PCA({ scale: true, center: true, scaling: 1 })
  .fit({ data: penguins, X: columns });
ds.plot
  .ordiplot(pca.model, {
    colorBy: cleanFlags.map((d) => (d.outlier === -1 ? "flagged" : "kept"))
  })
  .show(Plot)

// %% [markdown]
// The first two axes keep 88% of the variation. Several flagged penguins still sit inside the cloud: what makes them unusual lies along the third and fourth axes, which carry the remaining 12% and which the biplot doesn't show. A biplot helps you examine flagged observations, but a point that looks ordinary on it isn't necessarily ordinary.
//
// A flagged row is a row to examine. You can then correct it, by going back to the field notebook (37,500 g is 3,750 g with an extra zero), remove it if the value can't be recovered, or keep it if nothing shows an error. Whatever you decide, report it.
//
// #### Other detectors
//
// The Mahalanobis distance assumes that the data form a single, roughly normal cloud. Two other detectors don't. An **isolation forest** cuts the table at random values of random variables, again and again, until each row stands alone: an outlier is isolated after only a few cuts. The **local outlier factor** compares the density of the points around an observation with the density around its neighbours.

// %% [javascript]
const forest = (share) =>
  new ds.ml.IsolationForest({ contamination: share, random_state: 1 });
const local = (share) =>
  new ds.ml.LocalOutlierFactor({ contamination: share, n_neighbors: 20 });
({
  forestAt1percent: detect(forest(0.012), dirty),
  localAt1percent: detect(local(0.012), dirty)
})

// %% [markdown]
// At 1.2%, the local outlier factor catches the three data entry errors and misses the invented Adélie. The isolation forest, with `random_state: 1`, catches three of the four errors and misses the flipper measured in centimetres. The forest draws its cuts at random, so another seed gives another answer: over the seeds 1 to 10, it catches all four errors twice, misses the flipper five times and misses the invented Adélie three times. The option `random_state` makes a result repeatable, not right.
//
// No detector is best in every case. The Mahalanobis distance won here because the invented Adélie contradicts a correlation, which is exactly what it measures.
//
// ## Missing values
//
// A missing value is a value we don't have, although it would be useful for the analysis if we had observed it ([Little and Rubin, 2002](https://onlinelibrary.wiley.com/doi/book/10.1002/9781119013563)). It may have been lost while collecting or recording the data, not measured because an instrument failed, impossible to measure because the subject disappeared (an animal died, a field wasn't harvested), discarded because of a contamination, or simply forgotten.
//
// Let's go back to the original table of 344 penguins, before we removed anything. The figure below draws one row per penguin and one column per variable. Missing values are in red.

// %% [javascript]
const rawColumns = [
  "Beak Length (mm)", "Beak Depth (mm)", "Flipper Length (mm)",
  "Body Mass (g)", "Sex"
];
Plot.plot({
  height: 400,
  marginLeft: 10,
  y: { axis: null },
  x: { label: null },
  color: { legend: true, domain: ["present", "missing"], range: ["#ddd", "red"] },
  marks: [
    Plot.cell(
      raw.flatMap((d, i) => rawColumns.map((column) => ({
        row: i,
        column,
        state: d[column] === null || d[column] === "." ? "missing" : "present"
      }))),
      { x: "column", y: "row", fill: "state", inset: 0 }
    )
  ]
})

// %% [markdown]
// Two penguins have no measurement at all, only a species and an island. Nine others lack their sex, eight of them as an empty value and one as a dot, an entry error. In Chapter 5, we removed these 11 rows to keep the complete cases.
//
// ### Why the values are missing
//
// How the values went missing matters more than how many are missing ([Little and Rubin, 2002](https://onlinelibrary.wiley.com/doi/book/10.1002/9781119013563)).
//
// - The values are **missing completely at random** (MCAR) when the chance that a value is missing depends neither on the observed values nor on the missing ones. Analyses of the complete cases are then valid, but less precise.
// - The values are **missing at random** (MAR) when the chance that a value is missing depends on the observed values only. Imputation methods rely on this mechanism.
// - The values are **missing not at random** (MNAR) when the chance that a value is missing depends on the missing value itself. The estimates will be biased, whatever the method ([Collins et al., 2001](https://doi.org/10.1037/1082-989X.6.4.330)).
//
// ### Removing the incomplete rows
//
// The simplest treatment consists of removing every row that has at least one missing value. It's the most widely used, but it's only safe when the values are missing completely at random and when few rows are removed ([Davey et al., 2001](https://www.jstor.org/stable/3069628)). Sometimes, it's better to sacrifice a column that has many missing values in order to keep the rows.
//
// ### Imputing the missing values
//
// Imputation replaces each missing value with a plausible value, such as the mean of the observed values, a value predicted by a regression, or the values of the most similar observations.
//
// To judge an imputation, we need to know the values we're imputing. Let's hide the body mass of 40 penguins taken at random from the clean table, which is 12% of the rows.

// %% [javascript]
const rng = proba.createRng(8);
const order = rng.shuffle(Array.from({ length: penguins.length }, (_, i) => i));
const hidden = new Set(order.slice(0, 40));
const holes = penguins.map((d, i) =>
  hidden.has(i) ? { ...d, mass: null } : { ...d }
);
holes.filter((d) => d.mass === null).length

// %% [markdown]
// Let's fill the holes with four methods:
//
// - the **mean** of the observed masses;
// - the mean of the observed masses **of the same species**;
// - an **iterative imputation**, which predicts each incomplete column from the other columns with a regression, and repeats until the predictions stabilize (the MICE algorithm);
// - the **five nearest neighbours**: the five penguins whose other measurements are closest, whose masses are averaged.
//
// For each method, the cell displays the mean error on the 40 hidden masses, in grams.

// %% [javascript]
const imputed = {
  mean: new ds.ml.SimpleImputer({ strategy: "mean" })
    .fit_transform({ data: holes }),
  "mean of the species": new ds.ml.SimpleImputer({ strategy: "mean" })
    .fit_transform({ data: holes, group: "species" }),
  iterative: new ds.ml.IterativeImputer({ max_iter: 10 })
    .fit_transform({ data: holes }),
  "nearest neighbours": new ds.ml.KNNImputer({ n_neighbors: 5 })
    .fit_transform({ data: holes })
};
Object.entries(imputed).map(([method, filled]) => ({
  method,
  meanError: ds.core.math.mean([...hidden].map((i) =>
    Math.abs(filled[i].mass - penguins[i].mass)))
}))

// %% [markdown]
// The mean of all the penguins misses by 713 g on average, and the mean of the species by 343 g. The iterative imputation misses by 270 g, and the nearest neighbours by 224 g.
//
// The figure draws, for each method, the imputed mass against the true mass of the 40 hidden penguins. A perfect imputation would put every point on the diagonal.

// %% [javascript]
Plot.plot({
  grid: true,
  x: { label: "True mass (g)" },
  y: { label: "Imputed mass (g)" },
  fx: { label: null },
  marks: [
    Plot.line([[2700, 2700], [6300, 6300]], { stroke: "#999" }),
    Plot.dot(
      Object.entries(imputed).flatMap(([method, filled]) =>
        [...hidden].map((i) => ({
          method,
          truth: penguins[i].mass,
          imputation: filled[i].mass
        }))
      ),
      { x: "truth", y: "imputation", fx: "method", r: 2.5 }
    )
  ]
})

// %% [markdown]
// Imputing with the mean gives every hidden penguin the same mass, 4,213 g: a horizontal line of points. The mean of the species gives three lines, one per species. The two other methods follow the diagonal, the nearest neighbours most closely.
//
// > 😱 **Watch out.** An imputed value isn't a measurement. The figure below compares the distribution of the true masses with the distribution of the masses after imputing with the mean.

// %% [javascript]
Plot.plot({
  height: 300,
  y: { grid: true },
  fy: { label: null },
  x: { label: "Body mass (g)" },
  marks: [
    Plot.rectY(
      [
        ...penguins.map((d) => ({ table: "measured", mass: d.mass })),
        ...imputed.mean.map((d) => ({ table: "imputed with the mean", mass: d.mass }))
      ],
      Plot.binX({ y: "count" }, { x: "mass", fy: "table", thresholds: 30 })
    )
  ]
})

// %% [markdown]
// The 40 imputed masses form a spike in the middle of the distribution. The spread of the masses shrinks: the standard deviation goes from 805 g to 756 g. With a narrower spread, the tests of Chapter 5 become too confident, on the strength of values that nobody measured. Mark the imputed values in a column, and report how many there are.
//
// ### When the values are missing not at random
//
// So far, the masses were hidden at random. Now suppose a scale that can't weigh more than 5.3 kg. The masses of the heaviest penguins go missing because of what they are. Let's hide the masses of the 40 heaviest penguins, and impute them with the mean and with the iterative imputation.

// %% [javascript]
const byMass = Array.from({ length: penguins.length }, (_, i) => i)
  .sort((a, b) => penguins[b].mass - penguins[a].mass);
const heaviest = new Set(byMass.slice(0, 40));
const topless = penguins.map((d, i) =>
  heaviest.has(i) ? { ...d, mass: null } : { ...d }
);
const toplessByMean = new ds.ml.SimpleImputer({ strategy: "mean" })
  .fit_transform({ data: topless });
const toplessByModel = new ds.ml.IterativeImputer({ max_iter: 10 })
  .fit_transform({ data: topless });
const heavy = [...heaviest];
({
  truth: ds.core.math.mean(heavy.map((i) => penguins[i].mass)),
  mean: ds.core.math.mean(heavy.map((i) => toplessByMean[i].mass)),
  iterative: ds.core.math.mean(heavy.map((i) => toplessByModel[i].mass))
})

// %% [markdown]
// The 40 hidden penguins weigh 5,660 g on average. The mean gives them 4,009 g, and the iterative imputation 5,097 g. The figure compares the true masses of these 40 penguins with the masses imputed by the iterative imputation.

// %% [javascript]
Plot.plot({
  height: 250,
  y: { grid: true },
  fy: { label: null },
  x: { label: "Body mass (g)" },
  marks: [
    Plot.rectY(
      [
        ...heavy.map((i) => ({ table: "true", mass: penguins[i].mass })),
        ...heavy.map((i) => ({ table: "imputed", mass: toplessByModel[i].mass }))
      ],
      Plot.binX({ y: "count" }, { x: "mass", fy: "table", thresholds: 20 })
    )
  ]
})

// %% [markdown]
// The iterative imputation does better than the mean, because these penguins have long flippers, and long flippers predict a high mass. It still falls short: the table no longer contains any penguin above 5.3 kg, so no method can learn that such penguins exist.
//
// No calculation detects this problem. The completed table looks plausible. The reason why the values are missing lies outside the table, in how the data were collected, and only someone who knows it can raise the question.
//
// ## Exercises
//
// 1. A detector flags three rows in a table of river flows: a negative flow, a flow of zero in August, and a flow ten times the usual on the day after a storm. What would you do with each row, and what would you check first?
// 2. A report states that "the algorithm identified 5% of the records as anomalies, which were removed". What two questions would you ask the authors?
// 3. A table of patients lacks 15% of the blood pressure values. Describe the test you'd run before choosing a method to fill them.
// 4. In a survey, 30% of the respondents left the question on their income empty. An assistant proposes to impute it with the nearest neighbours. What do you need to know before you accept?
