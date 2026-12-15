const _0 = (md,tex) => {
return (
md`# 6. Generalized additive models

Linear regression assumes relationships are straight lines. Real data rarely cooperates. At the edge between statistics and machine learning, a generalized additive model (GAM) can tackle this with its flexibiiy, its interpretability and its statistical rigor. GAMs add up smooth functions f_j on individual variables as

${tex.block`
  y = \beta_0 + f_1(x_1) + f_2(x_2) + ... + f_p(x_p) + \epsilon
`}

GAMs are a middle ground between statistics and machine learning. The smooth functions can be tested against a null hypothesis, they are more transparent and explainable then most ML algorithms, and they are flexible enough to predict complex patterns.

The \`tangent/ds\` GAM implementation was inspired by the \`mgcv\` R package and by Noam Ross's course [GAMs in R](https://noamross.github.io/gams-in-r-course/). Although not as featured as \`mgcv\`, \`tangent/ds\` GAMs can model with multiple basis types (B-splines, cubic regression splines, truncated power), automatic smoothness selection (GCV, REML) and statistical inference (EDF, p-values, confidence intervals).

## Non-linear regression

Let's fit a made-up sine wave. It's a classic non-linear pattern that linear regression fails on.`
)
};

const _13 = () => {
// sine wave data with noise
const x_sine = [];
const y_sine = [];
const n_data = 100;
for (let i = 0; i < n_data; i++) {
  const x = (i / (n_data - 1)) * 2 * Math.PI;
  x_sine.push([x]);
  y_sine.push(Math.sin(x) + Math.random() * 0.5);
}
const xy_sine = x_sine.map((row, i) => ({ x: row[0], y: y_sine[i] }));
return {x_sine,y_sine,n_data,xy_sine};
};

const _21 = (Plot,xy_sine) => {
return (
Plot.plot({ marks: [Plot.dot(xy_sine, { x: "x", y: "y" })] })
)
};

const _16 = (md) => {
return (
md`By default, \`ds.ml.GAMRegressor\` uses a truncated power basis (\`tp\`), no smoothness penalty and 4 spline knots. We can of course modify them (4 is quite low for a 1-cycle sine).`
)
};

const _23 = (ds,xy_sine) => {
const gam_basic = new ds.ml.GAMRegressor({ nSplines: 4 })
gam_basic.fit(
  xy_sine.map((d) => d.x),
  xy_sine.map((d) => d.y)
)
return {gam_basic};
};

const _101 = () => {
const n_pred = 100;
const x_pred = [];
for (let i = 0; i < n_pred; i++) {
  x_pred.push([(i / (n_pred - 1)) * 2 * Math.PI]);
}
return {n_pred,x_pred};
};

const _27 = (gam_basic,x_pred) => {
const y_pred_basic = gam_basic.predict(x_pred);
const xy_pred_basic = x_pred.map((row, i) => ({
  x: row[0],
  y: y_pred_basic[i]
}));
return {y_pred_basic,xy_pred_basic};
};

const _45 = (Plot,xy_pred_basic,xy_sine,gam_basic) => {
return (
Plot.plot({
  marks: [
    Plot.line(xy_pred_basic, { x: "x", y: "y" }),
    Plot.dot(xy_sine, { x: "x", y: "y" })
  ],
  title: `Basic GAM, R²=${gam_basic.gam.r2.toFixed(3)}`
})
)
};

const _51 = (md) => {
return (
md`We might want to fit with automatic smoothness (GCV) to find the right amount of smoothing: too little smoothing misses real patterns, too much smoothing fits noise, and GCV balances the trade-off.`
)
};

const _67 = function viewof$n_splines(Inputs){return(
Inputs.range([0, 99], {
  value: 15,
  step: 1,
  label: "number of splines"
})
)};

const _63 = (ds,n_splines,xy_sine) => {
const gam_gcv = new ds.ml.GAMRegressor({
  nSplines: n_splines,
  basis: "tp",
  smoothMethod: "GCV",
  lambda: 1
});
gam_gcv.fit(
  xy_sine.map((d) => d.x),
  xy_sine.map((d) => d.y)
);
return {gam_gcv};
};

