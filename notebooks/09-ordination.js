// ---
// title: 09 - Ordination
// id: course-09-ordination
// ---

// %% [markdown]
// # Ordination
//
// By the end of this chapter, you'll be able to:
//
// - explain what a principal component analysis does, with eigenvectors and eigenvalues
// - read a distance biplot and a correlation biplot
// - choose how many axes to keep
// - carry out a correspondence analysis on abundance data, and a principal coordinates analysis or a non-metric multidimensional scaling on any dissimilarity
// - carry out a linear discriminant analysis, a redundancy analysis and a canonical correspondence analysis, and read their figures
//
// In ecology, biology, agronomy and forestry, most tables include many variables: pH, nutrients, climate, species or cultivars, and so on. Ordination aims to put order in data whose many variables make them hard to appreciate and interpret ([Legendre and Legendre, 2012](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0)). In ecology, the term ordination refers to the techniques that reduce the number of axes. Principal component analysis is probably the best known of them, but many others have been developed, each with its own field of application.
//
// These techniques bring out the most important information by projecting a summary of the relations between the observations and between the variables. Techniques that assume no structure beforehand are called *unconstrained*: they involve no statistical test. *Constrained* ordinations, on the contrary, link descriptive variables to one or more explanatory variables.
//
// The reference on the subject is unquestionably [Legendre and Legendre (2012)](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0). Like Chapter 8, this chapter is the work of the **explorer**.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as aq from 'arquero@8.0.3';
import * as Plot from '@observablehq/plot@0.6.19';

// %% [markdown]
// We'll use the penguins of Chapter 5. The three columns `Chinstrap`, `Gentoo` and `Male` code the species and the sex with 0 and 1, for the redundancy analysis at the end of the chapter.

// %% [javascript]
const url = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json";
const raw = await fetch(url).then((response) => response.json());
const penguins = raw
  .filter((d) => d.Sex === "MALE" || d.Sex === "FEMALE")
  .map((d) => ({
    ...d,
    Chinstrap: d.Species === "Chinstrap" ? 1 : 0,
    Gentoo: d.Species === "Gentoo" ? 1 : 0,
    Male: d.Sex === "MALE" ? 1 : 0
  }));
const measures = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
];
const species = penguins.map((d) => d.Species);
penguins.length

// %% [markdown]
// ## Unconstrained ordination
//
// The main unconstrained ordinations differ by the distance they preserve between the observations:
//
// | Method | Distance preserved | Variables |
// |---|---|---|
// | Principal component analysis (PCA) | Euclidean distance | Quantitative data, linear relations (watch out for double zeros) |
// | Correspondence analysis (CA) | $\chi^2$ distance | Non-negative data: abundance or occurrence |
// | Multidimensional scaling (MDS) | Any measure of dissimilarity | Quantitative, qualitative or mixed data |
//
// Source: adapted from [Legendre and Legendre (2012)](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0), chapter 9.
//
// ### Principal component analysis
//
// The goal of a PCA is to represent the data in a reduced number of dimensions that hold as much as possible of the variation of a table. The PCA rotates the axes around the centre (the mean) of the cloud of points, so that the first axis points in the direction of maximum variance. This first axis is a linear combination of the variables, and forms the first principal component. The second axis, perpendicular to the first, points in the direction of maximum remaining variance, and so on, until there are as many axes as variables.
//
// The projections of the observations on these axes are the **scores**. The projections of the variables are the **eigenvectors**, or *loadings*. The variance of the components decreases from the first to the last, and can be expressed as a proportion of the total variance. If the first component holds 50% of the variance and the second 30%, a two-dimensional projection represents 80% of the variance of the cloud.
//
// The scales of measurement matter a lot. The height of a cherry tree varies more than the diameter of a cherry expressed in the same units, which itself varies more than the copper content of a leaf. It's therefore wise to standardize the data before a PCA, by centering the mean at zero and setting the standard deviation to 1.
//
// The PCA was designed to project observations whose distribution is multinormal. Although it's a robust technique, it's better to transform beforehand the variables whose distribution is strongly skewed: extreme values can deflect the eigenvectors and bias the analysis ([Legendre and Legendre, 2012](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0), p. 450).
//
// #### Eigenvectors and eigenvalues
//
// A square matrix, such as a covariance matrix $\Sigma$, multiplied by an eigenvector $e$ equals the eigenvalue $\lambda$ multiplied by the same eigenvector:
//
// $$
// \Sigma e = \lambda e
// $$
//
// Intuitively, the eigenvectors give the orientation of the covariance, and the eigenvalues give the length associated with each orientation. The PCA rests on the eigenvectors and eigenvalues of the covariance matrix of the variables. With $p$ variables, you get $p$ eigenvalues. It's possible to compute them by hand in very simple cases, but you'll be better off with a programming language.
//
// Let's take the two dimensions of the beak of the Adélies, both in millimetres, and compute the eigenvectors and eigenvalues of their covariance matrix.

// %% [javascript]
const adelieBeaks = penguins
  .filter((d) => d.Species === "Adelie")
  .map((d) => [d["Beak Length (mm)"], d["Beak Depth (mm)"]]);
const covariance = ds.core.linalg.covarianceMatrix(adelieBeaks).data;
const eigen = ds.core.linalg.eig(covariance);
({ eigenvalues: eigen.values, eigenvectors: eigen.vectors.data })

// %% [markdown]
// The eigenvalues are 7.36 and 1.22. The eigenvectors are the columns of the matrix: the first, $(0.98, 0.21)$, points mostly along the beak length, and the second, $(-0.21, 0.98)$, mostly along the beak depth. The eigenvectors have a length of 1. Scaled by the square root of the eigenvalues, and placed at the centre of the cloud, they show the shape of the covariance.

