const _0 = (md) => {
return (
md`# 5. Machine Learning

Until now, we worked as detectives to understand what happened through our experimentations with a statistical inference *detective* mode, with the hat of someone trying to figure out what happened during the experiment. Now let's take the role of the *oracle* to predict future occurrences with machine learning. Machine learning models are usually declined in two major categories: classification to predict categories, and regression to predict continuous numbers. \`tangent/ds\` currently support KNN, decision trees, random forests and multi-layered perceptrons (sequential neural networks).

The ML workflow is often done in 7 steps.

1. Split data into train/test sets
2. Preprocess features (scaling, encoding)
3. Cross-validate to estimate performance
4. Tune hyperparameters to find the best model settings
5. Fit final model on training data
6. Evaluate on test data (data the model has never seen!)
7. Predict on new observations`
)
};

const _6 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();
const penguinsData = penguinsDataRaw // there is a row with a "." instead of null in the Sex field
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _13 = () => {

};

const _15 = (md) => {
return (
md`## Classification

We have not finished with our lovely penguins. Here we use their numerical characteristics to predict the species, which is a classification task: given measurements (beak length, flipper length, etc.), predict which species a penguin belongs to. This is supervised learning — we know the true labels and train the model to recognize patterns that distinguish species.`
)
};

const _17 = () => {
const penguinsFeatureFields = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
]
return {penguinsFeatureFields};
};

const _19 = (md) => {
return (
md`### 1. Split and 2. scale

The ML workflow includes splitting data in a training set and a testing set, so that we are able to detect overfitting - if the model performs well on training but poorly on testing, it memorized rather than learned. Scale numeric features is often done using z-scores (standardization), which returns variables with a mean of zero and a variance of 1.

z = (x - mean) / std

Critical for distance-based models (KNN, MLP) so that large-scale features (e.g., body mass in grams) don't dominate small-scale features (e.g., beak length in mm). Importantly, fit the scaler on training data only, then transform both train and test with the same parameters. You will often see tutorials scaling the data on the whole set, but it's a form of test data leakage which must be avoided.`
)
};

const _23 = (ds,penguinsData,penguinsFeatureFields) => {
// 1. Split once so you get both arrays and table views
const penguinsSplit = ds.ml.validation.trainTestSplit(
  { data: penguinsData, X: penguinsFeatureFields, y: "Species" },
  { ratio: 0.7, shuffle: true, seed: 42 }
)
return {penguinsSplit};
};

const _26 = (ds,penguinsSplit,penguinsFeatureFields) => {
// 2. Fit the scaler on TRAIN rows only, then transform train/test
const penguinScaler = new ds.ml.preprocessing.StandardScaler().fit({
  data: penguinsSplit.train.data,
  columns: penguinsFeatureFields
})
return {penguinScaler};
};

const _29 = (penguinScaler,penguinsSplit,penguinsFeatureFields) => {
const penguinsTrainScaled = penguinScaler.transform({
  data: penguinsSplit.train.data,
  columns: penguinsFeatureFields,
  encoders: penguinsSplit.train.metadata.encoders
})
return {penguinsTrainScaled};
};

const _21 = (penguinScaler,penguinsSplit,penguinsFeatureFields) => {
const penguinsTestScaled = penguinScaler.transform({
  data: penguinsSplit.test.data,
  columns: penguinsFeatureFields,
  encoders: penguinsSplit.train.metadata.encoders
})
return {penguinsTestScaled};
};

const _32 = (md) => {
return (
md`### 3. Cross-Validation

Cross-validation estimates how well the model will perform on unseen data. It doesn't create a final model, just evaluate what we should expect from our model.

How k-fold CV works with k=5

1. Split data into 5 equal folds
2. Train on 4 folds, test on 1 fold → get accuracy score
3. Rotate which fold is the test set
4. Repeat 5 times → 5 accuracy scores
5. Average the scores for overall performance estimate

Each score is accuracy (fraction of correct predictions) on a different fold. Consistency across folds means a stable model.`
)
};

