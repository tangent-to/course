// ---
// title: 08 - Association and clustering
// id: course-08-clustering
// ---

// %% [markdown]
// # Association and clustering
//
// By the end of this chapter, you'll be able to:
//
// - measure differences between observations, and between variables
// - choose a measure of association suited to your data
// - carry out hierarchical and non-hierarchical clustering
// - judge a clustering, and choose a number of groups
//
// Data generally include several variables that must be analysed together. Techniques for analysing several variables at once have grown in number and in complexity, giving rise to numerical ecology, a field started by Pierre Legendre and Louis Legendre. Their book *Numerical Ecology* ([Legendre and Legendre, 2012](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0)), now in its third edition, remains a must for anyone interested in the mathematics behind the field. For a more applied approach, *Numerical Ecology with R* ([Borcard et al., 2011](https://link.springer.com/book/10.1007/978-1-4419-7976-6)) is an excellent guide.
//
// This chapter and the next one introduce three concepts.
//
// 1. **Associations** quantify the resemblance or the difference between two observations, or between two variables. With more than two observations or variables, we obtain association matrices.
// 2. **Clustering** gathers observations or variables into groups according to a measure of association.
// 3. **Ordination** puts order in data whose many variables make them hard to grasp, by reducing the number of axes. Chapter 9 covers it.
//
// In the terms of the introduction, we play the **explorer**: we don't test a hypothesis, we look for structure.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as d3 from 'd3@7.9.0';
import * as proba from '@tangent.to/proba@0.2.5';
import * as Plot from '@observablehq/plot@0.6.19';

// %% [markdown]
// ## Association
//
// We'll use the term *association* for any measure that quantifies the resemblance or the difference between two observations or two variables.
//
// Correlation and covariance measure associations between variables: this is the *R mode*. Similarity and distance measure associations between observations: this is the *Q mode*. A distance of 0 is measured between two identical observations, and the distance grows as the observations differ. A similarity of 0 indicates no association, and a similarity of 1 a perfect association. The dissimilarity is equal to 1 minus the similarity, and a distance can be obtained from it:
//
// $$
// distance = \sqrt{1 - similarity} = \sqrt{dissimilarity}
// $$
//
// For some similarity indices, the square root gives the distance Euclidean properties. For more details, see Table 7.2 of [Legendre and Legendre (2012)](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0).
//
// Association matrices are square, with as many rows and columns as there are observations (Q mode) or variables (R mode). The diagonal holds the association of each observation with itself: 0 for a distance, 1 for a similarity.
//
// > **Information: the double zeros.** A zero doesn't always carry the same information. For a continuous measurement, such as a copper concentration, two zeros mean two values below the detection limit: the two samples resemble each other. For counts or presence-absence data, two sites where no polar bear was seen don't necessarily share a similar niche: there are many ecological and methodological reasons why a species may go unobserved. Continuous data call for *symmetric* measures of association, and counts or occurrences for *asymmetric* measures, which ignore double zeros. Mixed data add a further challenge.
//
// We'll follow the convention of vegan, the R package for numerical ecology, and calculate dissimilarities, not similarities. There's a lot of confusion in the literature about the names of the dissimilarities, which isn't the case for distances, whose names are well established. In the following sections, a lowercase $d$ denotes a dissimilarity and an uppercase $D$ a distance.
//
// ### Abundance data
//
// Abundance is the count of the species observed, while occurrence is the presence or absence of a species. The table below holds abundance data: one row per site, one column per bird species.

// %% [javascript]
const birds = [
  "Chipping Sparrow", "Red-breasted Nuthatch", "Ruby-throated Hummingbird",
  "Blue Jay", "Song Sparrow", "American Goldfinch", "White-throated Sparrow",
  "Black-capped Chickadee", "Bohemian Waxwing"
];
const abundance = [
  [1, 1, 0, 3, 1, 0, 1, 20, 66],
  [0, 0, 1, 2, 0, 9, 0, 1, 0],
  [0, 0, 0, 0, 5, 6, 0, 1, 0],
  [3, 0, 0, 0, 2, 0, 0, 0, 0]
];
const sites = ["1", "2", "3", "4"];
abundance.map((row, i) => ({
  site: sites[i],
  ...Object.fromEntries(birds.map((bird, j) => [bird, row[j]]))
}))

// %% [markdown]
// The **Bray-Curtis dissimilarity** is asymmetric. It's also called the Steinhaus, Czekanowski or Sørensen index. Make sure you agree on the method you're referring to: the equation removes all ambiguity. The Bray-Curtis dissimilarity between sites A and B is calculated as follows.
//
// $$
// d_{AB} = \frac{\sum_i \left| A_i - B_i \right|}{\sum_i \left( A_i + B_i \right)}
// $$
//
// The function `distanceMatrix` of `ds` calculates the association between every pair of rows, with the measure we give it.

// %% [javascript]
const brayCurtis = ds.ml.distances.distanceMatrix(abundance, "braycurtis");
brayCurtis