// %% [javascript]
const centre = [
  ds.core.math.mean(adelieBeaks.map((d) => d[0])),
  ds.core.math.mean(adelieBeaks.map((d) => d[1]))
];
const arrows = [0, 1].map((k) => {
  const length = Math.sqrt(eigen.values[k]);
  const [ex, ey] = eigen.vectors.data.map((row) => row[k]);
  return { x1: centre[0], y1: centre[1], x2: centre[0] + length * ex, y2: centre[1] + length * ey };
});
Plot.plot({
  width: 520,
  grid: true,
  aspectRatio: 1,
  x: { label: "Beak length (mm)" },
  y: { label: "Beak depth (mm)" },
  marks: [
    Plot.dot(adelieBeaks, { x: (d) => d[0], y: (d) => d[1], fill: "#999", r: 2.5 }),
    Plot.arrow(arrows, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: "red", strokeWidth: 2 })
  ]
})

// %% [markdown]
// As I mentioned above, **the eigenvectors give the orientation of the covariance, and the eigenvalues give the length associated with each orientation**. The long arrow, of length $\sqrt{7.36} \approx 2.7$ mm, follows the direction in which the Adélie beaks vary the most: mostly in length, slightly tilted because long beaks tend to be a little deeper ($r = 0.39$). The short arrow, of length $\sqrt{1.22} \approx 1.1$ mm, is perpendicular to it.
//
// #### The biplot
//
// Imagine a cloud of points in 3D, axes included. You turn the cloud to find the 2D perspective in which your data are the most spread out. With a flashlight, you light the cloud along that perspective: you've just carried out a principal component analysis, and the shadow of the points and of the axes on the wall is your biplot.
//
// A biplot juxtaposes the variables, drawn as arrows from the eigenvectors, and the observations, drawn as points from the scores. Two types of biplots are commonly used ([Legendre and Legendre, 2012](https://www.elsevier.com/books/numerical-ecology/legendre/978-0-444-53868-0)).
//
// **The distance biplot** (`scaling: 1`) shows the positions of the observations relative to one another and to the variables. On it,
//
// 1. the Euclidean distances between the points approximate their Euclidean distances in the multidimensional space;
// 2. the projection of a point, at a right angle, on an arrow approximates the value of the observation for that variable;
// 3. the projection of an arrow on an axis is proportional to the contribution of the variable to that axis.
//
// **The correlation biplot** (`scaling: 2`) shows the correlations between the variables. On it,
//
// 1. as on the distance biplot, the projection of a point on an arrow approximates the value of the observation for that variable;
// 2. the projection of an arrow on an axis is proportional to the standard deviation of the variable;
// 3. the **angles** between the arrows reflect their correlations, not their proximity.
//
// In other words, use the distance biplot to appreciate the distances between the observations, and the correlation biplot to appreciate the correlations between the variables. In every case, **the type of biplot must be indicated**.
//
// #### Application
//
// Let's run a PCA on the four standardized measurements of the penguins, and look at the share of the variance held by each component.

// %% [javascript]
const pca = new ds.mva.PCA({ scale: true, center: true, scaling: 2 });
pca.fit({ data: penguins, X: measures });
({ eigenvalues: pca.model.eigenvalues, varianceExplained: pca.model.varianceExplained })

// %% [markdown]
// The first principal component holds 68.6% of the variance. The second adds 19.5%, so that a representation on the first two axes presents 88.1% of the variance.
//
// #### How many axes to keep?
//
// The decision is arbitrary. It can depend on a maximum number of variables to keep in a model, on a minimum share of variance to retain, such as 75%, or simply on your wish to present a single biplot. Two rules can help ([Borcard et al., 2011](https://link.springer.com/book/10.1007/978-1-4419-7976-6)).
//
// - The **Kaiser-Guttman** rule keeps the components whose eigenvalue exceeds the mean of the eigenvalues.
// - The **broken stick** rule breaks a stick of length 1 at random into as many pieces as there are components, and sorts the pieces from longest to shortest. It keeps the components that hold a larger share of the variance than the corresponding piece.
//
// The figure shows the share of variance of each component (bars) and the expected length of the pieces of the broken stick (red line).

// %% [javascript]
const p = measures.length;
const brokenStick = Array.from({ length: p }, (_, k) =>
  ds.core.math.sum(Array.from({ length: p - k }, (_, j) => 1 / (k + j + 1))) / p
);
Plot.plot({
  height: 260,
  y: { label: "Share of the variance", grid: true, percent: true },
  x: { label: "Component" },
  marks: [
    Plot.barY(pca.model.varianceExplained, { x: (d, i) => `PC${i + 1}`, y: (d) => d, fill: "#999" }),
    Plot.line(brokenStick, { x: (d, i) => `PC${i + 1}`, y: (d) => d, stroke: "red", marker: "dot" })
  ]
})

// %% [markdown]
// The first component holds 68.6% of the variance, more than the longest piece of the stick (52.1%). The second holds 19.5%, less than the second piece (27.1%). The broken stick therefore keeps one component. So does Kaiser-Guttman: the eigenvalues average 1.0, and only the first one, 2.75, exceeds it. One axis summarizes these four measurements well. We'll still look at two, to draw a biplot.
//
// The loadings tell how each measurement contributes to the components. With `scaling: 2`, a loading is the correlation between a measurement and a component.

// %% [javascript]
pca.model.loadings.map((d) => ({ measurement: d.variable, pc1: d.pc1, pc2: d.pc2 }))

