const _0 = (md) => {
return (
md`# 3. Data quality assessment and remediation

Real-world data is messy. Before analysis, we must handle outliers, extreme values that don't fit the pattern (measurement errors, rare events, or data entry mistakes), and missing values creating gaps in the data (sensor failures, survey non-response, or data collection issues). Ignoring these issues can lead to coding errors, biased statistical estimates, poor model performance, misleading conclusions and, to the extreme, paper retraction. tangent/ds provides multiple algorithms for both univariate and multivariate outlier detection, as well as simple and advanced imputation methods.`
)
};

const _5 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row));
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _66 = (Inputs,penguinsData) => {
return (
Inputs.table(penguinsData)
)
};

const _12 = (md) => {
return (
md`## Outlier detection

The section on outliers comes before the section on imputation, since usually remove outliers before imputing, since outliers could draw the imputation to unexpected paths. The outlier detector will filter out missing values, detect numerical fields, apply an optional group by operation, and finally add an field to the table, where -1 values are detected outliers.

We'll explore three methods.

1. isolation Forest, a tree-based anomaly detection (good for high-dimensional data),
2. local uutlier factor, density-based detection (finds local anomalies), and
3. Mahalanobis distance, a statistical distance accounting for correlations.

The penguins dataset is pretty clean, so outliers are
`
)
};

const _15 = (md) => {
return (
md`### Isolation Forest

Isolation Forest (1) builds random trees by randomly selecting features and split points, (2) measures path lengths from root to leaf, and (3) sets shorter paths are anomalies. Isolation Forests are great when you have many features, when outliers are far and when you want a fast, scalable detection.`
)
};

const _17 = (ds) => {
const isoForest = new ds.ml.IsolationForest({
  contamination: 0.05, // expect 5% outliers
  nEstimators: 100,
  maxSamples: 256
})
return {isoForest};
};

const _19 = (isoForest,penguinsData) => {
const isofOutliers = isoForest.fit_transform({
  data: penguinsData,
  group: "Species"
})
return {isofOutliers};
};

const _55 = (md) => {
return (
md`The new outlier column labels the points. In most messy datasets, outliers are obvious, like decimal typo or mixing units. In the penguins data set, observations detected as outliers are located in the tails of clean distributions. `
)
};

const _27 = (Inputs,isofOutliers) => {
return (
Inputs.table(isofOutliers)
)
};

const _166 = (isofOutliers) => {
return (
isofOutliers
)
};

const _164 = (isofOutliers) => {
return (
isofOutliers.filter((d) => Object.values(d).every((v) => v != null))
)
};

const _109 = (md) => {
return (
md`Multidimensional data can be shrink to 2D with a principal component analysis, and outliers can often be confirmed being on the fringe of the distribution. `
)
};

const _32 = (ds,isofOutliers) => {
const pca = new ds.mva.PCA({
  nComponents: 2,
  scale: true,
  center: true,
  scaling: 1
}).fit({
  data: isofOutliers,
  columns: [
    "Beak Length (mm)",
    "Beak Depth (mm)",
    "Flipper Length (mm)",
    "Body Mass (g)"
  ]
});
return {pca};
};

const _269 = (display,ds,pca,Plot) => {
display(ds.plot.ordiplot(pca.model, { colorBy: "outlier" }).show(Plot));
};

const _49 = (md) => {
return (
md`We can filter out outliers, then remove the outlier column with \`_.omit()\`, a method from the [lodash](https://lodash.com/) API.`
)
};

const _45 = (isofOutliers,_) => {
const penguinsInliers = isofOutliers
  .filter((d) => d.outlier !== -1)
  .map((d) => _.omit(d, "outlier"))
return {penguinsInliers};
};

const _117 = (md) => {
return (
md`### Local outlier factor

Local outlier factor uses k-nearest neighbors. It compares local density of a point to its neighbors, and if a point is in a low-density region compared to neighbors, it's labelled as outlier. It's good when data has clusters of varying density, when you want to find local anomalies (points unusual relative to their neighborhood) and you have moderate-dimensional data.`
)
};

const _119 = (ds,penguinsData) => {
const lof = new ds.ml.LocalOutlierFactor({
  contamination: 0.05,
  n_neighbors: 20
});
lof.fit_transform({ data: penguinsData });
return {lof};
};

const _126 = (md) => {
return (
md`### Mahalanobis distance

The Mahalanobis distance is a Euclidean distance computed on decorrelated data. It takes into account the elliptical shape of data affected by covariance, normally distributed data and provides useful distances from the center of the distributiuon. You will see the Mahalanobis distance everywhere in statistics, and it's useful to detect outliers. In this case, we use pseudoinverse of the covariance for robustness to near-singular covariance matrices, than use chi-squared distribution to set a distance threshold. This method is good for features that are correlated, when you want statistically-principled outlier detection and when data is approximately multivariate normal.
`
)
};