const _34 = (ds,penguinsData,penguinsFeatureFields) => {
const penguinsKnnCV = ds.ml.validation.crossValidate(
    (Xtr, ytr) => new ds.ml.KNNClassifier({ k: 5 }).fit(Xtr, ytr),
    (model, Xte, yte) => ds.ml.metrics.accuracy(yte, model.predict(Xte)),
    { data: penguinsData, X: penguinsFeatureFields, y: 'Species' },
    { k: 5, shuffle: true }
);
return {penguinsKnnCV};
};

const _40 = (penguinsKnnCV) => {
return (
penguinsKnnCV.scores
)
};

const _42 = (md) => {
return (
md`### 4. Hyperparameter runing

Hyperparameters are settings we choose before training (not learned from data). This step is optional, and is often discarded for large models. 

For KNN

- \`k\`: Number of neighbors to consider (5, 10, 20, 30..., small numbers being more sensitive to local patterns, risking overfitting)
- \`weight\`: How to weight neighbors
  - \`uniform\`: All neighbors vote equally
  - \`distance\`: Closer neighbors have more influence

Grid search tries all combinations:

- 4 values of k × 2 weight options = 8 total combinations
- For each combination, run 5-fold cross-validation
- Pick the combination with the highest average CV score`
)
};

const _44 = (ds,penguinsTrainScaled,penguinsFeatureFields) => {
// param grid to try
const penguinsParamGrid = {
  k: [5, 10, 20, 30],
  weight: ["uniform", "distance"]
};

// grid-search on the TRAIN set only
const penguinsGrid = ds.ml.tuning.GridSearchCV(
  (Xtr, ytr, params) => new ds.ml.KNNClassifier(params).fit(Xtr, ytr), // the estimator function
  (model, Xte, yte) => ds.ml.metrics.accuracy(yte, model.predict(Xte)), // the scoring function
  { data: penguinsTrainScaled.data, X: penguinsFeatureFields, y: "Species" }, // declarative train descriptor
  null, // no separate y array
  penguinsParamGrid,
  { k: 5, shuffle: true, verbose: false } // CV options
);
return {penguinsParamGrid,penguinsGrid};
};

const _47 = (penguinsGrid) => {
return (
penguinsGrid
)
};

const _49 = (md) => {
return (
md`And fit the model with the best hyperparameters.`
)
};

const _51 = (ds,penguinsGrid,penguinsTrainScaled,penguinsFeatureFields,display) => {
const penguinsTunedModel = new ds.ml.KNNClassifier(penguinsGrid.bestParams).fit({
  data: penguinsTrainScaled.data,
  X: penguinsFeatureFields,
  y: "Species",
  encoders: penguinsTrainScaled.metadata.encoders
});
display(penguinsTunedModel);
return {penguinsTunedModel};
};

const _54 = (md) => {
return (
md`### 5. Predict

The model can predict in different formats:
- **\`.predict()\`**: Returns class labels (integers or strings if encoder provided)
- **\`.predictProba()\`**: Returns probabilities for each class (useful for uncertainty quantification)

KNN makes predictions by

1. Finding the k nearest neighbors in the training data (using Euclidean distance)
2. Looking at their labels
3. Voting: majority class wins (or weighted by distance)

For a new penguin with certain measurements, KNN finds its 10 nearest neighbors in the variable space. If 7 are Gentoo, 2 are Adelie and 1 is Chinstrap, it predicts Gentoo with a 70% probability.`
)
};

const _57 = (penguinsTunedModel,penguinsTestScaled,penguinsFeatureFields) => {
const penguinsPredSpecies = penguinsTunedModel.predict({
  data: penguinsTestScaled.data,
  X: penguinsFeatureFields,
  encoders: penguinsTestScaled.metadata.encoders
})
return {penguinsPredSpecies};
};

const _59 = (penguinsPredSpecies) => {
return (
penguinsPredSpecies
)
};

