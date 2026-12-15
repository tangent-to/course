const _79 = (md) => {
return (
md`# 1. Ordinations
## Visualizing and exploring multidimensional data

*This notebook is part of a [collection](https://observablehq.com/collection/@essi/data-science-with-tangent) showcasing [\`tangent/ds\`](https://tangent-to.github.io/ds/)*.

Multidimensional data are hard to picture. Our minds can easily grasp one, two, and three dimensions. But more than that, we start losing track of what’s close, what’s far, and which direction “variation” even points to. Ordination methods are ways to *flatten* those many dimensions onto a smaller space while keeping the essence of how observations relate to one another.

Here, we’ll explore three of them:

- **PCA (principal components analysis)** the most common, for structure and gradients
- **LDA (linear discriminant Aaalysis)** — for separating known groups
- **RDA (redundancy analysis)** — for linking responses to predictors

When to use which:

| Method | Type | Question it Answers | Use When |
|--------|------|---------------------|----------|
| **PCA** | Unsupervised | What directions show the most variation? | Exploring patterns, no labels |
| **LDA** | Supervised | What directions best separate my groups? | Have categories, want classification |
| **RDA** | Supervised | How do predictors explain my responses? | Multiple response variables |`
)
};

const _499 = (md) => {
return (
md`Let's load the penguins data set.`
)
};

const _4 = async (display) => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
display(penguinsData)
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _130 = (md) => {
return (
md`## Penguin exploration

Exploring data data is crutial to understand them before multivariate analyses. The penguins data set includes two dimensions of their bill (beak), the lenght of the flippers (wings), their body mass as well as species, island and sex. Each variable can me examined individually or in a bivariate manner.`
)
};

const _233 = () => {
const numeric_fields = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
]
return {numeric_fields};
};

const _263 = function viewof$penguins_xvar(Inputs,numeric_fields){return(
Inputs.select(numeric_fields, {
  label: "X-axis",
  value: "Beak Length (mm)"
})
)};

const _259 = function viewof$penguins_yvar(Inputs,numeric_fields){return(
Inputs.select(numeric_fields, {
  label: "Y-axis",
  value: "Beak Depth (mm)"
})
)};

const _279 = function(Plot,penguinsData,penguins_xvar,penguins_yvar){return(
Plot.plot({
  height: 500,
  grid: true,
  insetRight: 60,
  insetBottom: 70,
  color: { legend: true },
  marks: [
    // scatter
    Plot.dot(penguinsData, {
      x: penguins_xvar,
      y: penguins_yvar,
      fill: "Species",
      r: 4,
      opacity: 0.8
    }),

    // marginal "rug" for x
    Plot.dot(
      penguinsData,
      Plot.dodgeY({
        x: penguins_xvar,
        anchor: "bottom",
        r: 2,
        fill: "Species"
      })
    ),

    // marginal "rug" for y
    Plot.dot(
      penguinsData,
      Plot.dodgeX({
        y: penguins_yvar,
        anchor: "right",
        r: 2,
        fill: "Species"
      })
    )
  ]
})
)};

const _128 = (md) => {
return (
md`## Principal Component Analysis (PCA)

PCA is an unsupervised dimension reduction technique that finds new axes (principal components) that capture the maximum variance in your data. It doesn't use group labels - it just looks at the overall variation.Think of a PCA as a rotation of your data cloud. Imagine the penguins floating in a 4D space defined by their beak, flipper, and body size. You rotate that space until you find the direction where they’re the most spread out. Then you take a flat picture (a projection) of that orientation. That picture is the *biplot*. In this 2D space, x-axis is the first principal component, the direction of maximum spread. The second one, on the y-axis, is orthogonal to the first. The next direction of maximum variance, is still orthogonal, and so on. So PCA builds a new coordinate system aligned with the natural “stretch” of the data.

PCA are useful to

- visualize high-dimensional data in 2D with biplots to eximine distances beween observartions and correlations between variables,
- reduce noise (retain only top PCs),
- discover hidden patterns, or
- preprocessing for machine learning.`
)
};