const _128 = (ds,penguinsData,display) => {
const mahal = new ds.ml.MahalanobisDistance({
  contamination: 0.05,
  use_chi2: true
});
mahal.fit_transform({ data: penguinsData });
display(mahal);
return {mahal};
};

const _131 = (md) => {
return (
md`## Missing value imputation

Once outliers are handled, we tackle missing values. Again, many imputers exist.

- The simple imputer fills voids with mean/median/mode: it's fast, but ignores the patterns.
- The iterative imputer (MICE) is a sophisticated multivariate imputation that uses chained equations.
- The KNN imputer uses k-nearest neighbors to captures local patterns (other ml models could be used, but KNN have shown their reliability).

I present the three of them, although, in most cases, the KNN imputer will return better results.

The penguins data set has some missing data in the Sex field, but the other fields are mostly covered. Let's replace random data with null values with a helper function.`
)
};

const _181 = function addRandomNulls(structuredClone){return(
(data, missingRate = 0.05) => {
  const corruptedData = structuredClone(data);
  corruptedData.forEach((row) => {
    Object.keys(row).forEach((key) => {
      if (Math.random() < missingRate) {
        row[key] = null;
      }
    });
  });
  return corruptedData;
}
)};

const _183 = (addRandomNulls,penguins) => {
const penguinsMissing = addRandomNulls(penguins, 0.05)
return {penguinsMissing};
};

const _188 = (Inputs,penguinsMissing) => {
return (
Inputs.table(penguinsMissing)
)
};

const _194 = (md) => {
return (
md`### 6.2.1 Filter Missings

There are different type of missing data. Some are real zeros, other are undetected values, other have not been measured for some reason (which is important to contextualize the data) and other were just not taken. Moreover, JavaScript doesn't have a standard way of noting that a data is missing. Some use "null", "nan", ".", etc., so there is no easy "dropna" utility. In standard JavaScript, filtering nulls with the object value extractor can be useful.`
)
};

const _197 = (penguinsMissing) => {
return (
penguinsMissing.filter((d) => Object.values(d).every((v) => v != null)) // get the values of the object, return true is all of them are not null
)
};

const _204 = (md) => {
return (
md`In Arquero, it's better to extract column names, then use them in an escape method.`
)
};

const _199 = (aq,penguinsMissing) => {
const aqPenguinsMissing = aq.from(penguinsMissing);
const cols = aqPenguinsMissing.columnNames();
aqPenguinsMissing.filter(
  aq.escape((d) => cols.every((col) => d[col] != null))
);
return {aqPenguinsMissing,cols};
};

const _133 = (md) => {
return (
md`### Simple Imputation

We can replace missing values with the mean, the median, the most frequent for categorical data or simply a constant. As we detected in the statistics section, adelie and chinstrap species are much lighter than gentoo. Imputing missing adelie body mass with the whole mean will return unlikely values.
`
)
};

const _145 = (ds) => {
const simpleImputer = new ds.ml.SimpleImputer({ strategy: "mean" })
return {simpleImputer};
};

const _210 = (simpleImputer,penguinsMissing) => {
const penguinsSInum = simpleImputer.fit_transform({ data: penguinsMissing })
return {penguinsSInum};
};

const _215 = (Inputs,penguinsSInum) => {
return (
Inputs.table(penguinsSInum)
)
};

const _242 = (md) => {
return (
md`Imputing by mean leaves categorical untouched. We might chain it with a "more_frequent" strategy.`
)
};

const _244 = (ds,penguinsSInum) => {
const imputer = new ds.ml.SimpleImputer({ strategy: "most_frequent" });
const penguinsSIcat = imputer.fit_transform({ data: penguinsSInum });
return {imputer,penguinsSIcat};
};

const _252 = (Inputs,penguinsSIcat) => {
return (
Inputs.table(penguinsSIcat)
)
};

const _229 = (md) => {
return (
md`### Iterative Imputation (MICE)

MICE (Multivariate Imputation by Chained Equations) initializes the imputation with mean, then for each numerical feature with missing values, it uses other numerical features to predict it via a regression, then updates imputed values, and repeats until convergence or max iterations. MICE uses only numerical fields.`
)
};

const _231 = (ds) => {
const miceImputer = new ds.ml.IterativeImputer({
  initial_strategy: 'mean',
  max_iter: 10,
  tol: 1e-3,
  verbose: true
});
return {miceImputer};
};

const _235 = (miceImputer,penguinsMissing) => {
const penguinsMICE = miceImputer.fit_transform({
  data: penguinsMissing,
  group: "Species"
})
return {penguinsMICE};
};

const _239 = (Inputs,penguinsMICE) => {
return (
Inputs.table(penguinsMICE)
)
};

const _225 = (md) => {
return (
md`### KNN Imputation

KNNImputer will almost always provide more accurate, and more complete values then SimpleImputer and IterativeImputer. So... use KNN, really. For each missing value, find k nearest neighbors using the complete features set. It impute iteratively as weighted average of neighbor values using the Gower distances on the whole feature-set. A Gower distance allows imputing categorical data.`
)
};

