const _0 = (md) => {
return (
md`# 7. The API of \`tangent/ds\`

*This notebook is part of a [collection](https://observablehq.com/collection/@essi/data-science-with-tangent) showcasing [\`tangent/ds\`](https://tangent-to.github.io/ds/)*.

<img src="https://github.com/tangent-to/ds/blob/main/docs/assets/images/logo.png?raw=true" width=400>

The tangent/ds package supports three different API patterns, each designed for different use cases and preferences. This notebook explains when and how to use each pattern.

## Three API patterns

1. **Array API**: Pure numeric arrays, inspired by NumPy/SciPy
2. **Declarative Table API**: Column-based data with metadata, inspired by R and pandas
3. **Recipe API**: Chainable preprocessing workflows with full inspection

All three patterns are available across the package: MVA (PCA, LDA, RDA), Stats (GLM), and ML (preprocessing, estimators).`
)
};

const _12 = async () => {
const penguinsResponse = await fetch(
  "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
);
const penguinsDataRaw = await penguinsResponse.json();

// There is a data with a . instead of null...
const penguinsData = penguinsDataRaw
  .map((row) => (row.Sex === "." ? { ...row, Sex: null } : row))
  .filter((row) => row.Sex);
return {penguinsResponse,penguinsDataRaw,penguinsData};
};

const _15 = (md) => {
return (
md`## Array API

The Array API works with pure numeric matrices (arrays of arrays). This is the most direct approach for users familiar with NumPy, MATLAB, or scikit-learn. The array API is fed by arrays, and also returns arrays. You might prefer to use it when

- you already have numeric data in array format,
- you want minimal abstraction and maximum performance,
- you want to remove missing values yourself,
- you're translating code from Python/NumPy/scikit-learn or
- you don't need column names or metadata.

Here is an example to perform a PCA with the array API.`
)
};

const _30 = () => {
const numericColumns = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
]
return {numericColumns};
};

const _26 = (penguinsData,numericColumns) => {
const penguinsArray = penguinsData
  .filter((d) => numericColumns.every((col) => d[col] != null))
  .map((d) => numericColumns.map((col) => d[col]))
return {penguinsArray};
};

const _17 = (ds,penguinsArray) => {
const penguinsPCA = ds.mva.pca.fit(penguinsArray, { scale: true, center: true })
return {penguinsPCA};
};

const _56 = (md) => {
return (
md`Machine learning can also be approached with arrays.`
)
};

const _44 = (penguinsData) => {
const species = penguinsData.map((d) => d.Species)
return {species};
};

const _47 = (ds,penguinsArray,species) => {
const penguinsSplit = ds.ml.validation.trainTestSplit(penguinsArray, species, {
  ratio: 0.7,
  shuffle: true,
  seed: 42
})
return {penguinsSplit};
};

const _50 = (ds,penguinsSplit) => {
const penguinsScaler = new ds.ml.preprocessing.StandardScaler().fit(
  penguinsSplit.XTrain
)
return {penguinsScaler};
};

const _58 = (penguinsScaler,penguinsSplit) => {
const XTrainScaled = penguinsScaler.transform(penguinsSplit.XTrain)
return {XTrainScaled};
};

const _60 = (penguinsScaler,penguinsSplit) => {
const XTestScaled = penguinsScaler.transform(penguinsSplit.XTest)
return {XTestScaled};
};

const _39 = (ds,XTrainScaled,penguinsSplit) => {
const knnPenguins = new ds.ml.KNNClassifier({ k: 10 });
knnPenguins.fit(XTrainScaled, penguinsSplit.yTrain);
return {knnPenguins};
};

const _41 = (knnPenguins,XTestScaled) => {
const predictions = knnPenguins.predict(XTestScaled)
return {predictions};
};

const _64 = (md) => {
return (
md`## Table API

The table API works with structured data (arrays of objects) and column selectors. This approach preserves column names, handles missing values, and maintains metadata throughout the analysis. It was designed in the perspective where

- your data is already in table format (CSV, JSON, database),
- you want to preserve column names and metadata,
- you need automatic handling of mixed data types,
- you prefer longer but declarative, self-documenting code, or
- you're familiar with more tidy approaches in R, pandas, or SQL.

The table API is fed with data (Arrays of objects or Arquero), and outputs objects with data, column names, and metadata. It automates common tasks.

Let's try it for PCA.`
)
};

const _66 = (ds,penguinsData,numericColumns) => {
const pcaTable = ds.mva.pca.fit({
  data: penguinsData,
  columns: numericColumns,
  scale: true,
  center: true
})
return {pcaTable};
};

const _68 = (md) => {
return (
md`A to Z modeling with the table API.`
)
};