// %% [markdown]
// The first component is a size axis: the flipper length (0.96), the body mass (0.91) and the beak length (0.75) increase along it, and the beak depth (−0.66) decreases. The second component describes the beak: the beak depth (0.70) and the beak length (0.53) both increase along it.
//
// Let's draw the distance biplot first, with the penguins coloured by species. The PCA never saw the species.

// %% [javascript]
const pcaDistance = new ds.mva.PCA({ scale: true, center: true, scaling: 1 })
  .fit({ data: penguins, X: measures });
ds.plot.ordiplot(pcaDistance.model, { colorBy: species }).show(Plot)

// %% [markdown]
// On average, the Gentoos sit on the positive side of the first axis (2.01), the Adélies on its negative side (−1.46), and the Chinstraps higher on the second axis (0.99) than the two other species. Following the arrows, the Gentoos are the penguins with long flippers, heavy bodies and shallow beaks, and the Chinstraps those with long, deep beaks.
//
// Now the correlation biplot, to read the relations between the measurements.

// %% [javascript]
ds.plot.ordiplot(pca.model, { colorBy: species }).show(Plot)

// %% [markdown]
// The arrows of the flipper length and of the body mass are almost on top of each other, with an angle of 4°: these two measurements are strongly correlated ($r = 0.87$). The arrow of the beak depth makes an angle of 133° with the flipper length: they're negatively correlated ($r = -0.58$). The beak length and the beak depth are nearly perpendicular (98°), and their correlation is weak ($r = -0.23$).
//
// > 😱 **Watch out: standardize when the units differ.** The cell below runs the same PCA without standardizing the measurements.

// %% [javascript]
const rawPca = new ds.mva.PCA({ scale: false, center: true, scaling: 2 });
rawPca.fit({ data: penguins, X: measures });
rawPca.model.varianceExplained

// %% [markdown]
// The first component now holds 99.99% of the variance. That looks like a perfect summary, but it comes from the units, not from the penguins. The body mass, in grams, varies by thousands, and the first component is the body mass.
//
// > **Note.** A PCA only rotates the points. The Euclidean distances between the points are preserved.
//
// > **Note.** The principal axes of a PCA are random variables. They can be submitted to statistical tests, models, clustering, and so on.
//
// ### Correspondence analysis
//
// Correspondence analysis (CA) is particularly appropriate for abundance and occurrence data. As with principal component analysis, the data given to a CA must be dimensionally homogeneous, that is, every variable must share the same metric: for abundance data, this means that all the counts refer to the same concept, such as individuals, colonies or occupied surfaces. While the PCA preserves the Euclidean distance, the CA preserves the $\chi^2$ distance, which is insensitive to double zeros.
//
// The CA produces $\min(n, p) - 1$ orthogonal principal axes, which capture not the maximum of variance, but the proportion of the squared measures relative to the sum of squares of the matrix, called the *inertia*. The biplot can be presented with `scaling: 1`, where the $\chi^2$ distance is preserved between the sites, or with `scaling: 2`, where the $\chi^2$ distance is preserved between the species. The CA inherits an important property of the $\chi^2$ distance, which puts more distance between a count of 0 and a count of 1 than between 1 and 2, and more between 1 and 2 than between 2 and 3.
//
// For example, on these three sites, we counted one individual of species A fewer than of species B.

// %% [javascript]
const counts = [
  { site: "Site 1", A: 0, B: 1 },
  { site: "Site 2", A: 1, B: 2 },
  { site: "Site 3", A: 9, B: 10 }
];
const chiSquareDistances = ds.ml.distances.distanceMatrix(
  ds.mva.decostand.chiSquare(counts.map((d) => [d.A, d.B])),
  "euclidean"
);
chiSquareDistances.map((row) => row.map((d) => +d.toFixed(2)))

// %% [markdown]
// Yet the $\chi^2$ distance is higher between sites 1 and 2 (0.67) than between sites 2 and 3 (0.28).
//
// The $\chi^2$ distance gives more importance to rare species, which an analysis must take into account. You could remove the rare species from the table, or transform the abundances beforehand with a chord or a Hellinger transformation (`ds.mva.decostand.hellinger`), then run a PCA on the transformed data ([Legendre and Gallagher, 2001](https://doi.org/10.1007/s004420100716)).
//
// #### Application
//
// The table [`varespec`](https://rdrr.io/cran/vegan/man/varechem.html) holds the cover of 44 species of plants on 24 sites of lichen pastures, in relation with the environmental data of the table `varechem`. These data were published in [Väre et al. (1995)](https://doi.org/10.2307/3236351) and exported from the R package [vegan](https://cran.r-project.org/package=vegan). The rows are the sites, identified by their number, and the columns are the species, identified by abbreviations of their Latin names.

// %% [javascript]
const varespecUrl = "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/varespec.csv";
const varespecTable = aq.fromCSV(await fetch(varespecUrl).then((r) => r.text()));
const varespec = varespecTable.objects();
const plants = varespecTable.columnNames().slice(1);
const siteNumbers = varespec.map((d) => d.site);
({ sites: varespec.length, species: plants.length, first: varespec[0] })

// %% [markdown]
// `ds` refuses a table with a row or a column of zeros: a site where nothing was observed has no profile. That isn't the case here. Let's run a CA with `scaling: 1`, and look at the share of the inertia held by each axis.

// %% [javascript]
const caSites = new ds.mva.CA({ scaling: 1 }).fit({ data: varespec, columns: plants });
({
  axes: caSites.model.eigenvalues.length,
  totalInertia: caSites.model.totalInertia,
  firstEigenvalues: caSites.model.eigenvalues.slice(0, 3),
  firstShares: caSites.model.varianceExplained.slice(0, 3)
})