// %% [markdown]
// The Bray-Curtis dissimilarity is often used in the literature. However, the original version of Bray-Curtis isn't quite metric (it's semimetric). The **Ruzicka dissimilarity**, a variant of the Jaccard dissimilarity for abundance data, is metric, and should probably be preferred to Bray-Curtis ([Oksanen, 2006](http://ocw.um.es/ciencias/geobotanica/otros-recursos-1/documentos/vegantutorial.pdf)).
//
// $$
// d_{AB, Ruzicka} = \frac{2 \times d_{AB, Bray-Curtis}}{1 + d_{AB, Bray-Curtis}}
// $$
//
// In `ds`, it's the Jaccard dissimilarity with the option `binary: false`.

// %% [javascript]
const ruzicka = ds.ml.distances.distanceMatrix(abundance, (a, b) =>
  ds.ml.distances.jaccard(a, b, { binary: false })
);

// %% [markdown]
// The **Kulczynski dissimilarity** (also written Kulsinski) is asymmetric and semimetric, like Bray-Curtis. It's calculated as follows.
//
// $$
// d_{AB} = 1 - \frac{1}{2} \times \left[ \frac{\sum_i \min(A_i, B_i)}{\sum_i A_i} + \frac{\sum_i \min(A_i, B_i)}{\sum_i B_i} \right]
// $$
//
// `ds` doesn't offer it, but `distanceMatrix` also accepts a function, and the equation fits in one.

// %% [javascript]
const kulczynski = ds.ml.distances.distanceMatrix(abundance, (a, b) => {
  const shared = ds.core.math.sum(a.map((v, i) => Math.min(v, b[i])));
  return 1 - (shared / ds.core.math.sum(a) + shared / ds.core.math.sum(b)) / 2;
});

// %% [markdown]
// A common approach to measure the association between sites described by abundance data is the **Hellinger distance**. Note that it's a distance, not a dissimilarity. To obtain it, we first divide each abundance by the total abundance of its site, to express the species as proportions, then we take the square root of each element. Finally, we calculate the Euclidean distance between the transformed sites. As a reminder, a Euclidean distance is the generalization to several dimensions of Pythagoras's theorem, $c = \sqrt{a^2 + b^2}$.
//
// $$
// D_{AB} = \sqrt{\sum_i \left( \sqrt{\frac{A_i}{\sum A}} - \sqrt{\frac{B_i}{\sum B}} \right)^2}
// $$
//
// > **Watch out.** The Hellinger distance inherits the biases of compositional data. It can be replaced by a matrix of Aitchison distances.

// %% [javascript]
const hellinger = ds.ml.distances.distanceMatrix(
  ds.mva.decostand.hellinger(abundance), "euclidean"
);

// %% [markdown]
// Like the Hellinger distance, the **chord distance** is a Euclidean distance calculated on transformed abundances, here so that each row has a length (norm) of 1.

// %% [javascript]
const normalize = (rows) =>
  rows.map((row) => {
    const length = Math.hypot(...row);
    return row.map((v) => v / length);
  });
const chord = ds.ml.distances.distanceMatrix(normalize(abundance), "euclidean");

// %% [markdown]
// The **chi-square metric**, or $\chi^2$, gives more weight to rare species than to common species. It's recommended when rare species are good indicators of particular ecological conditions ([Legendre and Legendre, 2012](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0), p. 308).
//
// $$
// d_{AB} = \sqrt{\sum_j \frac{1}{\sum y_j} \left( \frac{A_j}{\sum A} - \frac{B_j}{\sum B} \right)^2}
// $$
//
// Here, $\sum y_j$ is the total of species $j$ over all the sites. The metric becomes a distance when multiplied by the square root of the grand total of the abundance table $X$.
//
// $$
// D_{AB} = \sqrt{\sum X} \times d_{AB}
// $$

// %% [javascript]
const chiSquare = ds.ml.distances.distanceMatrix(
  ds.mva.decostand.chiSquare(abundance), "euclidean"
);

// %% [markdown]
// A visually more interesting way to present an association matrix is a *heatmap*. The folded cell defines a function that draws one heatmap per association matrix. The colours of each panel go from 0 to the largest value of that panel, so that the panels can be compared despite their different ranges.

// %% [javascript] #collapse-cell
const heatmaps = (matrices, labels, { size = 210, margin = 30, label = "Site" } = {}) => {
  const box = d3.create("div")
    .style("display", "flex")
    .style("flex-wrap", "wrap")
    .style("gap", "16px");
  for (const [measure, M] of Object.entries(matrices)) {
    const largest = ds.core.math.max(M.flat());
    const cells = M.flatMap((row, i) =>
      row.map((value, j) => ({ a: labels[j], b: labels[i], value })));
    box.append(() => Plot.plot({
      title: measure,
      width: size + margin,
      height: size + margin,
      marginLeft: margin,
      marginBottom: margin,
      padding: 0,
      x: { label, domain: labels, tickRotate: margin > 40 ? -45 : 0 },
      y: { label, domain: labels },
      color: { scheme: "viridis", reverse: true, domain: [0, largest] },
      marks: [
        Plot.cell(cells, { x: "a", y: "b", fill: "value", inset: 0.5 }),
        Plot.text(cells, {
          x: "a", y: "b", text: (d) => d.value.toFixed(2), fontSize: 9,
          fill: (d) => (d.value < largest / 2 ? "white" : "black")
        })
      ]
    }));
  }
  return box.node();
};

