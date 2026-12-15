const _0 = (md) => {
return (
md`# 2. Statistics

*This notebook is part of a [collection](https://observablehq.com/collection/@essi/data-science-with-tangent) showcasing [\`tangent/ds\`](https://tangent-to.github.io/ds/)*.

Statistics helps us make sense of data by summarizing patterns, testing hypotheses, and modeling relationships. They are mostly used to investigate the process that have generated the data, what can be associated with a *detective* mode. This notebook covers three essential statistical approaches with \`tangent/ds\`.

- Descriptive statistics summarize and describe your data.
- Hypothesis testing creates probabilistic statistics, in *frequential* mode.
- Linear models establishes relationships between variables.

While ordination methods (PCA, LDA, RDA) help us visualize patterns, statistics helps us

- to quantify uncertainty,
- to test probabilities on patterns,
- to model relationships between variables

If the aim is to *predict* outcomes, you might prefer machine learning.`
)
};

const _7 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _9 = () => {

};

const _12 = (md) => {
return (
md`## Descriptive statistics

Descriptive statistics summarize data with a few key numbers, usually central tendency like mean or median, and the spread like standard deviation, quartiles and ranges.`
)
};

const _14 = (penguinsData) => {
const beakLength = penguinsData.map((d) => d["Beak Length (mm)"])
return {beakLength};
};

const _16 = (ds,beakLength) => {
return (
ds.core.math.mean(beakLength, { naOmit: true })
)
};

const _22 = (ds,beakLength) => {
return (
ds.core.math.stddev(beakLength, { naOmit: true })
)
};

const _24 = (ds,beakLength) => {
return (
ds.core.math.quantile(beakLength, [0.25, 0.5, 0.75], { naOmit: true })
)
};

const _26 = (md) => {
return (
md`### Grouped statistics with Arquero

The [Arquero package](https://observablehq.com/@uwdata/introducing-arquero) provides a declarative approach for computing statistics by group (similar to dplyr in R or pandas in Python). This is especially useful when you want to compare statistics across categories.`
)
};

const _31 = (aq,penguinsData) => {
const penguinsTable = aq.from(penguinsData)
return {penguinsTable};
};

const _35 = (penguinsTable,aq) => {
const penguinsSummary = penguinsTable
  .groupby("Species")
  .rollup({
    min: (d) => aq.op.min(d["Beak Length (mm)"]), // functional form of op.min('sun')
    max: (d) => aq.op.max(d["Beak Length (mm)"]),
    mean: (d) => aq.op.average(d["Beak Length (mm)"]),
    median: (d) => aq.op.median(d["Beak Length (mm)"]),
    sd: (d) => aq.op.stdev(d["Beak Length (mm)"])
  })
  .objects()
return {penguinsSummary};
};

const _47 = () => {

};

const _50 = (md) => {
return (
md`## Hypothesis testing

Hypothesis testing answers a statistical question. Ready for some jargon? The *statistical model* is the tool used for the test (t-test, anova, glm, etc.), and how the analyst designed the model. The *null hypothesis* (H₀) generally assumes the statu quo, that the action like a treatment has no effect in the population. The *alternative hypothesis* (H₁) assumes the complementary, that the action has sn effect in the population. Both H₀ and H₁ are valid only in the frame of the statistical model. A *test statistic* computes a number measuring the effect.

The *p-value* is an important test statistic. It's the probability that the sample was taken from a population under H₀.

- **P-value ≠ probability that H₀ is true**.
- P-values depend a lot on sample size. Since larger data sets generate smaller p-values, significance (when p-value < 0.05) doesn't mean variable importance.
- Always report effect sizes and confidence intervals, never just p-values - which are accessory.
- The p-value threshold of 0.05 is arbitrary.

Our Question: Do penguin species differ in body bass? Let's test if Adelie, Chinstrap, and Gentoo penguins have different average body masses by first extracting them.`
)
};

const _52 = () => {
const tested_variable = "Body Mass (g)"
return {tested_variable};
};

const _54 = (penguinsData,tested_variable) => {
const adelie_var = penguinsData
  .filter((d) => d.Species == "Adelie")
  .map((d) => d[tested_variable])
return {adelie_var};
};

const _56 = (penguinsData,tested_variable) => {
const chinstrap_var = penguinsData
  .filter((d) => d.Species == "Chinstrap")
  .map((d) => d[tested_variable])
return {chinstrap_var};
};