// %% [markdown]
// With 24 sites and 44 species, the CA produces 23 axes. The total inertia is 2.08, and the first two axes hold 25.2% and 17.1% of it. The number of axes to keep can be evaluated with the Kaiser-Guttman and broken stick rules, as for the PCA. The figure shows the share of the inertia of each axis (bars), the expected length of the pieces of the broken stick (red line), and the mean share, under which the Kaiser-Guttman rule drops an axis (dashed line).

// %% [javascript]
const caShares = caSites.model.varianceExplained;
const caStick = Array.from({ length: caShares.length }, (_, k) =>
  ds.core.math.sum(
    Array.from({ length: caShares.length - k }, (_, j) => 1 / (k + j + 1))
  ) / caShares.length
);
Plot.plot({
  height: 260,
  y: { label: "Share of the inertia", grid: true, percent: true },
  x: { label: "Axis", tickFormat: (d) => (d % 5 === 0 || d === 1 ? d : "") },
  marks: [
    Plot.barY(caShares, { x: (d, i) => i + 1, y: (d) => d, fill: "#999" }),
    Plot.line(caStick, { x: (d, i) => i + 1, y: (d) => d, stroke: "red", marker: "dot" }),
    Plot.ruleY([ds.core.math.mean(caShares)], { stroke: "red", strokeDasharray: "4 3" })
  ]
})

// %% [markdown]
// The Kaiser-Guttman rule proposes 7 axes, and the broken stick 5. Let's draw the biplots, first with `scaling: 1`, then with `scaling: 2`. The sites are the points, labelled with their number, and the species are the red diamonds.

// %% [javascript]
ds.plot.ordiplot(caSites.model, { labels: siteNumbers, width: 760, height: 620 }).show(Plot)

// %% [javascript]
const caSpecies = new ds.mva.CA({ scaling: 2 }).fit({ data: varespec, columns: plants });
ds.plot.ordiplot(caSpecies.model, { labels: siteNumbers, width: 760, height: 620 }).show(Plot)

// %% [markdown]
// The **biplot with `scaling: 1`**, the first, shows the distribution of the sites according to the species. The positions of the sites show the contrasts between sites according to the species that cover them. The first axis contrasts sites 2, 3, 9 and 10, on the left, covered mostly by the lichen Cladstel ([*Cladonia stellaris*](https://en.wikipedia.org/wiki/Cladonia_stellaris)), with sites 24, 25 and 28, on the right, covered mostly by the moss Pleuschr ([*Pleurozium schreberi*](https://en.wikipedia.org/wiki/Pleurozium_schreberi)). On the second axis, sites 5, 7 and 13, at the top, are covered by the lichens Cladrang and Cladarbu.
//
// The **biplot with `scaling: 2`**, the second, shows the distribution of the species covers according to the sites. For example, the species Betupube ([*Betula pubescens*](https://en.wikipedia.org/wiki/Betula_pubescens)) and Barbhatc ([*Barbilophozia hatcheri*](https://en.wikipedia.org/wiki/Marchantiophyta)) sit next to site 21, where their covers are the largest. Betupube was found on three sites only, and covers 0.25% of site 21: the $\chi^2$ distance gives such rare species a weight that their cover doesn't.
//
// On both types of biplots, be careful with the sites or the species located near the origin: they can either be close to the mean, or be distributed evenly.
//
// The biplots of a correspondence analysis can take the shape of a boomerang, especially those based on occurrence data. The following table comes from [Verneaux (1973)](https://www.worldcat.org/oclc/496763306), was studied by [Chessel et al. (1987)](http://pbil.univ-lyon1.fr/R/pdf/pps047.pdf), and is distributed in the R package ade4. It counts 27 species of fish at 30 sites along the Doubs, a river of France and Switzerland, with 11 environmental variables that we'll use further on. No fish was observed at site 8: we remove it before the CA.

// %% [javascript]
const doubsUrl = "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/doubs.csv";
const doubsTable = aq.fromCSV(await fetch(doubsUrl).then((r) => r.text()));
const doubs = doubsTable.objects();
const environment = doubsTable.columnNames().slice(1, 12);
const fish = doubsTable.columnNames().slice(12);
const occupied = doubs.filter((d) => ds.core.math.sum(fish.map((name) => d[name])) > 0);
const doubsCa = new ds.mva.CA({ scaling: 2 }).fit({ data: occupied, columns: fish });
ds.plot.ordiplot(doubsCa.model, { labels: occupied.map((d) => d.site) }).show(Plot)