// %% [javascript]
heatmaps(
  {
    "Bray-Curtis": brayCurtis, Ruzicka: ruzicka, Kulczynski: kulczynski,
    Hellinger: hellinger, Chord: chord, "Chi-square": chiSquare
  },
  sites
)

// %% [markdown]
// Whatever the association used, the heatmaps show the same tendencies. The dissimilarities (Bray-Curtis, Ruzicka and Kulczynski) run from 0 to 1, while the distances (Hellinger, chord and chi-square) start at zero but have no upper limit. Sites 2 and 4 differ the most, with no species in common, and sites 2 and 3 are the most alike, for every measure.
//
// ### Occurrence data
//
// Different association indices should be used when the data are compiled in boolean form. In general, occurrence tables are compiled with 1 (presence) and 0 (absence). The function `presenceAbsence` turns the abundance table into an occurrence table.

// %% [javascript]
const occurrence = ds.mva.decostand.presenceAbsence(abundance);
occurrence

// %% [markdown]
// The **Jaccard similarity** between site A and site B is the proportion of double 1 (species present at A and at B) among the species present at A or at B. The dissimilarity is the complementary proportion, the species present at only one of the two sites. The double zeros, [0, 0], don't count. The Jaccard distance is the square root of the dissimilarity.

// %% [javascript]
const jaccard = ds.ml.distances.distanceMatrix(occurrence, "jaccard");
jaccard

// %% [markdown]
// The **Hellinger, chord and chi-square distances** are also appropriate for occurrence tables.

// %% [javascript]
heatmaps(
  {
    Jaccard: jaccard,
    Hellinger: ds.ml.distances.distanceMatrix(
      ds.mva.decostand.hellinger(occurrence), "euclidean"),
    Chord: ds.ml.distances.distanceMatrix(normalize(occurrence), "euclidean"),
    "Chi-square": ds.ml.distances.distanceMatrix(
      ds.mva.decostand.chiSquare(occurrence), "euclidean")
  },
  sites
)

// %% [markdown]
// We expect the association matrices on occurrences to resemble those on abundances. Here, the Hellinger distance ranks the pairs of sites in the same order as the Jaccard dissimilarity: sites 2 and 3 are the closest, and sites 2 and 4 the farthest apart. On presence-absence data, the Hellinger and chord distances are identical.
//
// ### Quantitative data
//
// The **Euclidean distance** is the square root of the sum of the squared differences along all the axes: Pythagoras's theorem in several dimensions.
//
// $$
// \mathcal{E}_{AB} = \sqrt{\sum_i \left( A_i - B_i \right)^2}
// $$
//
// The Euclidean distance is sensitive to units: millimetres instead of metres inflate it. Pay attention to the units, and standardize the data when needed, by centering the mean at zero and setting the standard deviation to 1.
//
// The **Mahalanobis distance** resembles the Euclidean distance, but it takes into account the covariance $S$ of the data, which describes the shape of the cloud of points:
//
// $$
// \mathcal{M}_{AB} = \sqrt{(A - B)^T S^{-1} (A - B)}
// $$
//
// It's a generalization of the Euclidean distance, which is a Mahalanobis distance whose covariance matrix is the identity matrix. Chapter 10 used it to detect outliers.
//
// The **Manhattan distance** is also called the city-block or taxi distance. It's the distance you'd travel to go from A to B in Manhattan, along a sequence of perpendicular streets.
//
// $$
// D_{AB} = \sum_i \left| A_i - B_i \right|
// $$
//
// Let's take the penguins of Chapter 5 and standardize their four measurements.

// %% [javascript]
const url = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json";
const raw = await fetch(url).then((response) => response.json());
const penguins = raw.filter((d) => d.Sex === "MALE" || d.Sex === "FEMALE");
const measures = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
];
const table = { data: penguins, columns: measures };
const scaled = new ds.ml.preprocessing.StandardScaler()
  .fit(table)
  .transform(table).data;
const X = scaled.map((d) => measures.map((name) => d[name]));
scaled[0]

// %% [markdown]
// The first penguin's beak is 0.90 standard deviation shorter than the average, and 0.78 standard deviation deeper.
//
// The figure below shows the standardized flipper length and body mass of the penguins. Around the centre, it draws the points at a distance of 1 and of 2 units, in Euclidean distance (red), Mahalanobis distance (blue) and Manhattan distance (green). The folded cell holds the calculations.

// %% [javascript] #collapse-cell
const xy = scaled.map((d) => [d["Flipper Length (mm)"], d["Body Mass (g)"]]);
const r = ds.stats.pearsonCorrelation(xy.map((d) => d[0]), xy.map((d) => d[1])).r;
// Points at distance `radius` from the centre, for each metric. With
// standardized variables, the covariance is [[1, r], [r, 1]]; its Cholesky
// factor turns a circle into the Mahalanobis ellipse.
const contour = (metric, radius) =>
  Array.from({ length: Math.ceil((2 * Math.PI + 0.01) / 0.02) }, (_, i) => i * 0.02).map((t) => {
    const [c, s] = [Math.cos(t), Math.sin(t)];
    if (metric === "Euclidean") return { metric, radius, x: radius * c, y: radius * s };
    if (metric === "Manhattan") {
      const n = Math.abs(c) + Math.abs(s);
      return { metric, radius, x: (radius * c) / n, y: (radius * s) / n };
    }
    return {
      metric, radius,
      x: radius * c,
      y: radius * (r * c + Math.sqrt(1 - r * r) * s)
    };
  });