const _58 = (penguinsData,tested_variable) => {
const gentoo_var = penguinsData
  .filter((d) => d.Species == "Gentoo")
  .map((d) => d[tested_variable])
return {gentoo_var};
};

const _60 = (md) => {
return (
md`## T-test

A t-test compares means of two groups. The null hypothesis is that the two groups have the same mean. Let's compare Adelie vs Gentoo body mass to test if they are different (a two-sided test). If the test was about sample 1 being less than sample 2, the alternative hypothesis would be \`less\`.`
)
};

const _62 = (ds,adelie_var,gentoo_var) => {
return (
ds.stats.hypothesis.twoSampleTTest(adelie_var, gentoo_var, {
  alternative: "two-sided"
})
)
};

const _64 = (md) => {
return (
md`Interpreting the T-Test results:

- **statistic = -23.5**: Large negative value → Adelie mean < Gentoo mean
- **pValue ≈ 0**: Very small, it is an evidence against H₀
- **mean1 = 3606g, mean2 = 5092g**: Gentoo penguins are ~1359g heavier!
- **Conclusion**: Adelie and Gentoo penguins have significantly different body masses`
)
};

const _66 = (md) => {
return (
md`## ANOVA

Although its name refers to variance, ANOVA (analysis of variance) tests H₀, assuming samples from multiple groups are drawn from populations sharing the same mean. If the groups differ, the variance *between* groups should be large compared to the variance *within* groups. This comparison is where the variance aspect of ANOVA comes into play. When we are comparing *one* feature (e.g., body mass) across groups (e.g., different species), we perform a *one*-way ANOVA. ANOVA can be extended to two-way, three-way, and even higher (e.g., seven-hundred ninety-nine-way ANOVA) depending on how many factors are involved. Each additional factor complicates the analysis and adds more interaction terms to consider. This highlights the fact that ANOVA can be viewed as a case of linear regression when the target variable is categorical. In essence, it assesses how well categorical predictors help explain the variability in the response variable.`
)
};

const _69 = (ds,adelie_var,chinstrap_var,gentoo_var) => {
return (
ds.stats.hypothesis.oneWayAnova([adelie_var, chinstrap_var, gentoo_var])
)
};

const _71 = (md) => {
return (
md`Interpreting ANOVA results:

- **statistic (F) ≈ 342**, very large → strong between-group differences
- **pValue ≈ 0**, essentially zero → overwhelming evidence of differences
- **MSbetween vs MSwithin**, between-group variance is ~330× larger than within-group
- **Conclusion**: at least one species differs significantly from the others. ANOVA tells us groups differ, but not *which* groups. For that, we'd need post-hoc tests (e.g., Tukey HSD).`
)
};

const _219 = (md) => {
return (
md`## Tukey

The ANOVA indicated significant differences exist, and Tukey's test identifies which specific pairs differ by doing a collection of pairwise t-tests.`
)
};

const _221 = (ds,adelie_var,chinstrap_var,gentoo_var,anova) => {
return (
ds.stats.hypothesis.tukeyHSD(
  { Adelie: adelie_var, Chintrap: chinstrap_var, Gentoo: gentoo_var },
  { alpha: 0.05, anovaResult: anova }
)
)
};

const _224 = (md) => {
return (
md`The Tukey test results returns important information on group means, showing that gentoos are much larger. Remember that the test is not about the importance of the difference, but the importance of the variation around the differences. In the context of bird species, although, it would be surprising to find so much variance in body mass (this prior knowledge isn't included in the statistical model, to do so we would need bayesian statistics, which \`tangent/ds\` isn't equipped to do yet). The pairwise test between adelie and chinstrap shows to be small with a confidence interval crossing the zero widelybetween -256 and +202 g, with a mean of -26.92 g. The test shows that the mass of both populations are likely drawn from populations with similar means of body masses. However, the difference between gentoo and adelie, and between gentoo and chinstrap are far from crossing zero. Data shows that gentoo penguins are substantially heavier than both adelie and chinstrap penguins, while adelie and chinstrap penguins have similar body masses.`
)
};

const _74 = (md,tex) => {
return (
md`## Linear models with GLM

Linear models describe relationships between variables as ${tex`y = β₀ + β₁x₁ + β₂x₂ + ... + ε`}. A Generalized Linear Model (GLM) extends linear regression to different types of response variables. Types are usually gaussian (normal), but it could be logistic, Poisson, etc.

| Type | Family | Link | Use For |
|------|--------|------|----------|
| Linear Regression | gaussian | identity | Continuous Y |
| Logistic Regression | binomial | logit | Binary Y (0/1) |
| Poisson Regression | poisson | log | Count Y (0,1,2,...) |

In \`tangent/ds\`, all linear models use the \`GLM\` class - you just specify the family and link.`
)
};