const _70 = (ds,penguinsData,numericColumns,display) => {
// Split preserves all information
const tableSplit = ds.ml.validation.trainTestSplit(
  {
    data: penguinsData,
    X: numericColumns,
    y: "Species"
  },
  { ratio: 0.7, shuffle: true, seed: 42 }
);

// Fit scaler on training data
const tableScaler = new ds.ml.preprocessing.StandardScaler().fit({
  data: tableSplit.train.data,
  columns: numericColumns
});

// Transform both train and test (encoders pass through)
const tableTrainScaled = tableScaler.transform({
  data: tableSplit.train.data,
  columns: numericColumns,
  encoders: tableSplit.train.metadata.encoders
});

const tableTestScaled = tableScaler.transform({
  data: tableSplit.test.data,
  columns: numericColumns,
  encoders: tableSplit.train.metadata.encoders // Use TRAIN encoders
});

// Fit model (encoders ensure consistent label encoding)
const tableKnn = new ds.ml.KNNClassifier({ k: 3 }).fit({
  data: tableTrainScaled.data,
  X: numericColumns,
  y: "Species",
  encoders: tableTrainScaled.metadata.encoders
});

// Predict
const tablePreds = tableKnn.predict({
  data: tableTestScaled.data,
  X: numericColumns,
  encoders: tableTestScaled.metadata.encoders
});
display(tablePreds);
return {tableSplit,tableScaler,tableTrainScaled,tableTestScaled,tableKnn,tablePreds};
};

const _72 = (md) => {
return (
md`## Recipe API

The recipe API provides a chainable, declarative way to define preprocessing workflows. Akin to Posit R's recipe approach, the recipe API allows full inspection of intermediate results while ensuring transformers are correctly fitted and applied. Use it when

- you have complex preprocessing with multiple steps,
- you want to inspect intermediate transformations,
- you need to apply the same preprocessing to new data,
- you want to avoid manual encoder/metadata passing, or
- you prefer verbose but readable, self-documenting workflows.

The recipe API works with chainable methods defining preprocessing steps, with \`prep()\` executing all steps and returns inspectable results (important for intermediate verifications), and with \`bake()\` applying fitted transformers to new data. Transformers are stored and reusable.`
)
};

const _74 = (ds,penguinsData) => {
const numericFeatures = [
  "Beak Length (mm)",
  "Beak Depth (mm)",
  "Flipper Length (mm)",
  "Body Mass (g)"
];
const preprocessRecipe = ds.ml
  .recipe({
    data: penguinsData,
    X: [...numericFeatures, "Island", "Sex"],
    y: "Species"
  })
  .oneHot(["Island", "Sex"], { dropFirst: true })
  .scale(numericFeatures)
  .split({ ratio: 0.7, shuffle: true, seed: 42 });
return {numericFeatures,preprocessRecipe};
};

const _96 = (preprocessRecipe) => {
const penguinsPrepped = preprocessRecipe.prep()
return {penguinsPrepped};
};

const _77 = (ds,penguinsPrepped) => {
const knnModel = new ds.ml.KNNClassifier({ k: 3 }).fit({
  data: penguinsPrepped.train.data,
  X: penguinsPrepped.train.X,
  y: penguinsPrepped.train.y,
  encoders: penguinsPrepped.train.metadata.encoders
})
return {knnModel};
};

const _81 = (knnModel,penguinsPrepped) => {
const predictionsRecipe = knnModel.predict({
  data: penguinsPrepped.test.data,
  X: penguinsPrepped.test.X,
  encoders: penguinsPrepped.test.metadata.encoders
})
return {predictionsRecipe};
};

const _104 = (md) => {
return (
md`The accuracy.`
)
};

const _85 = (penguinsPrepped,predictionsRecipe) => {
const actual = penguinsPrepped.test.data.map((d) => d.Species);
const correct = predictionsRecipe.filter((p, i) => p === actual[i]).length;
return {actual,correct};
};

const _102 = (md) => {
return (
md`Predict the penguin.`
)
};

const _92 = (preprocessRecipe,knnModel) => {
const newPenguin = [
  {
    Species: "Unknown",
    Island: "Biscoe",
    Sex: "FEMALE",
    "Beak Length (mm)": 45.0,
    "Beak Depth (mm)": 15.0,
    "Flipper Length (mm)": 210,
    "Body Mass (g)": 4800
  }
];

const newPrepped = preprocessRecipe.bake(newPenguin); // bake() applies all fitted transformers
const newPrediction = knnModel.predict({
  data: newPrepped.data,
  X: newPrepped.X
});
return {newPenguin,newPrepped,newPrediction};
};

const _10 = (md) => {
return (
md`## Appendix`
)
};