const contours = ["Euclidean", "Mahalanobis", "Manhattan"].flatMap((metric) =>
  [1, 2].map((radius) => contour(metric, radius))
);

// %% [javascript]
Plot.plot({
  width: 520,
  height: 520,
  grid: true,
  x: { label: "Flipper length (standardized)", domain: [-3, 3] },
  y: { label: "Body mass (standardized)", domain: [-3, 3] },
  color: {
    legend: true,
    domain: ["Euclidean", "Mahalanobis", "Manhattan"],
    range: ["red", "blue", "green"]
  },
  marks: [
    Plot.dot(xy, { x: (d) => d[0], y: (d) => d[1], fill: "#ccc", r: 2 }),
    ...contours.map((points) =>
      Plot.line(points, { x: "x", y: "y", stroke: "metric", strokeWidth: 1.5 })
    )
  ]
})

// %% [markdown]
// The Euclidean contours are circles, and the Manhattan contours are diamonds. The Mahalanobis contours are ellipses stretched along the cloud of points, because flipper length and body mass are strongly correlated ($r = 0.87$). Two penguins along the direction of the cloud are closer, in Mahalanobis distance, than two penguins as far apart across it.
//
// Let's compare the three distances between the mean penguins of each species, calculated on the four standardized measurements.

// %% [javascript]
const covarianceInverse = (() => {
  const inv = ds.core.linalg.inverse(ds.core.linalg.covarianceMatrix(X).data);
  return inv.data ?? inv;
})();
const distance = {
  Euclidean: (a, b) => Math.sqrt(ds.core.math.sum(a.map((v, i) => (v - b[i]) ** 2))),
  Manhattan: (a, b) => ds.core.math.sum(a.map((v, i) => Math.abs(v - b[i]))),
  Mahalanobis: (a, b) => {
    const diff = a.map((v, i) => v - b[i]);
    return Math.sqrt(ds.core.math.sum(diff.map((di, i) =>
      di * ds.core.math.sum(diff.map((dj, j) => covarianceInverse[i][j] * dj)))));
  }
};
const speciesMeans = Object.entries(Object.groupBy(scaled, (d) => d.Species)).map(([species, rows]) => ({
  species,
  values: measures.map((name) => ds.core.math.mean(rows.map((d) => d[name])))
}));
[[0, 1], [0, 2], [1, 2]].map(([i, j]) => [speciesMeans[i], speciesMeans[j]]).map(([a, b]) => ({
  pair: `${a.species} and ${b.species}`,
  Euclidean: distance.Euclidean(a.values, b.values),
  Manhattan: distance.Manhattan(a.values, b.values),
  Mahalanobis: distance.Mahalanobis(a.values, b.values)
}))

// %% [markdown]
// In Euclidean and Manhattan distance, Adélies and Chinstraps are the closest pair (1.88 and 2.31), and Adélies and Gentoos the most distant (3.49 and 6.97). In Mahalanobis distance, the three pairs are much alike, between 2.16 and 2.48: Gentoos differ from Adélies mainly along the direction in which the measurements vary together, and the covariance discounts that direction.
//
// An association matrix can be shown as a *heatmap*. The figure below draws the three distances between 60 penguins, the first 20 of each species in the table, sorted by species. Dark cells are short distances.

// %% [javascript]
const sixty = ["Adelie", "Chinstrap", "Gentoo"].flatMap((species) =>
  Array.from({ length: penguins.length }, (_, i) => i)
    .filter((i) => penguins[i].Species === species).slice(0, 20)
);
Plot.plot({
  height: 300,
  x: { axis: null },
  y: { axis: null },
  fx: { label: null },
  color: { scheme: "viridis", reverse: true, legend: true, label: "Distance" },
  marks: [
    Plot.cell(
      Object.keys(distance).flatMap((metric) =>
        sixty.flatMap((i, a) => sixty.map((j, b) => ({
          metric, a, b, value: distance[metric](X[i], X[j])
        })))
      ),
      { x: "a", y: "b", fx: "metric", fill: "value", inset: 0 }
    )
  ]
})

// %% [markdown]
// Each panel holds three dark squares along its diagonal, one per species: penguins of the same species are close to one another. The contrast is sharper in Euclidean and Manhattan distance, where the distances between species are on average 2.4 times those within species. In Mahalanobis distance, the ratio drops to 1.6, and the species blend more.
//
// ### Mixed data
//
// The **Gower distance** was developed for observations described by mixed data: categories and quantities. It adds up distances calculated one column at a time. For a category, the distance is 0 when two observations share the category and 1 otherwise. For a quantity, it's the absolute difference divided by the range of the variable. The Gower distance therefore runs from 0 to 1.
//
// Let's take eight penguins, three Adélies, two Chinstraps and three Gentoos, described by their island, their sex and their four measurements.