const _78 = (md,tex) => {
return (
md`### Simple linear regression

Let's model the relationship between beak length and body mass, asking does beak length predict body mass under ${tex`Body~mass = β₀ + β₁ × Beak~length + ε`}. We use \`family: 'gaussian'\` (normal distribution) and \`link: 'identity'\` (direct linear relationship).`
)
};

const _81 = (ds,penguinsData) => {
const simple_lm = new ds.stats.GLM({ family: "gaussian", link: "identity" }).fit(
  "`Body Mass (g)` ~ `Beak Length (mm)`",
  penguinsData
)
return {simple_lm};
};

const _277 = (simple_lm) => {
return (
simple_lm.summary({ alpha: 0.05 })
)
};

const _89 = (md,tex) => {
return (
md`The \`Estimate\` column are the values of ${tex`β_p`}. The \`(Intercept)\` of 388.8* is the value of {tex\`β_0\`}, the body mass when beak length = 0. Having a beak length of 0 in an extrapolation of the domain, and the intercept is not meaningful here. The \`Estimate\` of beak length is the slope, of \`87.4\`.  This means that for each 1 mm increase in beak length, body mass increases by ~87g. The \`95% CI = [74.9, 100.0]\` is the confidence range of the effect of beak length. We are 95% confident that the slope of the population is in this range, and the CI doesn't cross 0. The slope estimate depends on the scale at which variables are expressed, so they can't be compared one to another. Z-value are standardized, and can be use to compare the importance of variables in a GLM - here we just have two estimates. The pseudo R² of 0.354 tells us that beak length explains 35.4% of variance in body mass. Interpreting if it's high or low really depends on the use case. AIC/BIC are mostly use to compare models one to another. Not so useful if the definition of the model is fixed, but useful to assess the features we might want to drop. The model tells us that penguins with longer beaks tend to be heavier. But R² = 0.354 is far from 1 and means beak length alone isn't the whole story.`
)
};

const _91 = (md) => {
return (
md`#### About p-values

By default, the summary doesn't show p-values. This is intentional, because [p-values are notoriously misused](https://en.wikipedia.org/wiki/Misuse_of_p-values). Focus on:
1. Effect sizes (coefficients)
2. Confidence intervals
3. R² (variance explained)

But if you need them, they're computed silently:`
)
};

const _94 = (simple_lm) => {
return (
simple_lm.pvalues()
)
};

const _96 = (md) => {
return (
md`#### Making predictions

Once we have a fitted model, we can predict new values. Let's predict body mass for a penguin with a 40 mm beak.`
)
};

const _99 = (simple_lm) => {
return (
simple_lm.predict({
  X: "Beak Length (mm)",
  data: [{ "Beak Length (mm)": 40 }]
})
)
};

const _101 = (md) => {
return (
md`Predictions are useful to plot the GLM.`
)
};

const _103 = function(ds,penguinsData,simple_lm,Plot)
{
  // Get min and max, automatically omitting NaN/null/undefined
  const xMin = ds.core.math.min(
    penguinsData.map((d) => d["Beak Length (mm)"]),
    { naOmit: true }
  );
  const xMax = ds.core.math.max(
    penguinsData.map((d) => d["Beak Length (mm)"]),
    { naOmit: true }
  );

  // Generate sequence for prediction
  const xValues = ds.core.math.range(xMin, xMax, 0.5).map((x) => ({
    "Beak Length (mm)": x
  }));

  // predict
  const predictions = simple_lm.predict({
    X: "Beak Length (mm)",
    data: xValues
  });

  // Combine x values with predictions
  const lineData = xValues.map((d, i) => ({
    x: d["Beak Length (mm)"],
    y: predictions[i]
  }));

  // Create the plot
  const plot = Plot.plot({
    marks: [
      // Scatter plot of actual data
      Plot.dot(penguinsData, {
        x: "Beak Length (mm)",
        y: "Body Mass (g)",
        fill: "steelblue",
        opacity: 0.6
      }),
      // Regression line
      Plot.line(lineData, {
        x: "x",
        y: "y",
        stroke: "red",
        strokeWidth: 2
      })
    ],
    grid: true,
    x: { label: "Beak Length (mm)" },
    y: { label: "Body Mass (g)" }
  });
  return plot;
}
;

