const _313 = (md) => {
return (
md`# 4. Clustering

*This notebook is part of a [collection](https://observablehq.com/collection/@essi/data-science-with-tangent) showcasing [\`tangent/ds\`](https://tangent-to.github.io/ds/)*.

When you don't know the groups beforehand, clustering gathers similar observations into groups according to the geometry of data scatters, like penguins shuffle themselves into clusters according to how they look. This notebook covers three main clustering approaches.

| Method | Type | How it works | Best for |
|--------|------|--------------|----------|
| **Hierarchical Clustering (HCA)** | Bottom-up | Builds a tree of nested clusters | Exploring relationships, small-medium datasets |
| **K-Means** | Partition-based | Assigns points to K cluster centers | Large datasets, spherical clusters, when K is known |
| **DBSCAN** | Density-based | Finds dense regions separated by low-density areas | Arbitrary shapes, automatic cluster count, outlier detection |

Let's explore all three methods using the penguins dataset.`
)
};

const _316 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _328 = () => {

};

const _43 = function numeric_fields(){return(
[
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
]
)};

const _122 = (md) => {
return (
md`## Hierarchical clustering

Start with every penguin alone. Then, step by step, the most resembling individuals regroup, then the closest groups regroup and so on until they become a single group. Each merge creates a branch, and together they form a hierarchical dendrogram, a family tree of similarity. There is no unique way to group individuals. Different linkage functions exist for different purposes.

| Linkage      | What it means                                              | Typical use case                                                                                                                           |
| ------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Single   | distance between nearest neighbors                     | To find elongated or chain-like clusters (e.g. rivers, coastlines). Sensitive to noise and chaining effects.                  |
| Complete | distance between farthest points                       | Produces compact, evenly sized clusters; robust to outliers. Useful when you want tight, clearly separated groups.                 |
| Average  | mean distance between all pairs of points              | A balanced compromise between Single and Complete; works well for moderate noise or when cluster shapes are mixed.                 |
| Ward     | merges clusters that increase total variance the least | Favors spherical, equally sized clusters; ideal for quantitative variables and often used in ecological or morphological data. |
`
)
};

const _223 = (md) => {
return (
md`Let's take a sample to avoid cluttering the plots.`
)
};

const _213 = (d3,penguinsData) => {
const penguinsSample = d3.shuffle(penguinsData.slice()).slice(0, 80)
return {penguinsSample};
};

const _18 = (ds,penguinsSample,numeric_fields) => {
const hca = new ds.ml.HCA({
  linkage: "ward" // Options: 'single', 'complete', 'average', 'ward'
});
hca.fit({
  data: penguinsSample,
  X: numeric_fields
});
return {hca};
};

const _34 = (ds,hca,dendrogramRenderer) => {
return (
ds.plot.plotHCA(hca.model).show(dendrogramRenderer, {
  config: { orientation: "horizontal", height: 800 }
})
)
};

const _230 = (md) => {
return (
md`To obtain the grouping, you either cut at a chosen height of the dendrogram, or selecting the number of group you want.`
)
};

const _26 = (hca) => {
const hcaLabels = hca.cut(3) // Cut into N clusters, cutHeight(N) can also be used
return {hcaLabels};
};

const _241 = (md,tex) => {
return (
md`### Silhouette

To check how well each penguin fits its assigned group, we can compute a silhouette score with

${tex.block`
s_i = \frac{b_i - a_i}{\max(a_i, b_i)},
`}

where ${tex `a_i`} is the average distance to its own cluster and ${tex `b_i`} is the average distance to the nearest other cluster.

Values close to 1 mean the penguin is comfortably inside its group. Values near 0 mean it stands on the border. Negative values mean it might prefer another flock.`
)
};

const _185 = (ds,penguinsSample,numeric_fields,hcaLabels) => {
const penguinsSilhouette = ds.ml.silhouette.silhouetteSamples(
  {
    data: penguinsSample,
    columns: numeric_fields // the numeric columns you clustered on
  },
  hcaLabels
)
return {penguinsSilhouette};
};

const _190 = (ds,penguinsSilhouette,Plot) => {
return (
ds.plot
  .plotSilhouette({ samples: penguinsSilhouette }, { height: 800 })
  .show(Plot)
)
};

const _264 = (md) => {
return (
md`We can visualize our clusters in 2D.`
)
};

const _85 = (penguinsSample,hcaLabels) => {
const penguinsWithClusters = penguinsSample.map((d, i) => ({
  ...d,
  cluster3: String("Cluster " + hcaLabels[i])
}))
return {penguinsWithClusters};
};

const _94 = function viewof$penguins_xvar_hclust(Inputs,numeric_fields){return(
Inputs.select(numeric_fields, {
  label: "x-axis",
  value: "Beak Length (mm)"
})
)};