// %% [javascript]
const eight = ["Adelie", "Chinstrap", "Gentoo"].flatMap((species, k) =>
  penguins.filter((d) => d.Species === species).slice(0, [3, 2, 3][k])
);
const mixedRow = (d) => [d.Island, d.Sex, ...measures.map((name) => d[name])];
const gower = ds.ml.distances.createGowerDistance(
  penguins.map(mixedRow),
  ["categorical", "categorical", "numeric", "numeric", "numeric", "numeric"]
);
const label = (d, i) => `${i + 1} ${d.Species} ${d.Sex === "MALE" ? "M" : "F"}`;
Plot.plot({
  width: 520,
  height: 420,
  marginLeft: 110,
  marginBottom: 90,
  x: { label: null, tickRotate: -45 },
  y: { label: null },
  color: { scheme: "viridis", reverse: true, legend: true, label: "Gower distance" },
  marks: [
    Plot.cell(
      eight.flatMap((a, i) => eight.map((b, j) => ({
        a: label(a, i), b: label(b, j), value: gower(mixedRow(a), mixedRow(b))
      }))),
      { x: "a", y: "b", fill: "value", inset: 0.5 }
    ),
    Plot.text(
      eight.flatMap((a, i) => eight.map((b, j) => ({
        a: label(a, i), b: label(b, j), value: gower(mixedRow(a), mixedRow(b))
      }))),
      { x: "a", y: "b", text: (d) => d.value.toFixed(2), fill: "white", fontSize: 9 }
    )
  ]
})

// %% [markdown]
// The two closest penguins are Gentoo females 6 and 8, at 0.04: same island, same sex, and similar measurements. Adélie females 2 and 3 follow, at 0.07. The most different pairs oppose the Adélie females to the Gentoo male 7, at 0.63 and 0.64: different islands, different sexes and different measurements. A difference of sex alone weighs 1/6 of the maximum distance, since it's one column out of six.
//
// ### Associations between variables
//
// There are many approaches to measure the associations between variables. The best known is correlation. But abundance and occurrence data call for different approaches.
//
// #### Abundance
//
// The chi-square distance is suggested by [Borcard et al. (2011)](https://link.springer.com/book/10.1007/978-1-4419-7976-6). The species become the rows: we transpose the abundance table.

// %% [javascript]
const transpose = (M) => M[0].map((_, j) => M.map((row) => row[j]));
heatmaps(
  {
    "Chi-square distance between species": ds.ml.distances.distanceMatrix(
      ds.mva.decostand.chiSquare(transpose(abundance)), "euclidean")
  },
  birds,
  { size: 470, margin: 160, label: null }
)

// %% [markdown]
// Co-abundances are notable for the Black-capped Chickadee, the Bohemian Waxwing, the Red-breasted Nuthatch and the White-throated Sparrow: the distances between them are 0, or 0.23 with the chickadee.
//
// #### Occurrence
//
// The Jaccard dissimilarity can be used.

// %% [javascript]
heatmaps(
  {
    "Jaccard dissimilarity between species": ds.ml.distances.distanceMatrix(
      transpose(occurrence), "jaccard")
  },
  birds,
  { size: 470, margin: 160, label: null }
)

// %% [markdown]
// Co-occurrences are notable for the Bohemian Waxwing, the Red-breasted Nuthatch and the White-throated Sparrow, at a dissimilarity of 0: the three species were seen only at site 1.
//
// #### Quantitative data
//
// In R mode, the best-known association between quantitative variables is Pearson's correlation. For ordinal variables that are ordered by rank only, you'd use Spearman's or Kendall's coefficients instead. The figure below shows the correlation matrix of the four measurements.

// %% [javascript]
ds.plot
  .plotCorrelationMatrix(
    ds.ml.interpret.correlationMatrix(X, measures),
    { width: 520, height: 460 }
  )
  .show(Plot)

// %% [markdown]
// Flipper length and body mass are the most strongly correlated ($r = 0.87$), followed by beak length with flipper length (0.65) and with body mass (0.59). Beak depth is negatively correlated with the three other measurements, from −0.23 with beak length to −0.58 with flipper length.
//
// ### Which association to use?
//
// There's no clear rule to choose a measure of association. It depends first on your data. You'll select your method according to the type of data, the question you want to answer, and the experience reported in the literature and by your colleagues. If there's no clear rule, it's because there are dozens of methods, and most of them give a fair and valid perspective. You still need to avoid the methods that aren't appropriate.
//
// ## Clustering
//
// The data below were generated by [Leland McInnes](https://github.com/scikit-learn-contrib/hdbscan/blob/master/notebooks/clusterable_data.npy), of the Tutte Institute for Mathematics and Computing, in Ottawa. Can you identify groups? How many do you see? The folded cell reads the file, saved in NumPy's format.

// %% [javascript] #collapse-cell
// A .npy file: a 10-byte preamble, a header of `headerLength` bytes
// describing the array, then the values (here float64, 2309 rows of 2).
const npyUrl = "https://cdn.jsdelivr.net/gh/scikit-learn-contrib/hdbscan@a70b7b772815/" +
  "notebooks/clusterable_data.npy";