// %% [markdown]
// The site numbers correspond to their position along the river, 1 being upstream and 30 downstream. The first axis discriminates upstream and downstream: sites 19 to 30 are gathered on the left. The second axis shows two niches upstream, sites 1 to 10 at the bottom and sites 13 to 16 at the top. Although there's a discontinuity in the river, there's a continuity in the abundances. This effect can be corrected by removing the trend from the correspondence analysis with a *detrended correspondence analysis* (DCA), which `ds` doesn't offer.
//
// *Multiple correspondence analysis* (MCA) is useful for the ordination of categorical data. It isn't covered in this course.
//
// ### Multidimensional scaling
//
// Multidimensional scaling (MDS), or [*manifold learning*](https://scikit-learn.org/stable/modules/manifold.html), relies on the associations between objects (Q mode) or between variables (R mode) to reduce their dimensions. While the principal component analysis preserves the Euclidean distance and the correspondence analysis preserves the $\chi^2$ distance, MDS preserves the association that you select at your convenience. MDS aims to represent, in a limited number of dimensions (often 2), the distance (or dissimilarity) between the objects (or the variables) in the multidimensional space.
//
// There are two types of MDS. **Metric MDS** (sometimes the *metric* is dropped, MDS, and sometimes we speak of *classical MDS*) aims to represent faithfully the distance between the objects or the variables. Metric MDS should only be used when the metric is neither Euclidean nor $\chi^2$, and you wish to preserve the distances between the objects. Metric MDS is also called *principal coordinates analysis* (PCoA).
//
// **Non-metric MDS** (NMDS), on the other hand, aims to represent the order of the distances between the objects or the variables. It's an approach based on ranks: the NMDS aims to represent which objects are closer to or farther from one another, rather than their similarity in the multidimensional space.
//
// **Isomap**, for *isometric feature mapping*, is an extension of MDS that reconstructs the distances from the points found in the neighbourhood. Isomaps are able to flatten data with complex shapes.
//
// We'll only cover metric MDS (`ds.mva.PCoA`) and non-metric MDS (`ds.mva.NMDS`).
//
// #### Application
//
// Let's use a small table of abundances: the number of birds of nine species observed at four sites. The Bray-Curtis dissimilarity will be used.

// %% [javascript]
const birdSpecies = [
  "Chipping Sparrow", "Red-breasted Nuthatch", "Ruby-throated Hummingbird",
  "Blue Jay", "Song Sparrow", "American Goldfinch", "White-throated Sparrow",
  "Black-capped Chickadee", "Bohemian Waxwing"
];
const birds = [
  [1, 1, 0, 3, 1, 0, 1, 20, 66],
  [0, 0, 1, 2, 0, 9, 0, 1, 0],
  [0, 0, 0, 0, 5, 6, 0, 1, 0],
  [3, 0, 0, 0, 2, 0, 0, 0, 0]
];
const bray = ds.ml.distances.distanceMatrix(birds, "braycurtis");
const brayCells = bray.flatMap((row, i) =>
  row.map((value, j) => ({ from: `Site ${i + 1}`, to: `Site ${j + 1}`, value }))
);
Plot.plot({
  width: 360,
  height: 300,
  marginLeft: 50,
  color: { scheme: "Blues", legend: true, label: "Bray-Curtis dissimilarity" },
  x: { label: null },
  y: { label: null },
  marks: [
    Plot.cell(brayCells, { x: "to", y: "from", fill: "value" }),
    Plot.text(brayCells, { x: "to", y: "from", text: (d) => d.value.toFixed(2), fill: (d) => (d.value > 0.6 ? "white" : "black") })
  ]
})

// %% [markdown]
// Sites 2 and 3 should be the closest to each other (0.44), then sites 3 and 4 (0.76). The other pairs are at about the same distance, between 0.94 and 1. Let's run the metric MDS. The species are placed at the weighted averages of the site scores (`wascores`), for reference.

// %% [javascript]
const pcoa = new ds.mva.PCoA().fit({ dissimilarity: bray });
const birdSites = pcoa.model.scores.map((s, i) => ({ x: s.pcoa1, y: s.pcoa2, label: `Site ${i + 1}` }));
const speciesAt = (points) => {
  // Species at the same place share one label, one name per line
  const wa = ds.mva.nmds.wascores(points, birds, { expand: false });
  const groups = Object.entries(Object.groupBy(wa.map(([x, y], j) => ({ x, y, name: birdSpecies[j] })),
    (d) => `${d.x.toFixed(3)} ${d.y.toFixed(3)}`));
  return groups.map(([, members]) => ({ ...members[0], label: members.map((d) => d.name).join("\n") }));
};
const birdMap = (sites, species, labels) =>
  Plot.plot({
    grid: true,
    inset: 30,
    marginLeft: 70,
    marginRight: 130,
    aspectRatio: 1,
    x: { label: labels[0] },
    y: { label: labels[1] },
    marks: [
      Plot.dot(sites, { x: "x", y: "y", fill: "black", r: 4 }),
      Plot.text(sites, { x: "x", y: "y", text: "label", fontSize: 13, fontWeight: "bold", textAnchor: "end", dx: -8 }),
      Plot.dot(species, { x: "x", y: "y", fill: "red", r: 2.5 }),
      Plot.text(species, { x: "x", y: "y", text: "label", fill: "red", fontSize: 10, textAnchor: "start", lineAnchor: "top", dx: 8, dy: -6 })
    ]
  });
birdMap(birdSites, speciesAt(pcoa.model.scores.map((s) => [s.pcoa1, s.pcoa2])), ["PCoA1", "PCoA2"])

// %% [markdown]
// We do observe that sites 2 and 3 are the closest. Sites 3 and 4 are farther apart. Sites 1, 2 and 4 form roughly an equilateral triangle, which is what we should expect. The wascores juxtapose the species on the sites, for reference. The hummingbird is present only at site 2. Site 1 is populated by waxwings and chickadees, and it's the only site where a nuthatch was observed. Goldfinches were observed at sites 2 and 3. At site 4, only sparrows were observed, which were also observed elsewhere, except at site 2.
//
// Non-metric MDS works the same way as metric MDS, except that the distance is based on ranks. What counts is the order of the dissimilarities, not their values: for site 4, site 3 is the nearest (0.76), then site 1 (0.96), then site 2 (1). An NMDS starts from a configuration, and moves the points until the order of their distances matches the order of the dissimilarities as well as possible. The *stress* measures what's left of the mismatch: 0 is a perfect match. `ds.mva.NMDS` repeats the search from 20 starting configurations, and keeps the one with the lowest stress. The cell below runs it twice, with two seeds.