const _96 = function viewof$penguins_yvar_hclust(Inputs,numeric_fields){return(
Inputs.select(numeric_fields, {
  label: "y-axis",
  value: "Beak Depth (mm)"
})
)};

const _92 = (Plot,penguinsWithClusters,penguins_xvar_hclust,penguins_yvar_hclust) => {
return (
Plot.plot({
  height: 500,
  grid: true,
  insetRight: 60,
  insetBottom: 70,
  color: { legend: true },
  marks: [
    // scatter
    Plot.dot(penguinsWithClusters, {
      x: penguins_xvar_hclust,
      y: penguins_yvar_hclust,
      fill: "cluster3",
      r: 4,
      opacity: 0.8
    }),

    // marginal "rug" for x
    Plot.dot(
      penguinsWithClusters,
      Plot.dodgeY({
        x: penguins_xvar_hclust,
        anchor: "bottom",
        r: 2,
        fill: "cluster3"
      })
    ),

    // marginal "rug" for y
    Plot.dot(
      penguinsWithClusters,
      Plot.dodgeX({
        y: penguins_yvar_hclust,
        anchor: "right",
        r: 2,
        fill: "cluster3"
      })
    )
  ]
})
)
};

const _130 = (md) => {
return (
md`## *K*-means clustering

You place each penguin in the variable space according to their characteristics. The you scatter *k* pebbles among the penguins. You assign each penguin to the closest pebble, then you measure the distances between the penguins and their closest pebble. You sequentially move the pebbles to minimize the distances.

Here are the steps

1. Randomly place K cluster centers (centroids)
2. Assign each point to the nearest centroid
3. Recalculate centroids as the mean of assigned points
4. Repeat steps 2-3 until convergence (centroids stop moving)

The key parameters are

- \`k\`: Number of clusters (must be specified!)
- \`max_iter\`: Maximum iterations before stopping
- \`tol\`: Convergence tolerance (stop when centroid movement < tol)
- \`random_state\`: Seed for reproducibility (K-means is random!)
- \`standardize\`: Scale features to same range (critical when mixing units like mm and grams!)`
)
};

const _269 = (md) => {
return (
md`![](https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExcXJlaTB2Y3NtMWt2cGEybjdydW8xcWJieXd3eTk2MDk1eDJ3M3E0YyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/12vVAGkaqHUqCQ/giphy.gif)`
)
};

const _276 = (md) => {
return (
md`Just make sure variables are standardized first — otherwise, one large-scale variable (like body mass) will drown the others.`
)
};

const _134 = (ds,penguinsData,numeric_fields) => {
const kmeans = new ds.ml.KMeans({
  k: 3,
  max_iter: 300,
  tol: 1e-4,
  random_state: 42
});
kmeans.fit({
  data: penguinsData,
  columns: numeric_fields,
  standardize: true // to compare different metrics, like mm and grams
});
return {kmeans};
};

const _273 = (md) => {
return (
md`Add the labels to our data set.`
)
};

const _142 = (penguinsData,kmeans) => {
const penguinsWithLabels = penguinsData.map((d, i) => ({
  ...d,
  clusterK: String("Group " + kmeans.labels[i])
}))
return {penguinsWithLabels};
};

const _287 = (md) => {
return (
md`Instead of presenting clusters in a bivariate plot like we did with hierarchical clustering, we could as well present them on a PCA (see the example on ordinations).`
)
};

const _366 = (ds,penguinsData) => {
const pcaEstimator = new ds.mva.PCA({
  nComponents: 2,
  scale: true,
  center: true,
  scaling: 1
}).fit({
  data: penguinsData
})
return {pcaEstimator};
};

const _289 = (ds,pcaEstimator,penguinsWithLabels,Plot) => {
return (
ds.plot
  .ordiplot(pcaEstimator.model, {
    colorBy: penguinsWithLabels.map((d) => d.clusterK)
  })
  .show(Plot)
)
};

const _357 = (md) => {
return (
md`## DBSCAN

Unlike K-Means and HCA, DBSCAN (Density-Based Spatial Clustering of Applications with Noise) doesn't require you to specify the number of clusters beforehand. Instead, it discovers clusters by finding dense regions in the data. Penguins that are closed together (high density) belong to the same cluster, and lone penguins wandering far from any flock are considered outliers (noise).

Here is how DBSCAN works, step by step.

1. For each penguin, count how many other penguins are within \`eps\` distance (the neighborhood radius)
2. If a penguin has at least \`minSamples\` neighbors, it's a **core point** (part of a dense region)
3. Penguins that can reach a core point (within \`eps\`) join that cluster
4. Penguins that can't reach any cluster are labeled as noise (outliers)

DBSCAN are almost always better than k-means. They automatically determines the number of clusters (very sensible to the parameters, though), they find arbitrarily shaped clusters (not just spherical), they identify outliers as noise and they are deterministic (same result every time).`
)
};