const _107 = (md) => {
return (
md`### Categorical Target

When the target variable is categorical (e.g., species), we use **logistic regression** instead of linear regression. Logistic models differ from gaussian models in several ways.

- **Family**: \`binomial\` instead of \`gaussian\`
- **Link function**: \`logit\` transforms probabilities to log-odds: \`logit(p) = log(p / (1-p))\`
- **Output**: Probabilities between 0 and 1 (after inverse-logit)
- **Interpretation**: Coefficients represent change in log-odds, not raw values

To perform categorical linear models, we use a multiclass strategy. For 3 or more classes (like Adelie, Chinstrap, Gentoo), we use a one-vs-rest (OVR) model:

- Fit 3 separate binary models: "Is Adelie?", "Is Chinstrap?", "Is Gentoo?".
- Each model predicts probability of being that class vs all others.
- Final prediction: class with highest probability.

Categorical variables must be converted to numbers (one-hot encoding).`
)
};

const _117 = (ds) => {
const encoder = new ds.core.table.OneHotEncoder();
return {encoder};
};

const _115 = (encoder,penguinsData) => {
const encoded = encoder.fitTransform({
    data: penguinsData,
    columns: ["Species", "Sex", "Island"]
});
return {encoded};
};

const _113 = (penguinsData,encoded) => {
const penguinsWithOneHot = penguinsData.map((row, i) => ({
  ...row,
  ...encoded[i]
}))
return {penguinsWithOneHot};
};

const _128 = function(Inputs,penguinsWithOneHot){return(
Inputs.table(penguinsWithOneHot)
)};

const _135 = (md) => {
return (
md`Once the variables are one-hot encoded, we can run the regression.`
)
};

const _137 = (ds,penguinsWithOneHot,display) => {
const model = new ds.stats.GLM({
  family: "binomial",
  multiclass: "ovr" // use ovr for a collection of binomial regressions with one group versus others, and multinomial to predict class assignment probabilities
});

model.fit({
  X: [
    "Beak Length (mm)",
    "Beak Depth (mm)",
    "Flipper Length (mm)",
    "Body Mass (g)",
    "Sex_FEMALE"
  ], // use only one Sex_ variable since categories has d-1 information, since male is non-female.
  y: "Species", // don't use multiple target with ovr
  data: penguinsWithOneHot // it will get the Species_ columns
});
display(model.summary());
return {model};
};

const _148 = (md) => {
return (
md`Interpreting multiclass logistic regression:

- Each binary model shows which features distinguish that species from others.
- Adelie model: High beak depth (+84.4) and being male identifies Adelie penguins. Long beaks (-52.3) suggest NOT Adelie.
- Chinstrap model: Moderate effect sizes (R² = 0.95), suggesting Chinstrap are "in between" the other species.
- Gentoo model: Long flippers (+1.14) and high body mass (+0.017) strongly identify Gentoo penguins.
- Pseudo R² ≈ 1.0*for Adelie and Gentoo means near-perfect separation—these species are very distinct.
- Coefficient signs matter: Positive = increases probability of that class, Negative = decreases probability.`
)
};

const _150 = (md) => {
return (
md`### Mixed-Effects Models aka Hierarchical Models

Sometimes data has **nested structure** or **grouping**, which are considered to be caused by the research methodology, not a fixed effect. The difference between a fixed and a random effect is that the sum of all random effect is forced to be null.

- **Fixed effects**: Variables of interest (e.g., barley variety) — these are what we want to estimate and interpret
- **Random effects**: Grouping variables (e.g., site) — we account for their variation but don't care about specific site estimates

A model structure to test for yield against barley's variety and year with site as random effect pour be expressed as

yield = β₀ + β₁·variety + u_{site} + ε,

where:
- β₀, β₁ = fixed intercept and slopes (same for all sites)
- u_site = random intercept for each site (allows baseline yield to vary by site)
- ε = residual error`
)
};

const _155 = async () => {
const barleyData = await fetch('https://cdn.jsdelivr.net/npm/vega-datasets@2/data/barley.json').then(r => r.json());;
return {barleyData};
};

const _157 = (display,barleyData) => {
display(barleyData);
};

const _244 = (md) => {
return (
md`The variety being a category, it must be encoded.`
)
};

const _163 = (ds) => {
const barleyEncoder = new ds.core.table.OneHotEncoder()
return {barleyEncoder};
};