// %% [javascript]
const birdNmds = [1, 2].map((seed) => new ds.mva.NMDS({ k: 2, seed }).fit({ dissimilarity: bray }));
birdNmds.map((fit) => fit.model.stress)

// %% [javascript]
Plot.plot({
  grid: true,
  inset: 50,
  height: 320,
  fx: { label: null },
  x: { label: "NMDS1" },
  y: { label: "NMDS2" },
  marks: [
    Plot.frame(),
    Plot.text(
      birdNmds.flatMap((fit, f) => fit.model.scores.map((s, i) => ({
        x: s.nmds1, y: s.nmds2, label: `Site ${i + 1}`, fit: `Seed ${f + 1}`
      }))),
      { x: "x", y: "y", fx: "fit", text: "label", fontSize: 13, fontWeight: "bold" }
    )
  ]
})

// %% [markdown]
// Both configurations have a stress of 0: both respect the order of the six dissimilarities, and yet they don't look alike. With the first seed, site 3 is as close to site 2 as to site 4. With the second, the four sites form a square. With four sites, there are only six dissimilarities to order, and many configurations respect that order. The NMDS can't choose between them. On this table, the PCoA, which places the sites from the values of the dissimilarities and not only from their order, is the one to read.
//
// With more sites, the NMDS has more to work with. Let's compare the PCoA and the NMDS of the 24 sites of `varespec`, again with the Bray-Curtis dissimilarity, the default of `ds.mva.NMDS`.

// %% [javascript]
const varePcoa = new ds.mva.PCoA({ metric: "braycurtis" }).fit({ data: varespec, columns: plants });
const vareNmds = new ds.mva.NMDS({ k: 2, seed: 1 }).fit({ data: varespec, columns: plants });
({
  pcoaShares: varePcoa.model.varianceExplained.slice(0, 2),
  pcoaNegativeShare: varePcoa.model.negativeShare,
  nmdsStress: vareNmds.model.stress
})

// %% [javascript]
Plot.plot({
  grid: true,
  inset: 20,
  height: 340,
  fx: { label: null, domain: ["PCoA", "NMDS"] },
  x: { label: "Axis 1" },
  y: { label: "Axis 2" },
  marks: [
    Plot.frame(),
    Plot.text(
      [
        ...varePcoa.model.scores.map((s, i) => ({ x: s.pcoa1, y: s.pcoa2, site: siteNumbers[i], method: "PCoA" })),
        ...vareNmds.model.scores.map((s, i) => ({ x: s.nmds1, y: s.nmds2, site: siteNumbers[i], method: "NMDS" }))
      ],
      { x: "x", y: "y", fx: "method", text: "site", fontSize: 11 }
    )
  ]
})

// %% [markdown]
// The first two axes of the PCoA hold 36.5% and 23.6% of the sum of the positive eigenvalues. The Bray-Curtis dissimilarity isn't a Euclidean distance: some eigenvalues are negative, and their sum is 5.4% of the sum of the positive ones (`negativeShare`). Their axes can't be drawn. The NMDS reaches a stress of 0.10. [Clarke (1993)](https://doi.org/10.1111/j.1442-9993.1993.tb00438.x) reads a stress below 0.1 as a good ordination, below 0.2 as a still useful picture, and above 0.3 as close to arbitrary.
//
// The two maps place the sites in much the same way, except that the second axis is flipped: the sign of an axis is arbitrary. On both, the lichen sites 2, 3, 9 and 10 sit on the left, and the moss sites 24, 25 and 28 on the right, as on the CA.
//
// To check an NMDS, the *Shepard diagram* draws, for each of the 276 pairs of sites, the distance on the map against the dissimilarity. The red steps are the monotone regression: the closest distances to the points that keep the order of the dissimilarities. The stress measures the scatter of the points around the steps.

// %% [javascript]
const shepard = vareNmds.model.shepard;
const shepardPoints = shepard.dissimilarity.map((dissimilarity, i) => ({
  dissimilarity, distance: shepard.distance[i], fitted: shepard.fitted[i]
}));
Plot.plot({
  grid: true,
  height: 320,
  x: { label: "Bray-Curtis dissimilarity" },
  y: { label: "Distance on the NMDS map" },
  marks: [
    Plot.dot(shepardPoints, { x: "dissimilarity", y: "distance", fill: "#999", r: 2.5 }),
    Plot.line(shepardPoints, { x: "dissimilarity", y: "fitted", stroke: "red", curve: "step-after" })
  ]
})

// %% [markdown]
// For more details, I invite you to refer to [Borcard et al. (2011)](https://link.springer.com/book/10.1007/978-1-4419-7976-6).
//
// #### Conclusion on unconstrained ordination
//
// When the data are Euclidean, principal component analysis should be used. When the metric is the $\chi^2$ distance, we'll prefer correspondence analysis. If the metric is another one, multidimensional scaling is preferable. In this last case, if you're looking for a simplified representation of the distances between objects or variables, you'll use a metric MDS. Conversely, if you want a representation more faithful to the rank of the distances, you'll prefer the non-metric MDS.
//
//
// ## Constrained ordination
//
// While unconstrained ordination lets you draw a portrait of your variables, constrained (or canonical) ordination lets you test statistically, and represent, the relation between explanatory variables (such as environmental conditions) and one or more response variables (such as the species observed).
//
// - Discriminant analysis has a single response variable, which describes the membership in a category.
// - Redundancy analysis links several responses to several explanatory variables.
// - Canonical correspondence analysis is preferred when the responses are sparse (many columns with many zeros, such as abundances).
//
// ### Linear discriminant analysis
//
// While a PCA looks for the perspective in which the points are the most spread out, a discriminant analysis looks for the perspective in which the groups are the most spread out. The groups can be known (a cultivar, a region) or assigned (by a clustering, for example). The representation as a biplot shows the differences between the groups, and the variables responsible for the discrimination.
//
// Linear discriminant analysis (LDA) was developed by [Fisher (1936)](https://doi.org/10.1111/j.1469-1809.1936.tb02137.x), who used as an example the dimensions of iris flowers collected by Edgar Anderson on the Gaspé Peninsula, in eastern Quebec, my native region (am I chauvinistic enough?). The data set is widely used as an example in multivariate analysis.
//
// Just as a PCA is statistically valid for multinormal data, an LDA assumes that the groups are multinormal and that their covariances are homogeneous, which is rarely the case in science. [Williams (1983)](https://doi.org/10.2307/1937836) nevertheless reports evidence that these rules can be moderately transgressed without large changes in the classification rates, depending on the severity of the transgressions. Box's M test evaluates the homogeneity of the covariances, with a reputation for being particularly severe; `ds` doesn't offer it.