const _61 = (md) => {
return (
md`### 6. Evaluate the model

For classifications, the confusion matrix shows where the model succeeds and fails.

- Rows are the true labels (what the penguin actually is).
- Columns are Predicted labels (what the model guessed).
- The diagonal are the correct predictions (darker = more correct).
- The off-diagonal show miscategorization (where the model confused one species for another).

(Sum of diagonal) / (Total predictions) = (48+17+37) / 103 ≈ 99%`
)
};

const _65 = (penguinsSplit) => {
const penguinsTrueSpecies = penguinsSplit.test.data.map((row) => row.Species)
return {penguinsTrueSpecies};
};

const _63 = (ds,penguinsTrueSpecies,penguinsPredSpecies,Plot) => {
return (
ds.plot.plotConfusionMatrix(penguinsTrueSpecies, penguinsPredSpecies).show(Plot)
)
};

const _69 = (md) => {
return (
md`## Regression

Let's leave the penguins behind to demonstrate regression for predicting diamond price, a continuous numer, based on physical characteristics (carat, cut, color, clarity, dimensions).`
)
};

const _71 = async () => {
const aq = await import("https://cdn.jsdelivr.net/npm/arquero@latest/+esm");
const url =
  "https://raw.githubusercontent.com/tidyverse/ggplot2/e594b49fdd5e4d95bf1031edaf6c7ccfc0cdedb0/data-raw/diamonds.csv";
const diamondsTable = await aq.loadCSV(url);
return {aq,url,diamondsTable};
};

const _76 = (Inputs,diamondsTable) => {
return (
Inputs.table(diamondsTable)
)
};

const _79 = (md) => {
return (
md`Diamonds data has mixed types, which should be carefully treated.

Ordinal encoding for \`cut\` (ordered category):

- Fair < Good < Very Good < Premium < Ideal
- Map to numbers: 0, 1, 2, 3, 4
- Preserves the ordering (better cuts = higher numbers)

Fix data type for \`depth\` stored as string

- Convert "61.5" to the float 61.5

One-hot encoding for \`color\` and \`clarity\` (nominal categories):

- No natural ordering (D is not "more" than E)
- Create binary columns: color_D, color_E, color_F, etc.
- Example: color="E" → [0, 1, 0, 0, 0, 0, 0]

First, let's fix \`cut\` and \`depth\`.`
)
};

const _90 = (diamondsTable,display) => {
const cutOrder = ["Fair", "Good", "Very Good", "Premium", "Ideal"];
const cutToScore = new Map(cutOrder.map((name, idx) => [name, idx]));
const diamondsWithCutScore = diamondsTable
  .objects()
  .filter((row) => cutToScore.has(row.cut))
  .map((row) => ({
    ...row,
    cut: cutToScore.get(row.cut)
  }));

const diamondsDepthNum = diamondsWithCutScore.map((item) => ({
  ...item,
  depth: parseFloat(item.depth) // string to float
}));
display(diamondsDepthNum);
return {cutOrder,cutToScore,diamondsWithCutScore,diamondsDepthNum};
};

const _92 = (md) => {
return (
md`For the rest of the preprocessing, the **recipe API** chains these transformations in a clean pipeline.`
)
};

const _94 = (ds,diamondsDepthNum) => {
const recipeNumeric = ["carat", "depth", "table", "x", "y", "z", "cut"];
const recipeCategorical = ["color", "clarity"];

const diamondsRecipe = ds.ml
  .recipe({
    data: diamondsDepthNum,
    X: [...recipeNumeric, ...recipeCategorical],
    y: "price"
  })
  .parseNumeric([...recipeNumeric, "price"])
  .oneHot(recipeCategorical, { dropFirst: false })
  .scale(recipeNumeric)
  .split({ ratio: 0.8, shuffle: true, seed: 123 });

const diamondsRecipePrepped = diamondsRecipe.prep();
return {recipeNumeric,recipeCategorical,diamondsRecipe,diamondsRecipePrepped};
};