const _218 = (ds) => {
const knnImputer = new ds.ml.KNNImputer({ n_neighbors: 5, weights: "distance" })
return {knnImputer};
};

const _220 = (knnImputer,penguinsMissing) => {
const penguinsKNNI = knnImputer.fit_transform({ data: penguinsMissing })
return {penguinsKNNI};
};

const _222 = (Inputs,penguinsKNNI) => {
return (
Inputs.table(penguinsKNNI)
)
};

const _268 = (md) => {
return (
md`## Appendix`
)
};

const _7 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

const _59 = async (require) => {
const aq = await require(`arquero`)
return {aq};
};

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.define("cell 0", ["md"], _0);
  main.define("cell 5", [], _5);
  main.define("penguinsResponse", ["cell 5"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 5"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 5"], (_) => _.penguinsData);
  main.define("cell 66", ["Inputs","penguinsData"], _66);
  main.define("cell 12", ["md"], _12);
  main.define("cell 15", ["md"], _15);
  main.define("cell 17", ["ds"], _17);
  main.define("isoForest", ["cell 17"], (_) => _.isoForest);
  main.define("cell 19", ["isoForest","penguinsData"], _19);
  main.define("isofOutliers", ["cell 19"], (_) => _.isofOutliers);
  main.define("cell 55", ["md"], _55);
  main.define("cell 27", ["Inputs","isofOutliers"], _27);
  main.define("cell 166", ["isofOutliers"], _166);
  main.define("cell 164", ["isofOutliers"], _164);
  main.define("cell 109", ["md"], _109);
  main.define("cell 32", ["ds","isofOutliers"], _32);
  main.define("pca", ["cell 32"], (_) => _.pca);
  main.define("cell 269", ["display","ds","pca","Plot"], _269);
  main.define("cell 49", ["md"], _49);
  main.define("cell 45", ["isofOutliers","_"], _45);
  main.define("penguinsInliers", ["cell 45"], (_) => _.penguinsInliers);
  main.define("cell 117", ["md"], _117);
  main.define("cell 119", ["ds","penguinsData"], _119);
  main.define("lof", ["cell 119"], (_) => _.lof);
  main.define("cell 126", ["md"], _126);
  main.define("cell 128", ["ds","penguinsData","display"], _128);
  main.define("mahal", ["cell 128"], (_) => _.mahal);
  main.define("cell 131", ["md"], _131);
  main.define("addRandomNulls", ["structuredClone"], _181);
  main.define("cell 183", ["addRandomNulls","penguins"], _183);
  main.define("penguinsMissing", ["cell 183"], (_) => _.penguinsMissing);
  main.define("cell 188", ["Inputs","penguinsMissing"], _188);
  main.define("cell 194", ["md"], _194);
  main.define("cell 197", ["penguinsMissing"], _197);
  main.define("cell 204", ["md"], _204);
  main.define("cell 199", ["aq","penguinsMissing"], _199);
  main.define("aqPenguinsMissing", ["cell 199"], (_) => _.aqPenguinsMissing);
  main.define("cols", ["cell 199"], (_) => _.cols);
  main.define("cell 133", ["md"], _133);
  main.define("cell 145", ["ds"], _145);
  main.define("simpleImputer", ["cell 145"], (_) => _.simpleImputer);
  main.define("cell 210", ["simpleImputer","penguinsMissing"], _210);
  main.define("penguinsSInum", ["cell 210"], (_) => _.penguinsSInum);
  main.define("cell 215", ["Inputs","penguinsSInum"], _215);
  main.define("cell 242", ["md"], _242);
  main.define("cell 244", ["ds","penguinsSInum"], _244);
  main.define("imputer", ["cell 244"], (_) => _.imputer);
  main.define("penguinsSIcat", ["cell 244"], (_) => _.penguinsSIcat);
  main.define("cell 252", ["Inputs","penguinsSIcat"], _252);
  main.define("cell 229", ["md"], _229);
  main.define("cell 231", ["ds"], _231);
  main.define("miceImputer", ["cell 231"], (_) => _.miceImputer);
  main.define("cell 235", ["miceImputer","penguinsMissing"], _235);
  main.define("penguinsMICE", ["cell 235"], (_) => _.penguinsMICE);
  main.define("cell 239", ["Inputs","penguinsMICE"], _239);
  main.define("cell 225", ["md"], _225);
  main.define("cell 218", ["ds"], _218);
  main.define("knnImputer", ["cell 218"], (_) => _.knnImputer);
  main.define("cell 220", ["knnImputer","penguinsMissing"], _220);
  main.define("penguinsKNNI", ["cell 220"], (_) => _.penguinsKNNI);
  main.define("cell 222", ["Inputs","penguinsKNNI"], _222);
  main.define("cell 268", ["md"], _268);
  main.define("cell 7", [], _7);
  main.define("ds", ["cell 7"], (_) => _.ds);
  main.define("cell 59", ["require"], _59);
  main.define("aq", ["cell 59"], (_) => _.aq);
  return main;
}