const _165 = (barleyEncoder,barleyData) => {
const barleyVarietyEncoded = barleyEncoder.fitTransform({
  data: barleyData,
  columns: ["variety"]
})
return {barleyVarietyEncoded};
};

const _167 = (barleyData,barleyVarietyEncoded) => {
const barleyDataEncoded = barleyData.map((row, i) => ({
  ...row,
  ...barleyVarietyEncoded[i]
}))
return {barleyDataEncoded};
};

const _169 = function(Inputs,barleyDataEncoded){return(
Inputs.table(barleyDataEncoded)
)};

const _246 = (md) => {
return (
md`The features of the models are the different varieties, except the extra information provided by one of them (if all otehrs are zeros, than we know it's the removed one, no need to argue on that). We remove \`variety_Manchuria\`, used as the reference, the one used for the intercept.`
)
};

const _248 = () => {
const featuresArray = [
  "variety_Glabron",
  "variety_Svansota",
  "variety_Velvet",
  "variety_Trebi",
  "variety_No. 457",
  "variety_No. 462",
  "variety_Peatland",
  "variety_No. 475",
  "variety_Wisconsin No. 38"
]
return {featuresArray};
};

const _251 = (md) => {
return (
md`Mixed effects models use the same GLM API we used yet, but adding a \`randomEffects\` argument. Here we consider that the methodological effect of sites is on the intercept, supposing they have a simple additive effect on yield.`
)
};

const _173 = (barleyDataEncoded,ds,featuresArray,display) => {
const sites = barleyDataEncoded.map((d) => d.site);
const years = barleyDataEncoded.map((d) => d.year);
const lmmEstimator = new ds.stats.GLM({
  family: "gaussian",
  randomEffects: {
    // random intercept for each site
    intercept: sites
    // each site is allowed to have its own slope for the predictor `year`
    //slopes: {
    //  year: {
    //    groups: sites,
    //    values: years
    //  }
    //}
  }
});
lmmEstimator.fit({
  data: barleyDataEncoded,
  X: featuresArray, // include "year" along with your other fixed effects
  y: "yield"
});
display(lmmEstimator.summary());
return {sites,years,lmmEstimator};
};

const _178 = (md) => {
return (
md`Interpreting mixed-effects model results needs time and concentration. The fixed effects are the effects of varieties (compared to Manchuria baseline) on yield. The manchura variety has a sample mean yield of 31.4 bushels per acre, and we see the relative effect of other varieties compared to this intercept, e.g. trebi = +7.94 more than manchuri. These are population-level effects that hold across all sites. Random effects are site-to-site variability, with standard deviation of 7.43. Sites differ by ±7.4 bushels/acre on average among  sites. The random effect accounts for the fact that some sites are naturally more productive than others (soil quality, climate, etc.). Without accounting for this, our variety estimates would be biased.`
)
};

const _18 = (md) => {
return (
md`## Appendix`
)
};

const _20 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

const _28 = async () => {
const aq = await import("https://cdn.jsdelivr.net/npm/arquero@latest/+esm")
return {aq};
};