const buffer = await fetch(npyUrl).then((response) => response.arrayBuffer());
const headerLength = new DataView(buffer).getUint16(8, true);
const values = new Float64Array(buffer, 10 + headerLength);
const mcinnes = Array.from({ length: values.length / 2 }, (_, i) => ({
  x: values[2 * i],
  y: values[2 * i + 1]
}));
const points = mcinnes.map((d) => [d.x, d.y]);

// %% [javascript]
Plot.plot({
  width: 560,
  height: 420,
  axis: null,
  marks: [Plot.dot(mcinnes, { x: "x", y: "y", r: 1.5, fill: "currentColor" })]
})

// %% [markdown]
// In two dimensions, the human eye detects groups easily. In three dimensions, it's still possible, but beyond three, grouping by eye quickly becomes clumsy. Algorithms are then a precious help. But in practice, they carry a whole load of limitations. What's the criterion of association between groups? How many groups should we create? How do we set aside a point too noisy to be classified?
//
// Clustering creates groups according to criteria of association. The data aren't categorized beforehand: **we don't predict the category of an observation, we create categories from the observations**, according to their dimensions, their colour, their chemical signature, their behaviour, their genes, and so on.
//
// Clustering methods differ in two ways.
//
// 1. **Hierarchical or not.** In hierarchical clustering, all the observations form one group, which contains subgroups, which contain sub-subgroups, down to the individual observations. In non-hierarchical clustering, the algorithm creates groups as different as possible, with no hierarchy.
// 2. **Exclusive or fuzzy membership.** Some techniques assign each observation to a single group. Others assign a degree of membership between 0 and 1.
//
// ### Judging a clustering
//
// The choice of a technique, and of the parameters that govern it, depends first on what you want to call a group. And **the number of groups is *always* a decision of the analyst**. Indicators can still help. The **silhouette coefficient** of an observation compares the mean distance $a$ to the other members of its group with the mean distance $b$ to the members of the nearest other group:
//
// $$
// s = \frac{b - a}{\max(a, b)}
// $$
//
// A coefficient of −1 indicates the worst assignment, and 1 the best. The mean of the coefficients is the silhouette score. It suits convex groups (circles, spheres, hyperspheres) better than irregular shapes.
//
// ### K-means
//
// The goal of k-means is to minimize the Euclidean distances within a predefined number $k$ of exclusive groups.
//
// 1. The algorithm places $k$ centroids at random in the space of the variables.
// 2. Each observation is assigned to the group of the nearest centroid.
// 3. Each centroid moves to the mean of its group.
// 4. Steps 2 and 3 repeat until the assignments stop changing.
//
// K-means assumes that the groups are round: circles in two dimensions, spheres in three. That's a problem when the groups have irregular shapes, like those of McInnes. And because k-means relies on Euclidean distances, the variables must be on comparable scales.
//
// Many default parameters are used in the cells below. These course notes aren't a research project. In research, every argument passed to a function must be justified: being a default value isn't, in itself, a convincing justification.
//
// We have to fix the number of groups. The figure shows six, but it's rare to see such clear-cut groups, especially in more than two dimensions. So let's run k-means for 3 to 10 groups, and compute the silhouette score of each. The option `seed` makes the random start repeatable.

// %% [javascript]
ds.core.math.range(3, 10).map((k) => {
  const labels = new ds.ml.KMeans({ k, seed: 1 }).fit(points).labels;
  const samples = ds.ml.silhouette.silhouetteSamples(points, labels);
  return { groups: k, silhouette: ds.core.math.mean(samples.map((d) => d.silhouette)) };
})

// %% [markdown]
// The silhouette score is highest for 3 groups (0.46). The groups aren't convex, so the indicator doesn't point to the six groups we see. This example supports the idea that the number of groups rests with the analyst, not with the indicators alone. Let's choose 6 groups, since that's what we should look for here.

// %% [javascript]
const kmeans6 = new ds.ml.KMeans({ k: 6, seed: 1 }).fit(points).labels;
Plot.plot({
  width: 560,
  height: 420,
  axis: null,
  color: { type: "categorical", legend: true },
  marks: [
    Plot.dot(mcinnes, { x: "x", y: "y", r: 1.5, fill: (d, i) => String(kmeans6[i]) })
  ]
})

// %% [markdown]
// K-means is far from satisfying. That's expected, since it looks for round groups in data whose groups aren't round. Compared with the groups found by HDBSCAN further down, k-means splits one of them in two (154 and 94 points), and its largest group, of 611 points, mixes points from three of them. It also assigns every point to a group, including the scattered points between the groups.
//
// ### DBSCAN
//
// DBSCAN (*Density-Based Spatial Clustering of Applications with Noise*) assumes that groups are dense regions separated by regions of low density. It needs a critical distance, `eps`, and a critical number of points, `minSamples`, within that distance.
//
// 1. Each point is labelled as a **core** point if it has at least `minSamples` points within a distance `eps`, as a **border** point if it has fewer but one of its neighbours is a core point, and as **noise** otherwise.
// 2. Core points within `eps` of one another are connected, along with their border points, to form the groups.
//
// The number of groups comes out of the algorithm, which also sets aside the points too noisy to be classified, labelled −1. [Damiani et al. (2014)](https://doi.org/10.1145/2666310.2666417) used DBSCAN to delineate the stopover areas of migrating animals.