const _53 = function xy_pred_gcv(gam_gcv,n_splines)
{
  const n_pred = 100;
  const x_pred = [];
  for (let i = 0; i < n_pred; i++) {
    x_pred.push([(i / (n_pred - 1)) * 2 * Math.PI]);
  }

  const y_pred_gcv = gam_gcv.predict(x_pred);
  console.log("R2:", gam_gcv.gam.r2.toFixed(3));
  console.log("Effective degrees of freedom:", gam_gcv.gam.edf.toFixed(2));
  console.log(
    "Proportion of flexibility used:",
    (gam_gcv.gam.edf / n_splines).toFixed(2)
  );

  return x_pred.map((row, i) => ({ x: row[0], y: y_pred_gcv[i] }));
}
;

const _57 = (Plot,xy_pred_gcv,xy_sine,gam_gcv) => {
return (
Plot.plot({
  marks: [
    Plot.line(xy_pred_gcv, { x: "x", y: "y" }),
    Plot.dot(xy_sine, { x: "x", y: "y" })
  ],
  title: `GCV GAM, R²=${gam_gcv.gam.r2.toFixed(3)}`
})
)
};

const _71 = (md) => {
return (
md`GAMs provide rich information for statiscical inference.`
)
};

const _73 = (gam_gcv) => {
return (
gam_gcv.summary()
)
};

const _93 = (md) => {
return (
md`
The edf is the effective degrees of freedom. It tells how "wiggly" the smooth is, EDF ≈ 1 being almost linear, EDF ≈ 2-3 meaning modest curvature and EDF > 5 meaning complex non-linearity. The pValue test the signifiance of smooth terms. While there is variability in interpreting p-values, it's crucial to emphasize that p-values are not definitive indicators of "real" effects. A p-value less than 0.05 (or another threshold) does not guarantee that a real effect exists; it merely suggests that the observed data is unlikely under the null hypothesis, which is the baseline no effect status quo under the tested model. The rSquared is the proportion of variance explained, just like a linear regression.

We can quantify uncertainty in predictions using confidence intervals.
`
)
};

const _95 = (gam_gcv,x_pred) => {
const y_pred_gcv_ci = gam_gcv.predictWithInterval(x_pred, 0.95);
y_pred_gcv_ci.forEach((d, i) => {
  d.x = x_pred[i][0];
});
return {y_pred_gcv_ci};
};

const _97 = (display,Plot,y_pred_gcv_ci,xy_sine) => {
display(Plot.plot({
  marks: [
    Plot.areaY(y_pred_gcv_ci, { x: "x", y1: "lower", y2: "upper", opacity: 0.2}),
    Plot.line(y_pred_gcv_ci, { x: "x", y: "fitted" }),
    Plot.dot(xy_sine, { x: "x", y: "y" })
  ]
}));
};

const _104 = (md) => {
return (
md`## Multiple predictors

GAMs naturally handle multiple features with additive smooths.`
)
};

const _106 = () => {
const n_multi_data = 100;
const X_multi = [];
const y_multi = [];

// fill made up data
for (let i = 0; i < n_multi_data; i++) {
  const x1 = (i / (n_multi_data - 1)) * 2 * Math.PI;
  const x2 = ((i % 20) / 19) * Math.PI;
  X_multi.push([x1, x2]);
  y_multi.push(
    Math.sin(x1) + 0.5 * Math.cos(2 * x2) + (Math.random() - 0.5) * 0.15
  );
}
const xy_multi = X_multi.map((row, i) => ({ x1: row[0], x2: row[1], y: y_multi[i] }));
return {n_multi_data,X_multi,y_multi,xy_multi};
};

const _112 = (ds,xy_multi) => {
const gam_multi = new ds.ml.GAMRegressor({ basis: "cr", nSplines: 8 })
gam_multi.fit({ data: xy_multi, X: ["x1", "x2"], y: "y" })
return {gam_multi};
};