const _130 = async (__variable) => {
const {Inputs} = await (import("observable:@observablehq/inputs").then((_) => {
  const module = __variable._module._runtime.module(_.default);
  const outputs = new Map(Array.from(__variable._outputs, (v) => [v._name, v]));
  outputs.get("Inputs")?.import("Inputs", module);
  return {};
}));

return {Inputs};
};

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.define("cell 0", ["md"], _0);
  main.define("cell 7", [], _7);
  main.define("penguinsResponse", ["cell 7"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 7"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 7"], (_) => _.penguinsData);
  main.define("cell 9", [], _9);
  main.define("cell 12", ["md"], _12);
  main.define("cell 14", ["penguinsData"], _14);
  main.define("beakLength", ["cell 14"], (_) => _.beakLength);
  main.define("cell 16", ["ds","beakLength"], _16);
  main.define("cell 22", ["ds","beakLength"], _22);
  main.define("cell 24", ["ds","beakLength"], _24);
  main.define("cell 26", ["md"], _26);
  main.define("cell 31", ["aq","penguinsData"], _31);
  main.define("penguinsTable", ["cell 31"], (_) => _.penguinsTable);
  main.define("cell 35", ["penguinsTable","aq"], _35);
  main.define("penguinsSummary", ["cell 35"], (_) => _.penguinsSummary);
  main.define("cell 47", [], _47);
  main.define("cell 50", ["md"], _50);
  main.define("cell 52", [], _52);
  main.define("tested_variable", ["cell 52"], (_) => _.tested_variable);
  main.define("cell 54", ["penguinsData","tested_variable"], _54);
  main.define("adelie_var", ["cell 54"], (_) => _.adelie_var);
  main.define("cell 56", ["penguinsData","tested_variable"], _56);
  main.define("chinstrap_var", ["cell 56"], (_) => _.chinstrap_var);
  main.define("cell 58", ["penguinsData","tested_variable"], _58);
  main.define("gentoo_var", ["cell 58"], (_) => _.gentoo_var);
  main.define("cell 60", ["md"], _60);
  main.define("cell 62", ["ds","adelie_var","gentoo_var"], _62);
  main.define("cell 64", ["md"], _64);
  main.define("cell 66", ["md"], _66);
  main.define("cell 69", ["ds","adelie_var","chinstrap_var","gentoo_var"], _69);
  main.define("cell 71", ["md"], _71);
  main.define("cell 219", ["md"], _219);
  main.define("cell 221", ["ds","adelie_var","chinstrap_var","gentoo_var","anova"], _221);
  main.define("cell 224", ["md"], _224);
  main.define("cell 74", ["md","tex"], _74);
  main.define("cell 78", ["md","tex"], _78);
  main.define("cell 81", ["ds","penguinsData"], _81);
  main.define("simple_lm", ["cell 81"], (_) => _.simple_lm);
  main.define("cell 277", ["simple_lm"], _277);
  main.define("cell 89", ["md","tex"], _89);
  main.define("cell 91", ["md"], _91);
  main.define("cell 94", ["simple_lm"], _94);
  main.define("cell 96", ["md"], _96);
  main.define("cell 99", ["simple_lm"], _99);
  main.define("cell 101", ["md"], _101);
  main.define("cell 103", ["ds","penguinsData","simple_lm","Plot"], _103);
  main.define("cell 107", ["md"], _107);
  main.define("cell 117", ["ds"], _117);
  main.define("encoder", ["cell 117"], (_) => _.encoder);
  main.define("cell 115", ["encoder","penguinsData"], _115);
  main.define("encoded", ["cell 115"], (_) => _.encoded);
  main.define("cell 113", ["penguinsData","encoded"], _113);
  main.define("penguinsWithOneHot", ["cell 113"], (_) => _.penguinsWithOneHot);
  main.define("cell 128", ["Inputs","penguinsWithOneHot"], _128);
  main.define("cell 135", ["md"], _135);
  main.define("cell 137", ["ds","penguinsWithOneHot","display"], _137);
  main.define("model", ["cell 137"], (_) => _.model);
  main.define("cell 148", ["md"], _148);
  main.define("cell 150", ["md"], _150);
  main.define("cell 155", [], _155);
  main.define("barleyData", ["cell 155"], (_) => _.barleyData);
  main.define("cell 157", ["display","barleyData"], _157);
  main.define("cell 244", ["md"], _244);
  main.define("cell 163", ["ds"], _163);
  main.define("barleyEncoder", ["cell 163"], (_) => _.barleyEncoder);
  main.define("cell 165", ["barleyEncoder","barleyData"], _165);
  main.define("barleyVarietyEncoded", ["cell 165"], (_) => _.barleyVarietyEncoded);
  main.define("cell 167", ["barleyData","barleyVarietyEncoded"], _167);
  main.define("barleyDataEncoded", ["cell 167"], (_) => _.barleyDataEncoded);
  main.define("cell 169", ["Inputs","barleyDataEncoded"], _169);
  main.define("cell 246", ["md"], _246);
  main.define("cell 248", [], _248);
  main.define("featuresArray", ["cell 248"], (_) => _.featuresArray);
  main.define("cell 251", ["md"], _251);
  main.define("cell 173", ["barleyDataEncoded","ds","featuresArray","display"], _173);
  main.define("sites", ["cell 173"], (_) => _.sites);
  main.define("years", ["cell 173"], (_) => _.years);
  main.define("lmmEstimator", ["cell 173"], (_) => _.lmmEstimator);
  main.define("cell 178", ["md"], _178);
  main.define("cell 18", ["md"], _18);
  main.define("cell 20", [], _20);
  main.define("ds", ["cell 20"], (_) => _.ds);
  main.define("cell 28", [], _28);
  main.define("aq", ["cell 28"], (_) => _.aq);
  main.define("cell 130", ["@variable"], _130);
  main.define("Inputs", ["cell 130"], (_) => _.Inputs);
  return main;
}