const _121 = (md) => {
return (
md`In \`tangent/ds\`, you need need first to create a portable object of your model, then apply operations to it. In the case of a PCA, you have to create your PCA model with \`new ds.mva.PCA\`, i.e. a new PCA object from the \`mva\` (multivariate data analysis).`
)
};

const _53 = (ds,penguinsData) => {
const pca_model = new ds.mva.PCA({
  nComponents: 2,
  scale: true,
  center: true,
  scaling: 2
});
const penguinsPCA = pca_model.fit({
  data: penguinsData // automatically keeps only numerical columns
});
return {pca_model,penguinsPCA};
};

const _215 = function(ds,penguinsPCA,Plot){return(
ds.plot
  .ordiplot(penguinsPCA.model, {
    colorBy: "Species",
    loadingFactor: 0
  })
  .show(Plot)
)};

const _389 = (md,tex) => {
return (
md`### Standardization

The \`scale\` and \`center\` arguments are used to compute the z-scores, i.e. transforming them so the have a mean of 0 and a variance of 1. The z-scores are then passed into the PCA. Standardization is a preprocess approach.

### Scaling

The *scaling* is a post-process, happening after the PCA to represent scores (the eigen values of your data points) and loadings (the eigenvectors of your original axes) for better assessment on a *biplot*. The \`scaling\` argument can be \`0\` for no scaling (default), \`1\` for *distance* scaling and \`2\` for correlation scaling. When presenting a biplot, it is important to write in the caption which scaling is used.

| Scaling | Description | Site Scores (${tex `U'`}) | Species Scores (${tex `V'`}) |
| :---: | :---: | :---: | :---: |
| **0** | **No scaling** | ${tex `U' = U`} | ${tex `V' = V`} |
| **1** | **Distance Scaling** (or **Row Scaling**) | ${tex `U' = U \sqrt{\Lambda}`} | ${tex `V' = V`} |
| **2** | **Correlation Scaling** (or **Column Scaling**) | ${tex `U' = U`} | ${tex `V' = V \sqrt{\Lambda}`} |

Scaling 0, rarely used for biplots, is rather used as a preprocess technique for machine learning, where dimensional reduction to a smaller set of principal components can help reducing noise. For biplots, the choice of scaling determines which property is best preserved or represented, whether you intend to assess the proximity of scores (points) in scaling 1 or the correlations between loadings by the angles between them in scaling 2.
`
)
};

const _511 = (md) => {
return (
md`### Interpretation of the PCA biplot

Scaling 2 is used mostly to interpret the arrows.

- Angles betwee variables are prooortional to their correlation. Flipper lenght and body mass are highly and positivement correlated, and negatively correlated against beal depth.
- The leght of the arrows are almost equal, suggesting that they are well represented in this 2D space.

We would rather interpret the dots in scaling 1, but scaling 2 nevertheless gives an idea of distances between the dots.

- The colored biplot shows that two clusters are clearly defined by species using beak depth, and the left cluster, although having some mixing, is mostly separated along beal lenght.`
)
};

const _490 = (md) => {
return (
md`### Scree Plot

The scree plot is often use to select how many component you might want to keep by showing how much variance each component explains.`
)
};

const _483 = function(ds,penguinsPCA,Plot){return(
ds.plot
  .plotScree(penguinsPCA.model, {
    width: 600,
    height: 300,
    style: "variance" // or "cumulative"
  })
  .show(Plot)
)};

const _514 = (md) => {
return (
md`The variance declines rapidly. This is coherent with the analysis of the loadings, where we concluded that variables are well represented in the 2D space of the biplot.`
)
};