const _122 = (gam_multi) => {
gam_multi.summary();
};

const _135 = (md,tex) => {
return (
md`The summary shows that each feature gets its own smooth function: ${tex.block`y = f_1(x_1) + f_2(x_2)`}, non-linear each effect in the EDF, and p-values test if each smooth is significant.

`
)
};

const _141 = (md) => {
return (
md`## Classification

GAMs work for classification too. Let's recover the penguins data set and preprocess it.`
)
};

const _143 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _145 = (ds,penguinsData) => {
const prenguinsRecipe = ds.ml.recipe({
    data: penguinsData,
    X: ["Beak Length (mm)", "Beak Depth (mm)", "Flipper Length (mm)", "Body Mass (g)", "Sex"],
    y: "Species",
  })
  .oneHot(['Sex'])
  .split({ ratio: 0.7, shuffle: true, seed: 42 });
return {prenguinsRecipe};
};

const _147 = (prenguinsRecipe) => {
const penguinsPrepped = prenguinsRecipe.prep();
return {penguinsPrepped};
};

const _151 = (md) => {
return (
md`Just like in the [ml notebook](https://observablehq.com/@essi/machine-learning), we must use another class of model, \`ds.ml.GAMClassifier\`, then use a similar approch afterwards.`
)
};

const _171 = (ds,penguinsPrepped) => {
const gamClassifier = new ds.ml.GAMClassifier({
  nSplines: 8,
  basis: 'cr',
  smoothMethod: 'GCV'
});

gamClassifier.fit({
  data: penguinsPrepped.train.data,
  X: penguinsPrepped.train.X,
  y: penguinsPrepped.train.y,
  encoders: penguinsPrepped.train.metadata.encoders  // Now finds encoders.y!
});
return {gamClassifier};
};

const _174 = (gamClassifier,penguinsPrepped) => {
const penguinsPredSpecies = gamClassifier.predict({
  data: penguinsPrepped.test.data,
  X: penguinsPrepped.test.X
});
return {penguinsPredSpecies};
};

const _176 = (penguinsPrepped) => {
const penguinsTrueSpecies = penguinsPrepped.test.data.map(row => row.Species);
return {penguinsTrueSpecies};
};

const _178 = (ds,penguinsTrueSpecies,penguinsPredSpecies) => {
return (
ds.ml.metrics.confusionMatrixText(penguinsTrueSpecies, penguinsPredSpecies)
)
};

const _180 = (md) => {
return (
md`## Practical Tips

GAMs are good at finding relationships are clearly non-linear. They are interpretable, they are amenable to statistical testing, and they are good with small sample sizes. However, there are better options when there are interactions between features (they have one function per variable, so the response to a feature is independant of the whole feature state), the number of feature grows (> 20), and when brute predictive power is all we need.

As for parameters,

### \`nSplines\`

Start with 4-8, increase if residuals show patterns, and since too many leads to overfitting, use smoothness penalty as safeguard.

### \`smoothMethod\`

Use no penalty (null) only if you are confident \`nSplines\` is right, use 'GCV' for fast computation and general purpose, and use 'REML'when inference is critical.

### \`basis\`

- \`tp\`: Simple, stable for gentle curves
- \`cr\`: Good default for most problems, but behaves badly on domain boundaries
- \`bs\`: Numerically stable for complex shapes, numerical stability, also behaves badly on domain boundaries

### \`lambda\`

Smoothing can be light (0.001-0.01), medium (0.1-1) or large (more than 1). Heavy smoothing tends towards linear.`
)
};

const _183 = (md) => {
return (
md`## Appendix`
)
};