const _8 = async () => {
const ds = await import("https://esm.sh/@tangent.to/ds@0.14.0")
return {ds};
};

export default function define(runtime) {
  const main = runtime.module();
  main.builtin("display", (_) => _);
  main.define("cell 0", ["md"], _0);
  main.define("cell 12", [], _12);
  main.define("penguinsResponse", ["cell 12"], (_) => _.penguinsResponse);
  main.define("penguinsDataRaw", ["cell 12"], (_) => _.penguinsDataRaw);
  main.define("penguinsData", ["cell 12"], (_) => _.penguinsData);
  main.define("cell 15", ["md"], _15);
  main.define("cell 30", [], _30);
  main.define("numericColumns", ["cell 30"], (_) => _.numericColumns);
  main.define("cell 26", ["penguinsData","numericColumns"], _26);
  main.define("penguinsArray", ["cell 26"], (_) => _.penguinsArray);
  main.define("cell 17", ["ds","penguinsArray"], _17);
  main.define("penguinsPCA", ["cell 17"], (_) => _.penguinsPCA);
  main.define("cell 56", ["md"], _56);
  main.define("cell 44", ["penguinsData"], _44);
  main.define("species", ["cell 44"], (_) => _.species);
  main.define("cell 47", ["ds","penguinsArray","species"], _47);
  main.define("penguinsSplit", ["cell 47"], (_) => _.penguinsSplit);
  main.define("cell 50", ["ds","penguinsSplit"], _50);
  main.define("penguinsScaler", ["cell 50"], (_) => _.penguinsScaler);
  main.define("cell 58", ["penguinsScaler","penguinsSplit"], _58);
  main.define("XTrainScaled", ["cell 58"], (_) => _.XTrainScaled);
  main.define("cell 60", ["penguinsScaler","penguinsSplit"], _60);
  main.define("XTestScaled", ["cell 60"], (_) => _.XTestScaled);
  main.define("cell 39", ["ds","XTrainScaled","penguinsSplit"], _39);
  main.define("knnPenguins", ["cell 39"], (_) => _.knnPenguins);
  main.define("cell 41", ["knnPenguins","XTestScaled"], _41);
  main.define("predictions", ["cell 41"], (_) => _.predictions);
  main.define("cell 64", ["md"], _64);
  main.define("cell 66", ["ds","penguinsData","numericColumns"], _66);
  main.define("pcaTable", ["cell 66"], (_) => _.pcaTable);
  main.define("cell 68", ["md"], _68);
  main.define("cell 70", ["ds","penguinsData","numericColumns","display"], _70);
  main.define("tableSplit", ["cell 70"], (_) => _.tableSplit);
  main.define("tableScaler", ["cell 70"], (_) => _.tableScaler);
  main.define("tableTrainScaled", ["cell 70"], (_) => _.tableTrainScaled);
  main.define("tableTestScaled", ["cell 70"], (_) => _.tableTestScaled);
  main.define("tableKnn", ["cell 70"], (_) => _.tableKnn);
  main.define("tablePreds", ["cell 70"], (_) => _.tablePreds);
  main.define("cell 72", ["md"], _72);
  main.define("cell 74", ["ds","penguinsData"], _74);
  main.define("numericFeatures", ["cell 74"], (_) => _.numericFeatures);
  main.define("preprocessRecipe", ["cell 74"], (_) => _.preprocessRecipe);
  main.define("cell 96", ["preprocessRecipe"], _96);
  main.define("penguinsPrepped", ["cell 96"], (_) => _.penguinsPrepped);
  main.define("cell 77", ["ds","penguinsPrepped"], _77);
  main.define("knnModel", ["cell 77"], (_) => _.knnModel);
  main.define("cell 81", ["knnModel","penguinsPrepped"], _81);
  main.define("predictionsRecipe", ["cell 81"], (_) => _.predictionsRecipe);
  main.define("cell 104", ["md"], _104);
  main.define("cell 85", ["penguinsPrepped","predictionsRecipe"], _85);
  main.define("actual", ["cell 85"], (_) => _.actual);
  main.define("correct", ["cell 85"], (_) => _.correct);
  main.define("cell 102", ["md"], _102);
  main.define("cell 92", ["preprocessRecipe","knnModel"], _92);
  main.define("newPenguin", ["cell 92"], (_) => _.newPenguin);
  main.define("newPrepped", ["cell 92"], (_) => _.newPrepped);
  main.define("newPrediction", ["cell 92"], (_) => _.newPrediction);
  main.define("cell 10", ["md"], _10);
  main.define("cell 8", [], _8);
  main.define("ds", ["cell 8"], (_) => _.ds);
  return main;
}