const _396 = (ds,penguinsData,numeric_fields) => {
// First, let's standardize the features since eps is distance-based
const scaler = new ds.ml.preprocessing.StandardScaler().fit({
  data: penguinsData,
  columns: numeric_fields
})
return {scaler};
};

const _398 = (scaler,penguinsData,numeric_fields) => {
const penguinsScaled = scaler.transform({
  data: penguinsData,
  columns: numeric_fields
})
return {penguinsScaled};
};

const _359 = (ds,penguinsScaled,numeric_fields) => {
// Fit DBSCAN
const dbscanEstimator = new ds.ml.DBSCAN({
  eps: 0.65, // Experiment with this: smaller = tighter clusters
  minSamples: 10 // Minimum points to form a dense region
});

dbscanEstimator.fit({
  data: penguinsScaled.data,
  columns: numeric_fields
});
return {dbscanEstimator};
};

const _384 = (penguinsData,dbscanEstimator) => {
const penguinsWithDBSCAN = penguinsData.map((d, i) => ({
  ...d,
  clusterDBSCAN:
    dbscanEstimator.labels[i] === -1
      ? "Noise"
      : String("Cluster " + dbscanEstimator.labels[i])
}))
return {penguinsWithDBSCAN};
};

const _364 = (ds,pcaEstimator,penguinsWithDBSCAN,Plot) => {
return (
ds.plot
  .ordiplot(pcaEstimator.model, {
    colorBy: penguinsWithDBSCAN.map((d) => d.clusterDBSCAN)
  })
  .show(Plot)
)
};

const _387 = (md) => {
return (
md`As said, the class attribution highly depends on the two key parameters. When  the neighborhood radius \`eps\` is too high, points merge into few clusters - too small, everything becomes noise or tiny clusters. Penguins is a fictive case, where we have the species information, in theory using DBSCAN on them doesn't make much sense outside understanding the method. In real cases, plotting the distribution of pairwise distances might help to set a reliable \`eps\`. When the minimum points for a dense region \`minSamples\` is too small, noise becomes clusters, ans when it's too large, real clusters become noise. Rule of thumb, use \`minSamples ≥ dimensions + 1\` (for 4 features, try 5-10). More stable clustering can be made with HDBSCAN (hierarchical DBSCAN), but \`tangent/ds\` doesn't have it yet. For more stability, multiple clustering methods can be used with an *ensemble* perspective.`
)
};

const _389 = (md) => {
return (
md`## Ensemble clustering

Different clustering algorithms may find different patterns in the data. Instead of choosing one, we can combine multiple models to get more robust, consensus clusters.`
)
};

const _391 = (ds,penguinsScaled,numeric_fields) => {
const consensus = new ds.ml.ConsensusCluster({
  estimators: [
    new ds.ml.HCA({ linkage: "average", k: 4 }),
    new ds.ml.KMeans({ k: 5, seed: 123 }),
    new ds.ml.DBSCAN({ eps: 0.6, minSamples: 10 })
  ],
  threshold: 0.5
});

// Works directly with table format - no need for prepareX()
consensus.fit({
  data: penguinsScaled.data,
  columns: numeric_fields
});
return {consensus};
};

const _401 = (consensus) => {
return (
consensus.summary()
)
};

const _403 = (md) => {
return (
md`The consensus strength is pretty high at 0.79, with clusters 2, 3 and 4 having unanimity. The overall agreement is pretty low, which is expected since they have a different number of clusters.`
)
};

const _405 = (penguinsData,consensus) => {
const penguinsWithConsensus = penguinsData.map((d, i) => ({
  ...d,
  consensus:
    consensus.labels[i] === -1
      ? "Noise"
      : String("Cluster " + consensus.labels[i])
}))
return {penguinsWithConsensus};
};

const _407 = (ds,pcaEstimator,penguinsWithConsensus,Plot) => {
return (
ds.plot
  .ordiplot(pcaEstimator.model, {
    colorBy: penguinsWithConsensus.map((d) => d.consensus)
  })
  .show(Plot)
)
};

const _304 = (md) => {
return (
md`## Appendix`
)
};

const _50 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

const _8 = (ds,d3) => {
const dendrogramRenderer = ds.plot.createD3DendrogramRenderer(d3, {
  distanceScale: "log10",
  labelOrientation: "horizontal"
})
return {dendrogramRenderer};
};