const _25 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.define("cell 0", ["md","tex"], _0);
  main.define("cell 13", [], _13);
  main.define("x_sine", ["cell 13"], (_) => _.x_sine);
  main.define("y_sine", ["cell 13"], (_) => _.y_sine);
  main.define("n_data", ["cell 13"], (_) => _.n_data);
  main.define("xy_sine", ["cell 13"], (_) => _.xy_sine);
  main.define("cell 21", ["Plot","xy_sine"], _21);
  main.define("cell 16", ["md"], _16);
  main.define("cell 23", ["ds","xy_sine"], _23);
  main.define("gam_basic", ["cell 23"], (_) => _.gam_basic);
  main.define("cell 101", [], _101);
  main.define("n_pred", ["cell 101"], (_) => _.n_pred);
  main.define("x_pred", ["cell 101"], (_) => _.x_pred);
  main.define("cell 27", ["gam_basic","x_pred"], _27);
  main.define("y_pred_basic", ["cell 27"], (_) => _.y_pred_basic);
  main.define("xy_pred_basic", ["cell 27"], (_) => _.xy_pred_basic);
  main.define("cell 45", ["Plot","xy_pred_basic","xy_sine","gam_basic"], _45);
  main.define("cell 51", ["md"], _51);
  main.define("viewof$n_splines", ["Inputs"], _67);
  main.define("n_splines", ["Generators", "viewof$n_splines"], (G, _) => G.input(_));
  main.define("cell 63", ["ds","n_splines","xy_sine"], _63);
  main.define("gam_gcv", ["cell 63"], (_) => _.gam_gcv);
  main.define("xy_pred_gcv", ["gam_gcv","n_splines"], _53);
  main.define("cell 57", ["Plot","xy_pred_gcv","xy_sine","gam_gcv"], _57);
  main.define("cell 71", ["md"], _71);
  main.define("cell 73", ["gam_gcv"], _73);
  main.define("cell 93", ["md"], _93);
  main.define("cell 95", ["gam_gcv","x_pred"], _95);
  main.define("y_pred_gcv_ci", ["cell 95"], (_) => _.y_pred_gcv_ci);
  main.define("cell 97", ["display","Plot","y_pred_gcv_ci","xy_sine"], _97);
  main.define("cell 104", ["md"], _104);
  main.define("cell 106", [], _106);
  main.define("n_multi_data", ["cell 106"], (_) => _.n_multi_data);
  main.define("X_multi", ["cell 106"], (_) => _.X_multi);
  main.define("y_multi", ["cell 106"], (_) => _.y_multi);
  main.define("xy_multi", ["cell 106"], (_) => _.xy_multi);
  main.define("cell 112", ["ds","xy_multi"], _112);
  main.define("gam_multi", ["cell 112"], (_) => _.gam_multi);
  main.define("cell 122", ["gam_multi"], _122);
  main.define("cell 135", ["md","tex"], _135);
  main.define("cell 141", ["md"], _141);
  main.define("cell 143", [], _143);
  main.define("penguinsResponse", ["cell 143"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 143"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 143"], (_) => _.penguinsData);
  main.define("cell 145", ["ds","penguinsData"], _145);
  main.define("prenguinsRecipe", ["cell 145"], (_) => _.prenguinsRecipe);
  main.define("cell 147", ["prenguinsRecipe"], _147);
  main.define("penguinsPrepped", ["cell 147"], (_) => _.penguinsPrepped);
  main.define("cell 151", ["md"], _151);
  main.define("cell 171", ["ds","penguinsPrepped"], _171);
  main.define("gamClassifier", ["cell 171"], (_) => _.gamClassifier);
  main.define("cell 174", ["gamClassifier","penguinsPrepped"], _174);
  main.define("penguinsPredSpecies", ["cell 174"], (_) => _.penguinsPredSpecies);
  main.define("cell 176", ["penguinsPrepped"], _176);
  main.define("penguinsTrueSpecies", ["cell 176"], (_) => _.penguinsTrueSpecies);
  main.define("cell 178", ["ds","penguinsTrueSpecies","penguinsPredSpecies"], _178);
  main.define("cell 180", ["md"], _180);
  main.define("cell 183", ["md"], _183);
  main.define("cell 25", [], _25);
  main.define("ds", ["cell 25"], (_) => _.ds);
  return main;
}