const _297 = (md) => {
return (
md`## Linear discriminant analysis

If PCA shows *how* individuals vary, LDA asks *which combinations of variables best separate known groups* — here, species. You can think of it as rotating the space again, but now to pull apart the group centroids as much as possible while keeping each group tight. The \`.fit()\` method of a \`LDA\` object takes two arguments, the features and the target. In LDA, the target is categorical.

LDA is useful to

- maximize separation between known groups,
- build classifiers,
- identify most discriminating variables, or
- use visualization emphasizing group differences.`
)
};

const _158 = (ds,penguinsData,numeric_fields) => {
  const lda_model = new ds.mva.LDA({
    nComponents: 2,
    scaling: 2,
    scale: true,
    center: true
  });
  const penguinsLDA = lda_model.fit({
    data: penguinsData,
    X: numeric_fields,
    y: "Species"
  });
return {lda_model,penguinsLDA};
};

const _164 = function(ds,penguinsLDA,Plot){return(
ds.plot
  .ordiplot(penguinsLDA.model, {
    // colorBy: "Species", // automatic with LDA
    loadingFactor: 0
  })
  .show(Plot)
)};

const _521 = (md) => {
return (
md`### Interpreting the LDA biplot

- In the PCA, species overlap somewhat because it maximizes total variance, not group separation. In the LDA, species form tight, well-separated clusters because it explicitly maximizes group differences.
- LD1 (horizontal axis) captures the most discrimination between species and LD2 (vertical axis) captures the second-most discrimination. LDA finds that these species are quite distinct based on their body measurements.
- The arrows show which measurements contribute most to separating species.`
)
};

const _186 = (md,tex) => {
return (
md`## Redundancy analysis

Take two clouds of points, one for your targets ${tex`Y`} (targets you want to explain, like body mass or flipper length), and one for your features ${tex`X`} (features that might explain them, like beak size).

RDA asks “if I could tilt and stretch the target data in the same directions as the feature data, what part of the variation in ${tex`Y`} would line up?” It does this in two steps.

1. Align the responses with the predictors — that’s just multiple regressions done all at once. Every column of ${tex`Y`} (each trait) is regressed against by the same predictors in ${tex`X`}. The result, ${tex`\hat{Y}`}, is the version of ${tex`Y`} that can be drawn as a mixture of the predictors. You can think of this as leaning the ${tex`Y`} cloud toward ${tex`X`}.
2. Flatten that explained part with a PCA — rotate the fitted cloud and take its most stretched directions.Those axes show the major gradients that predictors produce in the responses.

That’s why we call this kind of RDA a *constrained PCA*: it’s still PCA geometry, but only inside the slice of space that ${tex`X`} can explain. The rest — the residuals (${tex`E=Y-\hat{Y}`}) — is what’s left unexplained. You can run a separate PCA on those if you want to see what structure remains after accounting for ${tex`X`}.

You might find RDA useful to

- understand how predictors explain multiple responses,
- analyze community data (species composition explained by environment),
- test which predictors matter most, or
- visualize multivariate relationships.`
)
};

const _197 = (ds,penguinsData) => {
const encoder = new ds.core.table.OneHotEncoder();
const encoded = encoder.fitTransform({
  data: penguinsData,
  columns: ["Species", "Sex", "Island"]
});
const penguinsWithOneHot = penguinsData.map((row, i) => ({
  ...row,
  ...encoded[i]
}));
const rda = new ds.mva.RDA({
  nComponents: 2,
  scaling: 1,
  scale: true
});

const penguinsRDA = rda.fit({
  data: penguinsWithOneHot,
  response: ["Species_Chinstrap", "Species_Gentoo"], // One category, here "Species_Adelie", can be removed since it can be deduced from absence in other categories (if 0 in Species_Chinstrap and 0 in Species_Gentoo, the category must be the removed one, Species_Adelie)
  predictors: [
    "Beak Length (mm)",
    "Beak Depth (mm)",
    "Body Mass (g)",
    "Flipper Length (mm)"
  ]
});
return {encoder,encoded,penguinsWithOneHot,rda,penguinsRDA};
};