export default function define(runtime) {
  const main = runtime.module();
  main.define("cell 313", ["md"], _313);
  main.define("cell 316", [], _316);
  main.define("penguinsResponse", ["cell 316"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 316"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 316"], (_) => _.penguinsData);
  main.define("cell 328", [], _328);
  main.define("numeric_fields", [], _43);
  main.define("cell 122", ["md"], _122);
  main.define("cell 223", ["md"], _223);
  main.define("cell 213", ["d3","penguinsData"], _213);
  main.define("penguinsSample", ["cell 213"], (_) => _.penguinsSample);
  main.define("cell 18", ["ds","penguinsSample","numeric_fields"], _18);
  main.define("hca", ["cell 18"], (_) => _.hca);
  main.define("cell 34", ["ds","hca","dendrogramRenderer"], _34);
  main.define("cell 230", ["md"], _230);
  main.define("cell 26", ["hca"], _26);
  main.define("hcaLabels", ["cell 26"], (_) => _.hcaLabels);
  main.define("cell 241", ["md","tex"], _241);
  main.define("cell 185", ["ds","penguinsSample","numeric_fields","hcaLabels"], _185);
  main.define("penguinsSilhouette", ["cell 185"], (_) => _.penguinsSilhouette);
  main.define("cell 190", ["ds","penguinsSilhouette","Plot"], _190);
  main.define("cell 264", ["md"], _264);
  main.define("cell 85", ["penguinsSample","hcaLabels"], _85);
  main.define("penguinsWithClusters", ["cell 85"], (_) => _.penguinsWithClusters);
  main.define("viewof$penguins_xvar_hclust", ["Inputs","numeric_fields"], _94);
  main.define("penguins_xvar_hclust", ["Generators", "viewof$penguins_xvar_hclust"], (G, _) => G.input(_));
  main.define("viewof$penguins_yvar_hclust", ["Inputs","numeric_fields"], _96);
  main.define("penguins_yvar_hclust", ["Generators", "viewof$penguins_yvar_hclust"], (G, _) => G.input(_));
  main.define("cell 92", ["Plot","penguinsWithClusters","penguins_xvar_hclust","penguins_yvar_hclust"], _92);
  main.define("cell 130", ["md"], _130);
  main.define("cell 269", ["md"], _269);
  main.define("cell 276", ["md"], _276);
  main.define("cell 134", ["ds","penguinsData","numeric_fields"], _134);
  main.define("kmeans", ["cell 134"], (_) => _.kmeans);
  main.define("cell 273", ["md"], _273);
  main.define("cell 142", ["penguinsData","kmeans"], _142);
  main.define("penguinsWithLabels", ["cell 142"], (_) => _.penguinsWithLabels);
  main.define("cell 287", ["md"], _287);
  main.define("cell 366", ["ds","penguinsData"], _366);
  main.define("pcaEstimator", ["cell 366"], (_) => _.pcaEstimator);
  main.define("cell 289", ["ds","pcaEstimator","penguinsWithLabels","Plot"], _289);
  main.define("cell 357", ["md"], _357);
  main.define("cell 396", ["ds","penguinsData","numeric_fields"], _396);
  main.define("scaler", ["cell 396"], (_) => _.scaler);
  main.define("cell 398", ["scaler","penguinsData","numeric_fields"], _398);
  main.define("penguinsScaled", ["cell 398"], (_) => _.penguinsScaled);
  main.define("cell 359", ["ds","penguinsScaled","numeric_fields"], _359);
  main.define("dbscanEstimator", ["cell 359"], (_) => _.dbscanEstimator);
  main.define("cell 384", ["penguinsData","dbscanEstimator"], _384);
  main.define("penguinsWithDBSCAN", ["cell 384"], (_) => _.penguinsWithDBSCAN);
  main.define("cell 364", ["ds","pcaEstimator","penguinsWithDBSCAN","Plot"], _364);
  main.define("cell 387", ["md"], _387);
  main.define("cell 389", ["md"], _389);
  main.define("cell 391", ["ds","penguinsScaled","numeric_fields"], _391);
  main.define("consensus", ["cell 391"], (_) => _.consensus);
  main.define("cell 401", ["consensus"], _401);
  main.define("cell 403", ["md"], _403);
  main.define("cell 405", ["penguinsData","consensus"], _405);
  main.define("penguinsWithConsensus", ["cell 405"], (_) => _.penguinsWithConsensus);
  main.define("cell 407", ["ds","pcaEstimator","penguinsWithConsensus","Plot"], _407);
  main.define("cell 304", ["md"], _304);
  main.define("cell 50", [], _50);
  main.define("ds", ["cell 50"], (_) => _.ds);
  main.define("cell 8", ["ds","d3"], _8);
  main.define("dendrogramRenderer", ["cell 8"], (_) => _.dendrogramRenderer);
  return main;
}