const _97 = (md) => {
return (
md`We will run a small MLP neural network with two layers of 32 neurons, a total of 64. This is tiny compared to hundreds of billion parameters of modern LLMs, but let's see if it's enough.`
)
};

const _99 = async (ds,diamondsRecipePrepped) => {
const diamondsMLP = new ds.ml.MLPRegressor({
  hiddenLayers: [32, 32],
  activation: "relu",
  learningRate: 1e-5,
  epochs: 20,
  batchSize: 512,
  verbose: false
});

await diamondsMLP.fit({
  data: diamondsRecipePrepped.train.data,
  X: diamondsRecipePrepped.train.X,
  y: diamondsRecipePrepped.train.y
});
return {diamondsMLP};
};

const _101 = (diamondsMLP,diamondsRecipePrepped) => {
const diamondTestPredsRaw = diamondsMLP.predict({
  data: diamondsRecipePrepped.test.data,
  X: diamondsRecipePrepped.test.X
})
return {diamondTestPredsRaw};
};

const _108 = (diamondsRecipePrepped) => {
const diamondTestActual = diamondsRecipePrepped.test.data.map((row) => row.price)
return {diamondTestActual};
};

const _117 = (diamondTestPredsRaw) => {
const diamondTestPreds = diamondTestPredsRaw.map((row) => row[0])
return {diamondTestPreds};
};

const _110 = (md) => {
return (
md`Model's performance,`
)
};

const _112 = (ds,diamondTestActual,diamondTestPreds) => {
return (
ds.ml.metrics.r2(diamondTestActual, diamondTestPreds) // R2
)
};

const _114 = (ds,diamondTestActual,diamondTestPreds) => {
return (
ds.ml.metrics.mae(diamondTestActual, diamondTestPreds) ** 0.5 // RMSE
)
};

const _124 = (md) => {
return (
md`The R² computed on the test set is pretty high. The model has:
- MAE (Mean Absolute Error): Average prediction error in dollars
- RMSE (Root Mean Squared Error): Penalizes large errors more heavily

Both metrics show the model predicts diamond prices reasonably well given the features.

ML models find patterns in data. Garbage in, garbage out—data quality matters more than model complexity!

Note. \`tangent/ds\` supports ensemble models, but are not yet showcased here.`
)
};

const _10 = (md) => {
return (
md`## Apprendix`
)
};

const _8 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