// %% [javascript]
const dbscan = new ds.ml.DBSCAN({ eps: 0.03, minSamples: 10 }).fit(points);
Plot.plot({
  width: 560,
  height: 420,
  axis: null,
  color: { type: "categorical", legend: true },
  marks: [
    Plot.dot(mcinnes, {
      x: "x", y: "y", r: 1.5,
      fill: (d, i) => (dbscan.labels[i] === -1 ? "noise" : String(dbscan.labels[i]))
    })
  ]
})

// %% [markdown]
// With these parameters, DBSCAN finds six groups: five large ones, from 206 to 647 points, and a small one of 10 points. It labels 427 points as noise, 18% of the data. The grouping looks closer to what we're after. Still, the small group is unwanted, and the largest group joins two groups that HDBSCAN separates further down. Adjusting `eps` and `minSamples` could fix these defects.
//
// ### Hierarchical clustering
//
// Hierarchical clustering relies on association matrices: the measure of association largely determines the result. Its advantage is that it can be drawn as a dendrogram, a tree in which subgroups join into groups until they form a single whole. It's widely used in phylogenetics, to study the relationships among living organisms.
//
// The techniques are agglomerative: at each step, the two closest groups merge. They differ in how they measure the distance between two groups:
//
// - **single link**: the distance between the two closest points of the groups;
// - **complete link**: the distance between the two farthest points;
// - **average**: the mean distance between the points of the two groups, a method known as UPGMA and long used to group organisms in phylogenetics ([Sneath and Sokal, 1973](https://www.cabdirect.org/cabdirect/abstract/19730310919));
// - **Ward**: the merge that increases the total sum of squares the least.
//
// While the choice of the measure of association depends on the data, the choice of the technique can rest on a numerical criterion: the **cophenetic correlation**. The cophenetic distance between two observations is the height at which they join the same group in the dendrogram. The cophenetic correlation is the Pearson correlation between the original distances and the cophenetic distances.
//
// The time needed by hierarchical clustering in `ds` grows as the cube of the number of observations, which rules out the 2,309 points of McInnes. Let's go back to the standardized penguins, and compute the cophenetic correlation of the four techniques.

// %% [javascript]
const pairs = X.flatMap((_, i) =>
  Array.from({ length: X.length - i - 1 }, (_, k) => [i, i + 1 + k]));
const original = pairs.map(([i, j]) => distance.Euclidean(X[i], X[j]));
["single", "complete", "average", "ward"].map((linkage) => {
  const tree = new ds.ml.HCA({ linkage }).fit(X);
  const height = new Map();
  for (const merge of tree.model.dendrogram) {
    for (const a of merge.cluster1) for (const b of merge.cluster2) {
      height.set(Math.min(a, b) * X.length + Math.max(a, b), merge.distance);
    }
  }
  const cophenetic = pairs.map(([i, j]) => height.get(i * X.length + j));
  return {
    linkage,
    copheneticCorrelation: ds.stats.pearsonCorrelation(original, cophenetic).r
  };
})

// %% [markdown]
// The average link gives the highest cophenetic correlation, 0.844, ahead of complete (0.827), single (0.812) and Ward (0.808). Let's keep it, and draw the dendrogram of 60 penguins drawn at random, because a tree of 333 leaves is unreadable.

// %% [javascript]
const rng = proba.createRng(6);
const sampleRows = rng.shuffle(Array.from({ length: penguins.length }, (_, i) => i)).slice(0, 60);
const sampleTree = new ds.ml.HCA({ linkage: "average" }).fit(sampleRows.map((i) => X[i]));
ds.plot.plotHCA(sampleTree.model).show(
  ds.plot.createD3DendrogramRenderer(d3, { labelOrientation: "horizontal" }),
  { config: { orientation: "horizontal", height: 700 } }
)

// %% [markdown]
// The last merge, at a distance of 3.58, joins the 26 Gentoos to a group of 23 Adélies and 11 Chinstraps. Just before, at 2.98, a single Gentoo joins the 25 others: the penguin with the longest beak of the table, 59.6 mm, and a flipper of 230 mm. Lower in the tree, the Adélies and the Chinstraps mix: a group of 12 Adélies joins a group of 3 Adélies and 4 Chinstraps at 1.59.
//
// #### How many groups?
//
// The length of the branches is the distance separating the groups they join. The choice of the number of groups depends first on the needs of the problem, but the silhouette can help. Let's cut the tree of the 333 penguins into 2 to 6 groups.

// %% [javascript]
const average = new ds.ml.HCA({ linkage: "average" }).fit(X);
ds.core.math.range(2, 6).map((k) => {
  const samples = ds.ml.silhouette.silhouetteSamples(X, average.cut(k));
  return { groups: k, silhouette: ds.core.math.mean(samples.map((d) => d.silhouette)) };
})

// %% [markdown]
// The silhouette score is highest for 2 groups (0.53), then for 3 (0.46). We know there are three species, so let's cut into 3 groups and look at the silhouette of each penguin. In a silhouette plot, each bar is an observation, sorted by group and by silhouette.