// %% [javascript]
const lda = new ds.mva.LDA({ scale: true, scaling: 2 });
lda.fit({ data: penguins, X: measures, y: "Species" });
ds.plot.ordiplot(lda.model, { colorBy: species }).show(Plot)

// %% [markdown]
// The first discriminant axis holds 86.5% of the separation between the species, and the second 13.5%. The first axis separates the Gentoos (mean score −1.29) from the two other species: the arrows of the flipper length and of the body mass point towards the Gentoos, and the arrow of the beak depth away from them. The second axis separates the Chinstraps (1.59) from the Adélies (−0.63), along the arrow of the beak length.
//
// Unlike the PCA, the LDA maximizes the separation between the groups. Since it received the species, this separation isn't a discovery: the PCA, which already separated the species on average without knowing them, is the stronger evidence.
//
// The LDA can also classify, that is, predict a category from the variables (Chapter 11). The cell below asks it for the species of each penguin.

// %% [javascript]
const guessed = lda.predict({ data: penguins, X: measures });
guessed.filter((name, i) => name === species[i]).length

// %% [markdown]
// The LDA finds the species of 330 of the 333 penguins. The count is flattering, because the LDA is tested on the penguins it learned from. Chapter 11 shows how to test a prediction honestly.
//
// ### Redundancy analysis
//
// Redundancy analysis (RDA) summarizes the linear relations between response variables and explanatory variables. The "redundancy" lies in using two tables that hold concordant information. It's an elegant way to carry out a multiple linear regression whose predicted values are submitted to a principal component analysis ([Borcard et al., 2011](https://link.springer.com/book/10.1007/978-1-4419-7976-6)).
//
// 1. **Regression.** Each response variable $y_j$ of the table $Y$ is regressed on the explanatory variables $X$. We obtain a table of predicted values $\hat{Y}$ and a table of residuals $Y_{res} = Y - \hat{Y}$.
// 2. **Principal component analysis.** A PCA is carried out on the predicted values $\hat{Y}$. A PCA can also be carried out on the residuals $Y_{res}$.
// 3. **Scores.** The eigenvectors are used to compute the scores of the observations.
//
// Let's explain the four measurements of the penguins (the table $Y$) by the species and the sex (the table $X$). An Adélie female has 0 in the three columns `Chinstrap`, `Gentoo` and `Male`: she's the reference. The cell displays the share of the variance of the measurements explained by the species and the sex.

// %% [javascript]
const predictors = ["Chinstrap", "Gentoo", "Male"];
const rda = new ds.mva.RDA({ scale: true, scaling: 2 });
rda.fit({ data: penguins, response: measures, predictors });
rda.model.constrainedVariance

// %% [markdown]
// The species and the sex explain 83.1% of the variation of the four measurements. Let's fit the analysis with each one alone.

// %% [javascript]
const explainedBy = (columns) =>
  new ds.mva.RDA({ scale: true, scaling: 2 })
    .fit({ data: penguins, response: measures, predictors: columns })
    .model.constrainedVariance;
({
  species: explainedBy(["Chinstrap", "Gentoo"]),
  sex: explainedBy(["Male"])
})

// %% [markdown]
// The species alone explains 70.8% of the variation, and the sex alone 12.6%.
//
// Being a collection of regressions, an RDA can be tested statistically. A permutation test shuffles the rows of the explanatory table, which breaks their link with the responses, and repeats the analysis 999 times.

// %% [javascript]
rda.permutationTest({ permutations: 999, seed: 1 })

// %% [markdown]
// The `pValue` is 0.001: none of the 999 shuffled tables explained as much variance as the real one. With 999 permutations, it's the smallest *p*-value the test can return.
//
// The figure of an RDA adds the explanatory variables to the biplot: it's a *triplot*.
//
// **Distance triplot** (`scaling: 1`). The angles between the explanatory variables reflect their correlations.
//
// **Correlation triplot** (`scaling: 2`). The angles between all the variables, responses or explanatory, reflect their correlations. The distances between the observations don't approximate their Euclidean distances.
//
// Here is the correlation triplot.

// %% [javascript]
ds.plot.ordiplot(rda.model, { colorBy: species }).show(Plot)