const _222 = function(ds,penguinsRDA,penguinsData,Plot){return(
ds.plot
  .ordiplot(penguinsRDA.model, {
    colorBy: penguinsData.map((d) => d.Species), // .fit loses the link to original data, but color can be specified as array
    loadingFactor: 0,
    predictorFactor: 0
  })
  .show(Plot)
)};

const _531 = (md) => {
return (
md`### Interpreting the RDA Biplot

- There are two types of arrows. Red arrows  design the predictors (the environment) and blue arrows the responses (species encoded variables).
- RDA axes show the variation in species composition that can be explained by the measurements.
- Similar to LDA, species should be well-separated.
- The relationship between measurement arrows and species arrows shows which measurements best distinguish which species. The island well determines the species. Chinstrap penguins seem to tend being females. In terms of physionomy, beak dimensions seem to carry more useful information than flipper length and body mass.`
)
};

const _468 = (md) => {
return (
md`## Appendix`
)
};

const _15 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.define("cell 79", ["md"], _79);
  main.define("cell 499", ["md"], _499);
  main.define("cell 4", ["display"], _4);
  main.define("penguinsResponse", ["cell 4"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 4"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 4"], (_) => _.penguinsData);
  main.define("cell 130", ["md"], _130);
  main.define("cell 233", [], _233);
  main.define("numeric_fields", ["cell 233"], (_) => _.numeric_fields);
  main.define("viewof$penguins_xvar", ["Inputs","numeric_fields"], _263);
  main.define("penguins_xvar", ["Generators", "viewof$penguins_xvar"], (G, _) => G.input(_));
  main.define("viewof$penguins_yvar", ["Inputs","numeric_fields"], _259);
  main.define("penguins_yvar", ["Generators", "viewof$penguins_yvar"], (G, _) => G.input(_));
  main.define("cell 279", ["Plot","penguinsData","penguins_xvar","penguins_yvar"], _279);
  main.define("cell 128", ["md"], _128);
  main.define("cell 121", ["md"], _121);
  main.define("cell 53", ["ds","penguinsData"], _53);
  main.define("pca_model", ["cell 53"], (_) => _.pca_model);
  main.define("penguinsPCA", ["cell 53"], (_) => _.penguinsPCA);
  main.define("cell 215", ["ds","penguinsPCA","Plot"], _215);
  main.define("cell 389", ["md","tex"], _389);
  main.define("cell 511", ["md"], _511);
  main.define("cell 490", ["md"], _490);
  main.define("cell 483", ["ds","penguinsPCA","Plot"], _483);
  main.define("cell 514", ["md"], _514);
  main.define("cell 297", ["md"], _297);
  main.define("cell 158", ["ds","penguinsData","numeric_fields"], _158);
  main.define("lda_model", ["cell 158"], (_) => _.lda_model);
  main.define("penguinsLDA", ["cell 158"], (_) => _.penguinsLDA);
  main.define("cell 164", ["ds","penguinsLDA","Plot"], _164);
  main.define("cell 521", ["md"], _521);
  main.define("cell 186", ["md","tex"], _186);
  main.define("cell 197", ["ds","penguinsData"], _197);
  main.define("encoder", ["cell 197"], (_) => _.encoder);
  main.define("encoded", ["cell 197"], (_) => _.encoded);
  main.define("penguinsWithOneHot", ["cell 197"], (_) => _.penguinsWithOneHot);
  main.define("rda", ["cell 197"], (_) => _.rda);
  main.define("penguinsRDA", ["cell 197"], (_) => _.penguinsRDA);
  main.define("cell 222", ["ds","penguinsRDA","penguinsData","Plot"], _222);
  main.define("cell 531", ["md"], _531);
  main.define("cell 468", ["md"], _468);
  main.define("cell 15", [], _15);
  main.define("ds", ["cell 15"], (_) => _.ds);
  return main;
}