// %% [javascript]
const average3 = average.cut(3);
ds.plot
  .plotSilhouette({ samples: ds.ml.silhouette.silhouetteSamples(X, average3) })
  .show(Plot)

// %% [markdown]
// The group of the Gentoos (group 1, 119 penguins) has the highest mean silhouette, 0.57, and no negative coefficient. The two other groups have mean silhouettes of 0.38 (group 0, 149 penguins) and 0.42 (group 2, 65 penguins). Five penguins have a negative coefficient, four in group 0 and one in group 2: another group would suit them better.
//
// The species weren't used to make the groups, so we can use them to judge the groups.

// %% [javascript]
Array.from(
  Map.groupBy(
    average3.map((group, i) => ({ group, species: penguins[i].Species })),
    (d) => d.group
  ),
  ([group, rows]) => [
    group,
    Array.from(Map.groupBy(rows, (d) => d.species), ([species, members]) => [species, members.length])
  ]
)

// %% [markdown]
// Group 1 holds the 119 Gentoos. Group 0 holds 144 Adélies and 5 Chinstraps, and group 2 holds 63 Chinstraps and 2 Adélies. The groups match the species for 326 of the 333 penguins, although the clustering never saw the species.
//
// ### Hierarchical clustering based on density
//
// HDBSCAN ([Campello et al., 2013](https://link.springer.com/chapter/10.1007/978-3-642-37456-2_14)) clusters hierarchically on the same principle of dense regions as DBSCAN. With DBSCAN, we fix a radius and count the neighbours of each point within that radius. With HDBSCAN, we fix a number of points to cover, and compute for each point the radius needed to cover them, its *core distance*. The distance between two points A and B is then replaced by the largest of three values: their distance, the core distance of A and the core distance of B. This *mutual reachability distance* stretches the distances of points located in sparse regions.
//
// The algorithm then builds a hierarchy similar to single-link clustering. Instead of cutting the tree at a given height, it condenses the tree by discarding the subgroups smaller than a minimum size, and keeps the groups that persist the longest as the radius shrinks. The [documentation of the Python module `hdbscan`](https://hdbscan.readthedocs.io/en/latest/how_hdbscan_works.html) gives an intuitive and more complete description.
//
// The main parameter is the **minimum number of observations per group**. It depends on how much data you have, and on the number of observations you consider sufficient to form a group. Let's use 20.

// %% [javascript]
const hdbscan = new ds.ml.HDBSCAN({ minClusterSize: 20 })
  .fit({ data: mcinnes, columns: ["x", "y"] });
Plot.plot({
  width: 560,
  height: 420,
  axis: null,
  color: { type: "categorical", legend: true },
  marks: [
    Plot.dot(mcinnes, {
      x: "x", y: "y", r: 1.5,
      fill: (d, i) => (hdbscan.labels[i] === -1 ? "noise" : String(hdbscan.labels[i]))
    })
  ]
})

// %% [markdown]
// HDBSCAN finds six groups, from 181 to 403 points, and labels 636 points as noise, 28% of the data.
//
// The condensed tree shows how the groups form. Each box is a group: its height spans the persistence $\lambda = 1 / distance$ over which the group exists, and its width is the number of points it holds when it appears. The groups kept by the algorithm are highlighted.

// %% [javascript]
ds.plot.plotHDBSCAN(hdbscan.model ?? hdbscan, { width: 640, height: 400 }).show(Plot)

// %% [markdown]
// Finally, an overview of the three strategies used on McInnes's data.

// %% [javascript]
Plot.plot({
  width: 900,
  height: 300,
  axis: null,
  fx: { label: null },
  color: { type: "categorical" },
  marks: [
    Plot.dot(
      [
        ["k-means, 6 groups", kmeans6],
        ["DBSCAN", dbscan.labels],
        ["HDBSCAN", hdbscan.labels]
      ].flatMap(([method, labels]) => mcinnes.map((d, i) => ({
        ...d, method, group: labels[i] === -1 ? "noise" : String(labels[i])
      }))),
      { x: "x", y: "y", fx: "method", fill: "group", r: 1 }
    )
  ]
})

// %% [markdown]
// Of the three, HDBSCAN is the only one that separates six groups without splitting one or merging two, as k-means and DBSCAN do. Its price is the largest share of noise, 28% of the points against 18% for DBSCAN. K-means labels no point as noise: it forces every point into a group.
//
// ## Conclusion on clustering
//
// Clustering lets us explore data, detect trends and bring out groups that support decisions. The choice of the technique determines how the groups are formed. Since what counts as a group varies from one case to the next, no rule prescribes one method over another. Hierarchical clustering has the advantage of showing how the groups agglomerate. Among the hierarchical methods, those based on density are flexible, and they set aside the observations that belong to no group.
//
// ## Exercises
//
// 1. Compute the Euclidean distances between the penguins without standardizing the measurements. Which measurement dominates, and why?
// 2. Run k-means on the standardized penguins with 2, 3 and 4 groups. Compare the groups with the species. Which number of groups would you report, and on what grounds?
// 3. Run HDBSCAN on McInnes's data with a minimum of 10, then 40 observations per group. How do the groups and the noise change?