// %% [markdown]
// The first axis holds 76.8% of the explained variance. The arrow of `Gentoo` points in the direction of the flipper length and of the body mass, and opposite to the beak depth: Gentoos are large penguins with shallow beaks. On the second axis, the arrows of `Chinstrap` and of `Male` point in the same direction as the beak length.
//
// With abundance matrices, it's better with an RDA to transform them beforehand with a compositional, chord or Hellinger transformation (`ds.mva.decostand.hellinger`). Another option is to run an RDA on an association matrix by way of a principal coordinates analysis ([Legendre and Anderson, 1999](https://www.jstor.org/stable/2657192)). Finally, raw abundance data should rather go through a canonical correspondence analysis.
//
// ### Canonical correspondence analysis
//
// Canonical correspondence analysis (CCA) was originally designed to study the links between environmental variables and the abundance (counts) or the occurrence (presence-absence) of species ([ter Braak, 1986](https://doi.org/10.2307/1938672)). The CCA is to the RDA what the CA is to the PCA. While the RDA preserves the Euclidean distances between dependent and independent variables, the CCA preserves the $\chi^2$ distances. Like the CA, it inherits an important property of the $\chi^2$ distance: more importance is given to rare species.
//
// Canonical correspondence analysis is often used in the literature, but in many cases an RDA on transformed abundance data will give more interpretable results ([Legendre and Gallagher, 2001](https://doi.org/10.1007/s004420100716)).
//
// > **Watch out: CCA isn't CCA.** The same initials also designate *canonical correlation analysis*, a different method, which `ds` calls `ds.mva.CanCor`. In `ds`, as in the R package vegan, `CCA` is the canonical correspondence analysis.
//
// #### Application
//
// This application concerns abundance data. Let's go back to the fish of the Doubs. The table holds 11 environmental variables: the distance from the source (`dfs`), the altitude (`alt`), the slope (`slo`), the minimum flow (`flo`), the pH (`pH`), the hardness of the water (`har`), and its concentrations of phosphates (`pho`), nitrates (`nit`), ammonium (`amm`) and dissolved oxygen (`oxy`), and the biological oxygen demand (`bdo`). As for the CA, the observations holding only zeros must be removed beforehand: we use the table `occupied`, without site 8. As with the RDA, the species are the `response`, and the environmental variables the `predictors`.

// %% [javascript]
const doubsCca = new ds.mva.CCA({ scaling: 2 })
  .fit({ data: occupied, response: fish, predictors: environment });
({
  totalInertia: doubsCca.model.totalInertia,
  constrainedProportion: doubsCca.model.constrainedProportion,
  firstShares: doubsCca.model.varianceExplained.slice(0, 2)
})

// %% [markdown]
// The environmental variables explain 71.7% of the inertia of the fish table. The first constrained axis holds 63.9% of this explained inertia, and the second 14.6%. As for the RDA, a permutation test shuffles the rows of the environmental table 999 times.

// %% [javascript]
doubsCca.permutationTest({ permutations: 999, seed: 1 })

// %% [markdown]
// None of the 999 shuffled tables explained as much inertia as the real one: the `pValue` is 0.001. Let's compare the two triplots.

// %% [javascript]
const doubsCcaDistance = new ds.mva.CCA({ scaling: 1 })
  .fit({ data: occupied, response: fish, predictors: environment });
ds.plot.ordiplot(doubsCcaDistance.model, { labels: occupied.map((d) => d.site) }).show(Plot)

// %% [javascript]
ds.plot.ordiplot(doubsCca.model, { labels: occupied.map((d) => d.site) }).show(Plot)

// %% [markdown]
// **Distance triplot** (`scaling: 1`, the first).
//
// > (1) The projection of the response variables at a right angle on the explanatory variables approximates the response on the explanation. (2) An object (site or response) located near an explanatory variable is more likely to have the count `1`. (3) The distances between the variables (responses and explanatory) approximate the $\chi^2$ distance (adapted translation of [Borcard et al., 2011](https://link.springer.com/book/10.1007/978-1-4419-7976-6)).
//
// **Correlation triplot** (`scaling: 2`, the second).
//
// > (1) The optimal value of a species on a quantitative environmental variable can be obtained by projecting the species at a right angle on the variable. (2) A species located near an environmental variable is likely to be found in greater abundance at the sites of status `1` for this variable. (3) The distances don't approximate the $\chi^2$ distance (adapted translation of [Borcard et al., 2011](https://link.springer.com/book/10.1007/978-1-4419-7976-6)).
//
// On the first axis, the altitude, the slope and the dissolved oxygen point towards the upstream sites and the brown trout (Satr), the bullhead (Cogo), the grayling (Thth) and the minnow (Phph). The distance from the source and the flow point the other way, towards the downstream sites.
//
// ## Conclusion on ordination
//
// When the data are Euclidean, use a principal component analysis. When the metric is the $\chi^2$ distance, prefer a correspondence analysis, and for another metric, multidimensional scaling. When the groups are known and you want to describe them, use a discriminant analysis. When you have a hypothesis about what explains several variables, use a redundancy analysis, or a canonical correspondence analysis for abundances.
//
// ## Exercises
//
// 1. Run a PCA on the four measurements of the Gentoos alone. How do the share of variance of the first axis and the loadings change?
// 2. A report shows a biplot whose two axes hold 31% and 12% of the variance, and concludes that the samples form two groups. What would you ask the authors?
// 3. Run an RDA of the four measurements explained by the island, coded with 0 and 1. How much variance does the island explain, compared with the species? The Gentoos live only on Biscoe and the Chinstraps only on Dream: how does that affect what you can conclude about the islands?
// 4. Transform the fish of the Doubs with `ds.mva.decostand.hellinger`, and run an RDA explained by the 11 environmental variables. Compare its triplot with the triplot of the CCA. Which species move the most, and why?
// 5. A report shows an NMDS of 5 lakes with a stress of 0.01, and concludes that the map is reliable. What would you ask the authors?