const _83 = async (__variable) => {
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
  main.define("cell 6", [], _6);
  main.define("penguinsResponse", ["cell 6"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 6"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 6"], (_) => _.penguinsData);
  main.define("cell 13", [], _13);
  main.define("cell 15", ["md"], _15);
  main.define("cell 17", [], _17);
  main.define("penguinsFeatureFields", ["cell 17"], (_) => _.penguinsFeatureFields);
  main.define("cell 19", ["md"], _19);
  main.define("cell 23", ["ds","penguinsData","penguinsFeatureFields"], _23);
  main.define("penguinsSplit", ["cell 23"], (_) => _.penguinsSplit);
  main.define("cell 26", ["ds","penguinsSplit","penguinsFeatureFields"], _26);
  main.define("penguinScaler", ["cell 26"], (_) => _.penguinScaler);
  main.define("cell 29", ["penguinScaler","penguinsSplit","penguinsFeatureFields"], _29);
  main.define("penguinsTrainScaled", ["cell 29"], (_) => _.penguinsTrainScaled);
  main.define("cell 21", ["penguinScaler","penguinsSplit","penguinsFeatureFields"], _21);
  main.define("penguinsTestScaled", ["cell 21"], (_) => _.penguinsTestScaled);
  main.define("cell 32", ["md"], _32);
  main.define("cell 34", ["ds","penguinsData","penguinsFeatureFields"], _34);
  main.define("penguinsKnnCV", ["cell 34"], (_) => _.penguinsKnnCV);
  main.define("cell 40", ["penguinsKnnCV"], _40);
  main.define("cell 42", ["md"], _42);
  main.define("cell 44", ["ds","penguinsTrainScaled","penguinsFeatureFields"], _44);
  main.define("penguinsParamGrid", ["cell 44"], (_) => _.penguinsParamGrid);
  main.define("penguinsGrid", ["cell 44"], (_) => _.penguinsGrid);
  main.define("cell 47", ["penguinsGrid"], _47);
  main.define("cell 49", ["md"], _49);
  main.define("cell 51", ["ds","penguinsGrid","penguinsTrainScaled","penguinsFeatureFields","display"], _51);
  main.define("penguinsTunedModel", ["cell 51"], (_) => _.penguinsTunedModel);
  main.define("cell 54", ["md"], _54);
  main.define("cell 57", ["penguinsTunedModel","penguinsTestScaled","penguinsFeatureFields"], _57);
  main.define("penguinsPredSpecies", ["cell 57"], (_) => _.penguinsPredSpecies);
  main.define("cell 59", ["penguinsPredSpecies"], _59);
  main.define("cell 61", ["md"], _61);
  main.define("cell 65", ["penguinsSplit"], _65);
  main.define("penguinsTrueSpecies", ["cell 65"], (_) => _.penguinsTrueSpecies);
  main.define("cell 63", ["ds","penguinsTrueSpecies","penguinsPredSpecies","Plot"], _63);
  main.define("cell 69", ["md"], _69);
  main.define("cell 71", [], _71);
  main.define("aq", ["cell 71"], (_) => _.aq);
  main.define("url", ["cell 71"], (_) => _.url);
  main.define("diamondsTable", ["cell 71"], (_) => _.diamondsTable);
  main.define("cell 76", ["Inputs","diamondsTable"], _76);
  main.define("cell 79", ["md"], _79);
  main.define("cell 90", ["diamondsTable","display"], _90);
  main.define("cutOrder", ["cell 90"], (_) => _.cutOrder);
  main.define("cutToScore", ["cell 90"], (_) => _.cutToScore);
  main.define("diamondsWithCutScore", ["cell 90"], (_) => _.diamondsWithCutScore);
  main.define("diamondsDepthNum", ["cell 90"], (_) => _.diamondsDepthNum);
  main.define("cell 92", ["md"], _92);
  main.define("cell 94", ["ds","diamondsDepthNum"], _94);
  main.define("recipeNumeric", ["cell 94"], (_) => _.recipeNumeric);
  main.define("recipeCategorical", ["cell 94"], (_) => _.recipeCategorical);
  main.define("diamondsRecipe", ["cell 94"], (_) => _.diamondsRecipe);
  main.define("diamondsRecipePrepped", ["cell 94"], (_) => _.diamondsRecipePrepped);
  main.define("cell 97", ["md"], _97);
  main.define("cell 99", ["ds","diamondsRecipePrepped"], _99);
  main.define("diamondsMLP", ["cell 99"], (_) => _.diamondsMLP);
  main.define("cell 101", ["diamondsMLP","diamondsRecipePrepped"], _101);
  main.define("diamondTestPredsRaw", ["cell 101"], (_) => _.diamondTestPredsRaw);
  main.define("cell 108", ["diamondsRecipePrepped"], _108);
  main.define("diamondTestActual", ["cell 108"], (_) => _.diamondTestActual);
  main.define("cell 117", ["diamondTestPredsRaw"], _117);
  main.define("diamondTestPreds", ["cell 117"], (_) => _.diamondTestPreds);
  main.define("cell 110", ["md"], _110);
  main.define("cell 112", ["ds","diamondTestActual","diamondTestPreds"], _112);
  main.define("cell 114", ["ds","diamondTestActual","diamondTestPreds"], _114);
  main.define("cell 124", ["md"], _124);
  main.define("cell 10", ["md"], _10);
  main.define("cell 8", [], _8);
  main.define("ds", ["cell 8"], (_) => _.ds);
  main.define("cell 83", ["@variable"], _83);
  main.define("Inputs", ["cell 83"], (_) => _.Inputs);
  return main;
}
