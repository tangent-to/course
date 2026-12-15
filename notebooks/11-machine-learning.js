// ---
// title: 11 - Machine learning
// id: course-11-machine-learning
// ---

// %% [markdown]
// # Machine learning
//
// By the end of this chapter, you'll be able to:
//
// - plan a modelling project by machine learning
// - define underfitting and overfitting
// - fit and evaluate models with *k* nearest neighbours, decision trees, random forests, neural networks and Gaussian processes
//
// Many problems in science and engineering can be approached by linking one variable to one or more others with a linear, polynomial, sinusoidal, exponential or sigmoidal regression. We still have to make sure that these predefined shapes represent the phenomenon reliably.
//
// When the shape of the response is hard to anticipate, in particular when it isn't linear or when it involves several variables, we can turn to models whose structure isn't controlled by a rigid equation governed by parameters such as a slope or an intercept.
//
// **Machine learning** aims to detect complex structures in data, with mathematics and automated processes, in order to predict future occurrences. This is the role of the oracle. As a set of empirical techniques, machine learning is a special case of **artificial intelligence**, which also includes deterministic mechanisms and sets of logical operations. The first computers to compete at chess, for example, relied on rules of logic: if the black queen is on c3 and the white bishop is on f6 and..., then move the rook to g5 (I'm making this up).
//
// A simple game of artificial intelligence consists of launching a random walk: at each step, move by a random distance in $x$ and in $y$, and draw the step again if it lands in a given box.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';
import * as aq from 'arquero@8.0.3';
import * as Plot from '@observablehq/plot@0.6.19';
import nn from '@tangent.to/nn@0.2.0';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [javascript] #collapse-cell
// A random walk that never enters the box from (0, 0) to (4, 2).
const walkRng = proba.createRng(141);
const step = () => proba.uniform.sample({ low: -1, high: 1 }, walkRng);
const inBox = ([x, y]) => x > 0 && x < 4 && y > 0 && y < 2;
const walk = [[0, 0]];
for (let i = 1; i < 100; i++) {
  const [x, y] = walk[i - 1];
  let next;
  do next = [x + step(), y + step()]; while (inBox(next));
  walk.push(next);
}
Plot.plot({
  aspectRatio: 1,
  grid: true,
  caption: "Little turtle, don't enter the box!",
  marks: [
    Plot.rect([{ x1: 0, x2: 4, y1: 0, y2: 2 }], {
      x1: "x1", x2: "x2", y1: "y1", y2: "y2", fill: "red", fillOpacity: 0.25
    }),
    Plot.line(walk, { x: "0", y: "1", stroke: "steelblue", marker: "arrow" })
  ]
})

// %% [markdown]
// The walk wanders around the box without ever entering it. Both the chess rules and the walk are artificial intelligence, but neither is machine learning. A machine learning approach to chess would rather simulate a great number of games, and extract from them the best moves given the positions of the pieces on the board.
//
// ## Lexicon
//
// Machine learning has its own jargon. Since some terms can be confusing, here are the definitions of the terms I'll use in this chapter.
//
// - **Response.** The variable we want to obtain, also called the *target*. It can be continuous or categorical.
// - **Predictor.** A variable used to predict the response, also called an *input*. Predictors are numbers: categorical predictors must first be encoded as columns of 0 and 1 (see the recipe at the end of this chapter).
// - **Supervised and unsupervised learning.** If you've followed the course so far, you've already used tools from the large family of machine learning. Linear regression, for instance, minimizes the error on the response by optimizing a slope and an intercept. Supervised learning has a target, as linear regression does. Unsupervised learning doesn't: the algorithm is left to detect interesting structures on its own. Think about it... principal component analysis and clustering, covered in Chapters 8 and 9, are unsupervised learning. Redundancy analysis has a response, and so does discriminant analysis, although its response is categorical. Since unsupervised learning was covered (without naming it) in those chapters, this chapter deals only with supervised learning.
// - **Regression and classification.** Regression predicts a continuous response, and classification predicts a categorical one. Some algorithms only do one or the other, and many can do both.
// - **Training data and test data.** We fit, or *train*, the model on the training data. The test data serve to check whether the model can predict responses on which it wasn't trained.
// - **Loss function.** A function that measures the error of a model.
//
// ## The approach
//
// The first task is to explore the data, which we covered in Chapters 3 and 4.
//
// ### Preprocessing
//
// For most machine learning techniques, the scale of the measurements shapes the model. An algorithm based on distances, such as the *k* nearest neighbours, won't measure the same distances between two observations if you change the unit of one variable from metres to kilometres. With the penguins of this chapter, the 5 nearest neighbours identify 74 test penguins out of 100 when the measurements aren't rescaled, and 99 when they are.
//
// ### Training and test
//
// You may know the sports expression "home advantage": athletes perform better on familiar ground. The same goes for models built from data. A model can work very well on the data it was trained on, and very badly on other data. Bad predictions from a model that seemed to behave well can lead to decisions that are taken confidently, yet turn out to be wrong, with serious consequences. This is why, **in predictive mode, the precision and the accuracy of a model must be evaluated on data that weren't used to train it**.
//
// In practice, we split the table in two: a training table and a test table. There's no standard proportion. It depends on how cautious the analysis must be and on the size of the table. Sometimes we split in half, sometimes we keep two thirds, 70% or 75% for training. We rarely keep more than 50% or less than 20% for the test.
//
// If the data are unbalanced (few observations of species $A$, few observations at a pH below 5, or few observations of species $A$ at a pH below 5), a large share of these rare cases could end up in the training table, and some situations would never be tested. Or they could end up in the test table, and the model wouldn't cover them. Split the table at random, but conscientiously.
//
// ### Underfitting and overfitting
//
// A difficulty of modelling from data is telling the structure apart from the noise. When we take structure for noise, we're **underfitting**. When we take noise for structure, we're **overfitting**.
//
// The figure shows 50 points generated from a cubic curve, with random noise. Each panel predicts the points with the average of their *k* nearest neighbours along $x$, a method we'll cover in detail below. With 40 neighbours, the model averages nearly the whole table. With 8 neighbours, it follows the curve. With a single neighbour, it goes through every point, noise included.

// %% [javascript]
const noiseRng = proba.createRng(35473);
const noise = () => proba.normal.sample({ mu: 10, sigma: 80 }, noiseRng);
const curve = Array.from({ length: 50 }, (_, i) => {
  const x = (i * 20) / 49;
  return { x, y: 500 + 0.4 * (x - 10) ** 3 + noise() };
});
const fits = [
  { k: 40, label: "Underfitting (40 neighbours)" },
  { k: 8, label: "Good fit (8 neighbours)" },
  { k: 1, label: "Overfitting (1 neighbour)" }
].flatMap(({ k, label }) => {
  const model = new ds.ml.KNNRegressor({ k })
    .fit(curve.map((d) => [d.x]), curve.map((d) => d.y));
  const grid = Array.from({ length: 201 }, (_, i) => i * 0.1);
  const predicted = model.predict(grid.map((x) => [x]));
  return grid.map((x, i) => ({ label, x, y: predicted[i] }));
});
Plot.plot({
  height: 260,
  fx: { label: null, domain: [...new Set(fits.map((d) => d.label))] },
  marks: [
    Plot.dot(curve, { x: "x", y: "y", fill: "#46c19a", r: 2 }),
    Plot.line(fits, { x: "x", y: "y", fx: "label", stroke: "#b94a73" })
  ]
})

// %% [markdown]
// With a single predictor, the figure is enough to diagnose the problem. A model with several inputs is hard to inspect this way. We detect a poor fit when the accuracy of the model drops sharply on the test data. One way to limit it is cross-validation.
//
// ### Cross-validation
//
// Often confused with splitting the table into training and test, cross-validation trains the model on random subsets of the training data. The most widely used technique is *k*-fold: we split the training table at random into *k* tables, called folds. At each step, we fit the model on all the folds but one, then validate it on the fold left out. The performance of the model is judged on these validations.
//
// ### Choosing the algorithm
//
// With hundreds of learning algorithms on offer, choosing the right one (or the right ones) isn't easy. The choice depends on the strengths and weaknesses of each algorithm, on your experience, on the literature, on the experience of your colleagues, and so on. Unless you're particularly gifted, you won't master the mathematics of each of them. A reasonable approach is to test several models, keep the ones that seem most relevant, and then study the mathematics of the ones you kept, if you haven't already.
//
// ### Deployment
//
// Once the model is chosen, it can be put to use: on new data, in a spreadsheet, or in a web application. We'll see at the end of the chapter how a network trained in Python can be published as a web page.
//
// > **In summary**
// >
// > 1. Explore the data
// > 2. Select algorithms
// > 3. Preprocess the data
// > 4. Create a training set and a test set
// > 5. Fit the models on the training data, with cross-validation
// > 6. Test the model
// > 7. Deploy the model
//
// In R, packages such as `caret` and `tidymodels` give hundreds of algorithms a common interface, as `scikit-learn` does in Python. In this course, `tangent/ds` plays this role: every model is created with its options, trained with `fit` and used with `predict`.
//
// ## The *k* nearest neighbours
//
// The idea behind the *k* nearest neighbours (KNN) is that an object resembles what lies in its neighbourhood. The method looks for the *k* points closest to the observation to predict, *k* being a whole number to optimize. In a regression, the prediction is the mean of the responses of these *k* neighbours. In a classification, the observation takes the most frequent category among its *k* neighbours.
//
// The algorithm is simple to understand, and its traps are easy to avoid. The main one is the scale. Imagine looking for the closest points in a system of coordinates where $x$ is in metres and $y$ in centimetres: the algorithm doesn't care about the units you use, and a centimetre counts as much as a metre. Standardizing the variables to a mean of zero and a standard deviation of 1 is the usual remedy.
//
// ### Application: the species of the penguins
//
// Let's classify the penguins by species according to their measurements. We'll use four measurements, and keep 70% of the penguins for training and 30% for test. The option `seed` makes sure that the split is the same every time the code runs, for reproducibility.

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
const penguinSets = ds.ml.validation.trainTestSplit(
  { data: penguins, X: measures, y: "Species" },
  { ratio: 0.7, shuffle: true, seed: 42 }
);
const train = penguinSets.train.data;
const test = penguinSets.test.data;
({ train: train.length, test: test.length })

// %% [markdown]
// We have 233 penguins for training and 100 for test. Before using any measurement, let's set a reference: if we had to give every penguin the same name, we'd choose the species with the most representatives in the training set.

// %% [javascript]
Object.entries(Object.groupBy(train, (d) => d.Species)).map(([species, group]) => [species, group.length])

// %% [markdown]
// The training set holds 98 Adélies, 85 Gentoos and 50 Chinstraps. Always answering Adélie would be right 98 times out of 233, or 42%. A model has to do better than that.
//
// The measurements must be standardized, but if I capture a new penguin, I'll need the means and standard deviations of the training data to convert its measurements to the same scale. A `Pipeline` takes care of it: it chains the standardization and the classifier, and computes the means and standard deviations on the data it's fitted on, and on those only. The function `accuracy` returns the share of penguins correctly identified.

// %% [javascript]
const neighbours = (settings) =>
  new ds.ml.Pipeline([
    new ds.ml.preprocessing.StandardScaler(),
    new ds.ml.KNNClassifier(settings)
  ]);
const fitNeighbours = (X, y, settings = { k: 5 }) =>
  neighbours(settings).fit(X, y);
const accuracy = (model, X, y) => ds.ml.metrics.accuracy(y, model.predict(X));

// %% [markdown]
// How do we choose the number of neighbours, and the way they vote? One way is to build a grid of settings, and to evaluate each combination by cross-validation with 5 folds. We'll try seven values of $k$. Each neighbour can have one vote (`uniform`), or the nearer neighbours can weigh more (`distance`).

// %% [javascript]
const trainTable = { data: train, X: measures, y: "Species" };
const folds = { k: 5, shuffle: true, seed: 1, verbose: false };
const search = ds.ml.tuning.GridSearchCV(
  fitNeighbours, accuracy, trainTable, null,
  { k: [1, 3, 5, 10, 20, 40, 80], weights: ["uniform", "distance"] },
  folds
);
Plot.plot({
  grid: true,
  color: { legend: true },
  x: { type: "log", label: "Number of neighbours (k)" },
  y: { label: "Mean accuracy in cross-validation" },
  marks: [
    Plot.line(
      search.results.map((d) => ({ ...d.params, accuracy: d.meanScore })),
      { x: "k", y: "accuracy", stroke: "weights", marker: "circle" }
    )
  ]
})

// %% [markdown]
// From 1 to 20 neighbours, the accuracy stays between 0.979 and 0.987, a difference of about two penguins out of 233. Beyond 20 neighbours, it drops, down to 0.875 with 80 neighbours voting equally. Only 50 Chinstraps are in the training set, and about a fifth of them are set aside in each fold: a neighbourhood of 80 penguins drowns them among the other species. That's underfitting. Weighting the nearer neighbours brings the accuracy back up to 0.957.
//
// The search keeps the best combination, 3 neighbours voting equally, and fits it on the 233 training penguins. Let's now predict the species of the 100 test penguins.

// %% [javascript]
const testTruth = test.map((d) => d.Species);
const testGuess = search.bestModel.predict(
  test.map((d) => measures.map((name) => d[name]))
);
testGuess.filter((species, i) => species === testTruth[i]).length

// %% [markdown]
// The model identifies 99 of the 100 test penguins correctly. A contingency table, called a **confusion matrix**, shows which species were confused. Each row is the observed species and each column the predicted species. The correct predictions lie on the diagonal.

// %% [javascript]
const speciesNames = ["Adelie", "Chinstrap", "Gentoo"];
Plot.plot({
  marginLeft: 80,
  x: { label: "Predicted species", domain: speciesNames },
  y: { label: "Observed species", domain: speciesNames },
  color: { scheme: "blues" },
  marks: [
    Plot.cell(
      speciesNames.flatMap((observed) => speciesNames.map((predicted) => ({
        observed,
        predicted,
        count: testTruth.filter((t, i) => t === observed && testGuess[i] === predicted).length
      }))),
      { x: "predicted", y: "observed", fill: "count", inset: 1 }
    ),
    Plot.text(
      speciesNames.flatMap((observed) => speciesNames.map((predicted) => ({
        observed,
        predicted,
        count: testTruth.filter((t, i) => t === observed && testGuess[i] === predicted).length
      }))),
      { x: "predicted", y: "observed", text: "count" }
    )
  ]
})

// %% [markdown]
// Of the 18 Chinstraps, 17 are well classified and one was taken for an Adélie. The 48 Adélies and the 34 Gentoos are all well classified. That's rarely the case in real situations.
//
// ## Decision trees
//
// A decision tree is a hierarchical collection of decisions, most often binary. Each branching is a true-or-false test on a variable. The response, a category or a number, is found at the end of the last branch. The sequence of decisions is organized so that the response is as accurate as possible. Trees have the advantage of fitting in a simple diagram, which you can print.
//
// The cell below fits a classification tree on the training penguins, with at most two successive questions (`maxDepth: 2`), and prints it.

// %% [javascript]
const smallTree = new ds.ml.DecisionTreeClassifier({ maxDepth: 2 })
  .fit({ data: train, X: measures, y: "Species" });
smallTree
  .exportText()
  .replace(/X\[(\d)\]/g, (_, j) => measures[j])
  .replace(/class: (\d)/g, (_, j) => speciesNames[j])

// %% [markdown]
// The first question concerns the flipper. Of the 233 penguins, the 91 with flippers longer than 206 mm go right, where a second question on the beak depth separates 85 Gentoos (beaks of 17.65 mm or less) from 6 penguins classified as Chinstraps. On the left, the 142 penguins with shorter flippers are split by the beak length: 97 are classified as Adélies (43.35 mm or less) and 45 as Chinstraps. These two questions identify 97 of the 100 test penguins correctly.
//
// With only two predictors, we can draw the decisions of a tree as regions in a plane. The figure shows the regions of a tree of depth 3 fitted on the length and the depth of the beak only, with the training penguins on top.

// %% [javascript]
const beakTree = new ds.ml.DecisionTreeClassifier({ maxDepth: 3 }).fit({
  data: train, X: ["Beak Length (mm)", "Beak Depth (mm)"], y: "Species"
});
const plane = Array.from({ length: 71 }, (_, i) => 32 + i * 0.4).flatMap((length) =>
  Array.from({ length: 57 }, (_, j) => 13 + j * 0.15).map((depth) => ({
    "Beak Length (mm)": length, "Beak Depth (mm)": depth
  }))
);
const regions = beakTree.predict({ data: plane });
Plot.plot({
  grid: true,
  color: { legend: true, domain: speciesNames },
  x: { label: "Beak length (mm)" },
  y: { label: "Beak depth (mm)" },
  marks: [
    Plot.dot(plane, {
      x: "Beak Length (mm)", y: "Beak Depth (mm)",
      fill: (d, i) => regions[i], r: 1.5, fillOpacity: 0.2, symbol: "square"
    }),
    Plot.dot(train, {
      x: "Beak Length (mm)", y: "Beak Depth (mm)",
      fill: "Species", stroke: "white", r: 3
    })
  ]
})

// %% [markdown]
// The tree cuts the plane into rectangles, since each question compares one variable with a threshold. With these two measurements only, the tree identifies 92 of the 100 test penguins correctly, against 97 with the four measurements.
//
// Trees are mainly controlled by their maximum depth, which can lead to overfitting if it's too large. Let's see it with a regression.
//
// ### Application: the price of diamonds
//
// The table `diamonds`, from the R package `ggplot2`, gives the price in dollars of 53,940 diamonds, with their characteristics.

// %% [javascript]
const diamondsUrl =
  "https://raw.githubusercontent.com/tidyverse/ggplot2/" +
  "e594b49fdd5e4d95bf1031edaf6c7ccfc0cdedb0/data-raw/diamonds.csv";
const csv = await fetch(diamondsUrl).then((response) => response.text());
const allDiamonds = aq.fromCSV(csv).objects();
({ rows: allDiamonds.length, first: allDiamonds[0] })

// %% [markdown]
// The first diamond weighs 0.23 carat and costs 326 dollars. Its cut is graded `Ideal`, its colour `E` and its clarity `SI2`. The columns `depth` and `table` describe its proportions, and `x`, `y` and `z` give its dimensions in millimetres.
//
// The cut, the colour and the clarity are ordered grades. Let's replace each grade by its rank, from the worst to the best: for the cut, 0 for `Fair` up to 4 for `Ideal`. A tree can then split the diamonds into those graded `Good` or lower and the others, without assuming that the price difference between two successive grades is constant. To keep the calculations short, we'll draw a sample of 3,000 diamonds.

// %% [javascript]
const grades = {
  cut: ["Fair", "Good", "Very Good", "Premium", "Ideal"],
  color: ["J", "I", "H", "G", "F", "E", "D"],
  clarity: ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"]
};
const rank = (name, d) => grades[name].indexOf(d[name]);
const diamondRng = proba.createRng(9);
const draw = diamondRng.shuffle(Array.from({ length: allDiamonds.length }, (_, i) => i));
const diamonds = draw.slice(0, 3000).map((i) => allDiamonds[i]).map((d) => ({
  price: d.price,
  carat: d.carat,
  cut: rank("cut", d),
  color: rank("color", d),
  clarity: rank("clarity", d),
  depth: d.depth,
  table: d.table
}));
const features = ["carat", "cut", "color", "clarity", "depth", "table"];
const diamondSets = ds.ml.validation.trainTestSplit(
  { data: diamonds, X: features, y: "price" },
  { ratio: 0.7, shuffle: true, seed: 42 }
);
const trainDiamonds = diamondSets.train.data;
const testDiamonds = diamondSets.test.data;
const meanPrice = ds.core.math.mean(trainDiamonds.map((d) => d.price));
({
  train: trainDiamonds.length,
  test: testDiamonds.length,
  meanPrice,
  baselineError: ds.core.math.mean(trainDiamonds.map((d) => Math.abs(d.price - meanPrice)))
})

// %% [markdown]
// The 2,100 training diamonds cost 3,779 dollars on average, and 900 diamonds are set aside for the test. We measure the error by the **mean absolute error**, the average distance between the predicted and the true price. Predicting the mean price for every training diamond gives a mean absolute error of 2,917 dollars: that's our reference.
//
// A regression tree divides the diamonds into two groups, for example by weight, and predicts the mean price of each group. It chooses the variable and the threshold that reduce the scatter of the prices the most, then repeats in each group. The cell below fits trees of depths 1 to 20, and calculates for each depth the mean absolute error on the training diamonds and in cross-validation.

// %% [javascript]
const depths = [1, 2, 4, 6, 8, 10, 20];
const fitTree = (X, y, settings) =>
  new ds.ml.DecisionTreeRegressor(settings).fit(X, y);
const minusError = (model, X, y) => -ds.ml.metrics.mae(y, model.predict(X));
const errorOn = (model, rows) =>
  ds.ml.metrics.mae(rows.map((d) => d.price), model.predict({ data: rows }));
const diamondTable = { data: trainDiamonds, X: features, y: "price" };
const depthSearch = ds.ml.tuning.GridSearchCV(
  fitTree, minusError, diamondTable, null, { maxDepth: depths }, folds
);
const depthErrors = depths.flatMap((maxDepth, i) => [
  {
    maxDepth, set: "training",
    error: errorOn(fitTree(diamondTable, null, { maxDepth }), trainDiamonds)
  },
  { maxDepth, set: "cross-validation", error: -depthSearch.results[i].meanScore }
]);
Plot.plot({
  grid: true,
  color: { legend: true },
  x: { label: "Maximum depth of the tree" },
  y: { label: "Mean absolute error ($)" },
  marks: [
    Plot.line(depthErrors, { x: "maxDepth", y: "error", stroke: "set", marker: "circle" })
  ]
})

// %% [markdown]
// On the training diamonds, the error keeps falling as the tree deepens: 1,666 dollars with a single question, 605 at depth 4, 143 at depth 10, and less than a dollar at depth 20, where the leaves are small enough to recite the price of each diamond. In cross-validation, the error falls to 474 dollars at depth 8, then rises again: 486 at depth 10 and 504 at depth 20.
//
// The gap between the two curves is overfitting. Beyond depth 8, the additional questions memorize the training diamonds instead of learning what makes a diamond expensive.
//
// ### Random forests
//
// A collection of trees becomes a forest. Random forests are built from many trees, each fitted on data drawn at random with replacement, a procedure called *bagging*. Let's go step by step. From the $n$ training observations, draw $n$ new observations at random, *with replacement*: the new table will probably contain identical rows. Fit a tree on this random table. Draw again, fit another tree, and again, say 30 times: we get a forest of 30 trees. For a new observation, the forest gives 30 predictions, which we average for a number, or of which we take the most frequent category for a classification.
//
// Our forest has 30 trees with a maximum depth of 20, and each split considers 4 predictors drawn at random among the 6. Let's evaluate it by cross-validation.

// %% [javascript]
const forest = () =>
  new ds.ml.RandomForestRegressor({
    nEstimators: 30, maxDepth: 20, maxFeatures: 4, seed: 1
  });
const forestValidation = ds.ml.validation.crossValidate(
  (X, y) => forest().fit(X, y), minusError, diamondTable, folds
);
-forestValidation.meanScore

// %% [markdown]
// The mean absolute error in cross-validation is about 381 dollars, against 474 for the best single tree: the errors of the deep trees partly cancel out when they're averaged. Let's keep the forest, fit it on the 2,100 training diamonds, and test it on the 900 others.

// %% [javascript]
const finalForest = forest()
  .fit({ data: trainDiamonds, X: features, y: "price" });
const testPredicted = finalForest.predict({ data: testDiamonds });
({
  forestError: errorOn(finalForest, testDiamonds),
  baselineError: ds.core.math.mean(testDiamonds.map((d) => Math.abs(d.price - meanPrice))),
  medianPrice: ds.core.math.median(testDiamonds.map((d) => d.price))
})

// %% [markdown]
// On the test diamonds, the forest has a mean absolute error of about 365 dollars, against 3,008 dollars for the reference. The figure compares the predicted price with the observed price of the 900 test diamonds. A perfect prediction would put every point on the diagonal.

// %% [javascript]
Plot.plot({
  grid: true,
  x: { type: "log", label: "Observed price ($)" },
  y: { type: "log", label: "Predicted price ($)" },
  marks: [
    Plot.line([[300, 300], [19000, 19000]], { stroke: "#999" }),
    Plot.dot(testDiamonds, {
      x: "price", y: (d, i) => testPredicted[i], r: 1.5, fillOpacity: 0.5, fill: "currentColor"
    })
  ]
})

// %% [markdown]
// The points follow the diagonal over the whole range of prices, from 373 to 18,710 dollars. On a logarithmic scale, the same distance from the diagonal means the same relative error. For 90% of the test diamonds, the prediction is within 20% of the price. The relative error is largest for the cheapest diamonds: the median error is 12% of the price below 1,000 dollars, against 6 to 7% above.
//
// The forest can also say how much each variable contributed to its splits. The importances add up to 1.

// %% [javascript]
Plot.plot({
  marginLeft: 60,
  x: { label: "Importance", grid: true },
  y: { label: null },
  marks: [
    Plot.barX(
      features.map((name, i) => ({
        column: name, importance: finalForest.featureImportances[i]
      })),
      { x: "importance", y: "column", sort: { y: "-x" } }
    )
  ]
})

// %% [markdown]
// The weight in carats has an importance of 0.96. The notion of importance varies from one model to another, and remains poorly documented: examine its ins and outs before interpreting it too much. Here, it describes what this forest used, not what makes a diamond expensive. Among diamonds of about one carat, the weight would hardly vary, and the other variables would matter much more.
//
// > 😱 **Watch out: data leakage.** The price per carat would predict the price of a diamond perfectly, multiplied by its weight. But to calculate it, we'd need the price we're trying to predict. Information from the response that slips into the predictors, or test data used to choose the model, make a model look better than it is.
//
// ## Neural networks
//
// The term *neural network* is a metaphor tied to the way we pictured the human brain when the technique was developed, in the 1950s. A neural network comprises a series of input boxes linked to functions that successively transform and carry the information up to the output of one or several responses. There are several forms of neural networks, and the simplest is the *multilayer perceptron*.
//
// Between the first layer (the predictors) and the last layer (the responses), we find *hidden layers*. Each neuron is linked to all the neurons of the next layer. The links are weights, which can take any real value. At each neuron after the first layer, we add up the outputs of the previous neurons multiplied by their weights, and we can add a *bias*, a real number. The neuron is a function, often very simple, which transforms this sum. The most widely used is probably the ReLU function, for *rectified linear unit*, which passes the number on to the next layer if it's positive, and a zero otherwise.
//
// Learning consists of optimizing the weights of each link and the bias of each neuron. With specialized software, networks of hundreds of neurons organized in hundreds of layers can capture complex patterns in data sets. You may have heard of *deep learning*: it's simply a modernized name for neural networks, which insists on the presence of many layers of neurons. It's a fashionable term.
//
// ### A network trained in Python, used in JavaScript
//
// Neural networks are often trained in Python, with a library such as PyTorch. Once the weights and the biases are estimated, the network is nothing more than a sequence of calculations: we can reproduce it elsewhere, for instance in a web page with `tangent/nn`, without running Python on a server. That's the deployment step of our approach.
//
// The script `scripts/train-penguins-torch.py` trained a network on the penguins in PyTorch. It keeps every third penguin for the test, starting at row 0, which gives 222 penguins for training and 111 for test. The test set therefore differs from the one we used for the nearest neighbours. The script saved in `data/penguins-torch.json` the weights, the order of the measurements and of the species, and the means and standard deviations used to standardize the training data. Under `check`, it also saved the probabilities that PyTorch calculated for the three test penguins whose species was least certain: we'll use them to check our calculations.

// %% [javascript]
const torchUrl =
  "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data/penguins-torch.json";
const torchExport = await fetch(torchUrl).then((response) => response.json());
({
  classes: torchExport.classes,
  testAccuracy: torchExport.testAccuracy,
  layers: Object.entries(torchExport.weights).map(([name, values]) => ({
    name,
    rows: values.length,
    columns: Array.isArray(values[0]) ? values[0].length : 1
  }))
})

// %% [markdown]
// The network has one hidden layer of 8 ReLU neurons, each receiving the 4 standardized measurements: a matrix of 8 rows by 4 weights, and 8 biases. A second layer combines the 8 outputs into 3 scores, one per species, which the *softmax* function turns into three probabilities that add up to 1. In PyTorch, it identified 99.1% of the test penguins correctly.
//
// PyTorch stores the 4 weights of the first neuron in the first row of the matrix, whereas `nn` stores them in the first column. We therefore transpose the matrices of weights. Let's build a network with the same layers in `nn`, replace its initial weights with those from PyTorch, and load it with `nn.fromJSON`.

// %% [javascript]
const transpose = (rows) => rows[0].map((_, j) => rows.map((row) => row[j]));
const shell = nn.sequential(
  [nn.input(4), nn.dense(8, { activation: "relu" }), nn.dense(3)],
  { loss: "crossEntropy" }
);
const saved = JSON.parse(JSON.stringify(shell));
const w = torchExport.weights;
saved.params["dense_1/W"].data = transpose(w["0.weight"]).flat();
saved.params["dense_1/b"].data = w["0.bias"];
saved.params["dense_2/W"].data = transpose(w["2.weight"]).flat();
saved.params["dense_2/b"].data = w["2.bias"];
const ported = nn.fromJSON(saved);
Object.entries(saved.params).map(([name, p]) => ({ name, shape: p.shape }))

// %% [markdown]
// The first matrix now has 4 rows and 8 columns, the second 8 rows and 3 columns. With the biases, that's $4 \times 8 + 8 + 8 \times 3 + 3 = 67$ numbers: the whole trained network.
//
// The measurements must be presented in the same order, and standardized with the means and standard deviations from Python. For each of the three penguins under `check`, `largestGap` gives the largest difference between the probabilities calculated in the two languages.

// %% [javascript]
const { means, sds } = torchExport;
const rescale = (d) =>
  measures.map((name, j) => (d[name] - means[j]) / sds[j]);
torchExport.check.map(({ row, probabilities }) => {
  const mine = ported.predict([rescale(penguins[row])])[0];
  return {
    row,
    species: penguins[row].Species,
    probabilities: mine,
    largestGap: ds.core.math.max(mine.map((p, k) => Math.abs(p - probabilities[k])))
  };
})

// %% [markdown]
// The differences are smaller than $10^{-16}$. Row 210 shows the difference between checking a program and evaluating a prediction: both programs give this Chinstrap a probability of 0.69 of being an Adélie and 0.31 of being a Chinstrap. The calculation agrees with PyTorch, although the prediction is wrong. Let's apply the network to the 111 test penguins.

// %% [javascript]
const portTest = penguins.filter((d, i) => i % 3 === 0);
const portGuess = ported.predict(portTest.map(rescale));
const portSpecies = portGuess.map((p) => torchExport.classes[p.indexOf(Math.max(...p))]);
portSpecies.filter((species, i) => species === portTest[i].Species).length

// %% [markdown]
// The network identifies 110 of the 111 penguins, 99.1%, as in Python.
//
// To publish this model, you can serve the JavaScript and the JSON file from a static website, free of charge. The measurements of the visitor stay on their computer. On the other hand, anyone can read the weights of the network, which rules out this approach when the weights must remain confidential.
//
// Specialized types of neural networks exist, which I present without going into details. **Convolutional networks** are mostly used to recognize images: their neurons scan the pixels around each pixel. **Recurrent networks** predict time series, where the response at time $t$ depends on the response at time $t-1$. **Probabilistic networks** give a distribution of the response rather than a single value. `tangent/nn` covers dense, recurrent and one-dimensional convolutional networks.
//
// > **To go further.** In an hour divided into [four videos](https://www.youtube.com/playlist?list=PLZHQObOWTQDNU6R1_67000Dx_ZCJB-3pi), Grant Sanderson explains neural networks intuitively.
//
// ## Gaussian processes
//
// The outputs of the *k* nearest neighbours, of the trees and forests and of the neural networks are, classically, numbers or categories. When the credibility of the response matters, it becomes useful for the output to be probabilistic: predictions then take the form of probability distributions. **Gaussian processes** draw on Bayesian statistics to make such predictions. They can be used for classification, but their workings are best explained intuitively with a regression.
//
// ### An intuitive approach
//
// [John Cunningham](http://stat.columbia.edu/~cunningham/) developed an intuitive approach to Gaussian processes, which starts from the need for a non-linear regression. Take a predictive variable $x$, the hour, and a response $y$, the heart rate of a person in beats per minute (bpm), measured at 7:00, 8:00, 10:00, 14:00 and 17:00.
//
// Asking a question with a Gaussian process means asking which values are credible outside the observations, for instance at 12:00 and at 16:00. More generally: which functions could have generated the responses from a structure in the predictors?
//
// Normal distributions, which we'll call *Gaussian* in this section, help answer that question. A Gaussian distribution of the heart rate at 7:00 could be written
//
// $$ bpm_7 \sim \mathcal{N} \left( 65, 5\right) $$
//
// We could assume that the heart rate at 8:00 is correlated with the one at 7:00. Together, the two Gaussian distributions form a binormal distribution, with two means and a *variance-covariance* matrix instead of two independent variances:
//
// $$
// \binom{bpm_7}{bpm_8} \sim \mathcal{N}
// \Bigg(
// \binom{65}{75},
// \left[ {\begin{array}{cc}
// 10 & 6 \\
// 6 & 15 \\
// \end{array} } \right]
// \Bigg)
// $$
//
// The diagonal holds the variances of the two variables, and the covariances off the diagonal describe the link between them. We can ask: given that the heart rate at 7:00 is 68, what's the distribution of the heart rate at 8:00? Whatever the angle at which we slice a Gaussian distribution, the result is also Gaussian. Fixing the values of some variables is called *conditioning* the distribution.
//
// We can extend this reasoning to many dimensions, one per hour, or per half-hour. To avoid writing the variance-covariance matrix by hand, we generate it with a function. The *radial basis function* makes the covariance between two times decrease with the distance between them:
//
// $$
// K_{RBF} \left( x_i, x_j \right) = \sigma^2 \exp \left( -\frac{\left( x_i - x_j \right)^2}{2 l^2}  \right)
// $$
//
// $\sigma$ sets the height of the variations and $l$ their length. We should indeed expect a stronger correlation between the heart rates at 10:00 and 11:00 than between those at 7:00 and 17:00. Conditioning on the observed times then gives a distribution at every other time. **When we generalize this procedure to an infinite number of dimensions, we obtain a *Gaussian process*.** The kernel plays the role of an *a priori*, and the process conditioned on the data becomes a probabilistic *a posteriori*.
//
// ### A Gaussian process with `ds`
//
// No need to program all this yourself. The cell below fits a Gaussian process with a radial basis kernel on the five measurements, for two lengths $l$, 1 hour and 3 hours. It predicts the heart rate every 15 minutes from 6:00 to 18:00, with a 95% band.

// %% [javascript]
const hours = [7, 8, 10, 14, 17];
const bpm = [61, 74, 69, 67, 78];
const timeline = Array.from({ length: 49 }, (_, i) => 6 + i * 0.25);
const bands = [1, 3].flatMap((lengthScale) => {
  const gp = new ds.ml.GaussianProcessRegressor({
    kernel: "rbf", lengthScale, variance: 1, normalizeY: true
  }).fit(hours.map((h) => [h]), bpm);
  const { mean, std } = gp.predict(timeline.map((h) => [h]), { returnStd: true });
  return timeline.map((hour, i) => ({
    length: `l = ${lengthScale} h`,
    hour,
    mean: mean[i],
    low: mean[i] - 1.96 * std[i],
    high: mean[i] + 1.96 * std[i]
  }));
});
Plot.plot({
  height: 280,
  grid: true,
  fx: { label: null },
  x: { label: "Hour" },
  y: { label: "Heart rate (bpm)" },
  marks: [
    Plot.areaY(bands, { x: "hour", y1: "low", y2: "high", fx: "length", fillOpacity: 0.2 }),
    Plot.line(bands, { x: "hour", y: "mean", fx: "length" }),
    Plot.dot(hours.map((hour, i) => ({ hour, bpm: bpm[i] })), { x: "hour", y: "bpm", fill: "red" })
  ]
})

// %% [markdown]
// With $l$ = 1 h, the curve goes through the five measurements, where the band vanishes. Between them, it returns towards the mean of the measurements and the band widens: at noon, two hours from any measurement, the prediction is 69 bpm, give or take 11. As we should expect, the regression is precise at the measurements and imprecise where they're sparse.
//
// With $l$ = 3 h, the kernel imposes long waves. The curve plunges to 55 bpm at noon, below every measurement, with a band of only 1.4 bpm on each side. The kernel is an *a priori*, and this one claims a certainty that five measurements can't support. Choosing the kernel and its length is your decision. `ds` can also estimate them from the data (option `optimize`), but with five measurements it finds a length of 0.17 h, and a curve that stays flat at the mean between the measurements.

// %% [markdown]
// ## Three ways to call `ds`
//
// The functions of `ds` accept data in three forms, each designed for different uses and preferences.
//
// 1. **Array API.** Pure numeric arrays, inspired by NumPy and SciPy.
// 2. **Table API.** Tables with column names, inspired by R and pandas.
// 3. **Recipe API.** Chainable preprocessing workflows, with full inspection.
//
// All three are available across the package, and this chapter has already mixed the first two. Let's compare them on the same problem, the species of the penguins with 5 neighbours, and the same split, 70% for training and 30% for test.
//
// ### Array API
//
// The array API works with pure numeric matrices, arrays of arrays. It's the most direct approach for users familiar with NumPy, MATLAB or scikit-learn. It's fed with arrays, and it returns arrays. You might prefer it when
//
// - you already have numeric data in array format,
// - you want minimal abstraction and maximum performance,
// - you want to remove missing values yourself,
// - you're translating code from Python, NumPy or scikit-learn, or
// - you don't need column names.
//
// The cell below builds the matrix `X` of the four measurements and the array `y` of the species, sets 30% of the penguins aside to test the method, rescales the measurements, and counts the test penguins classified correctly.

// %% [javascript]
const X = penguins.map((d) => measures.map((column) => d[column]));
const y = penguins.map((d) => d.Species);
const options = { ratio: 0.7, shuffle: true, seed: 42 };
const split = ds.ml.validation.trainTestSplit(X, y, options);
const scaler = new ds.ml.preprocessing.StandardScaler().fit(split.XTrain);
const knn = new ds.ml.KNNClassifier({ k: 5 })
  .fit(scaler.transform(split.XTrain), split.yTrain);
const predicted = knn.predict(scaler.transform(split.XTest));
({
  train: split.XTrain.length,
  test: split.XTest.length,
  correct: predicted.filter((species, i) => species === split.yTest[i]).length
})

// %% [markdown]
// The method learns from 233 penguins and classifies 99 of the 100 test penguins correctly.
//
// The rescaling matters. The method compares penguins by distance, and the body mass, in grams, varies by thousands, while the depth of the beak, in millimetres, varies by a few units. The cell below repeats the classification without rescaling.

// %% [javascript]
const unscaled = new ds.ml.KNNClassifier({ k: 5 }).fit(split.XTrain, split.yTrain);
unscaled.predict(split.XTest).filter((species, i) => species === split.yTest[i]).length

// %% [markdown]
// Without rescaling, 74 penguins are classified correctly. The mass decides the distances almost alone.
//
// With arrays, nothing says that the fourth number is the mass, or that row 12 of `X` goes with element 12 of `y`. If the columns get mixed up, no error appears.
//
// ### Table API
//
// The table API works with structured data, arrays of objects, and column names. It keeps the column names and handles missing values. It was designed for cases where
//
// - your data are already in table format (csv, json, database),
// - you want to keep column names,
// - you need automatic handling of mixed types of data,
// - you prefer longer but declarative, self-documenting code, or
// - you're familiar with tidy approaches in R, pandas or SQL.
//
// The cell below does the same analysis, naming the columns at each step.

// %% [javascript]
const tableSplit = ds.ml.validation.trainTestSplit(
  { data: penguins, X: measures, y: "Species" }, options
);
const tableScaler = new ds.ml.preprocessing.StandardScaler()
  .fit({ data: tableSplit.train.data, columns: measures });
const rescaleRows = (rows) =>
  tableScaler.transform({ data: rows, columns: measures }).data;
const trainRows = rescaleRows(tableSplit.train.data);
const testRows = rescaleRows(tableSplit.test.data);
const tableKnn = new ds.ml.KNNClassifier({ k: 5 })
  .fit({ data: trainRows, X: measures, y: "Species" });
const tablePredicted = tableKnn.predict({ data: testRows, X: measures });
tablePredicted.filter((species, i) => species === testRows[i].Species).length

// %% [markdown]
// The same 99 penguins out of 100 are classified correctly, because the two forms run the same calculation. The table form takes more lines, but each line names the columns it uses.
//
// ### Recipe API
//
// The recipe API describes the preparation of the data as a chain of steps, in the spirit of the `recipes` package of R. Use it when
//
// - your preparation has several steps,
// - you want to inspect the intermediate results,
// - you need to apply the same preparation to new data, or
// - you prefer verbose but readable, self-documenting workflows.
//
// The recipe below adds the island and the sex. These columns hold words, and a distance needs numbers, so the step `oneHot` replaces each of them by columns of 0 and 1. `prep()` carries out the steps and returns results you can inspect.

// %% [javascript]
const recipe = ds.ml
  .recipe({ data: penguins, X: [...measures, "Island", "Sex"], y: "Species" })
  .oneHot(["Island", "Sex"], { dropFirst: true })
  .scale(measures)
  .split(options);
const prepared = recipe.prep();
prepared.train.data[0]

// %% [markdown]
// The first training penguin is a female Chinstrap from Dream Island. Its four measurements are rescaled, and three columns of 0 and 1 replace the island and the sex, `Island_Torgersen`, `Island_Biscoe` and `Sex_MALE`. All three are 0, so this penguin is a female from the third island, Dream.
//
// The recipe learned the means and standard deviations from the training rows only, even though `.split` comes last in the chain. Let's fit the method on the prepared rows.

// %% [javascript]
const { train: recipeTrain, test: recipeTest } = prepared;
const recipeKnn = new ds.ml.KNNClassifier({ k: 5 })
  .fit({ data: recipeTrain.data, X: recipeTrain.X, y: recipeTrain.y });
const recipePredicted = recipeKnn.predict({ data: recipeTest.data, X: recipeTest.X });
recipePredicted.filter((species, i) => species === recipeTest.data[i].Species).length

// %% [markdown]
// With the island and the sex, 98 penguins are classified correctly, one fewer than with the four measurements alone. More columns don't guarantee a better model.
//
// A recipe keeps what it learned. `bake()` applies the same preparation to new data, here a female from Biscoe Island whose measurements we know.

// %% [javascript]
const newPenguin = {
  Island: "Biscoe",
  Sex: "FEMALE",
  "Beak Length (mm)": 45,
  "Beak Depth (mm)": 15,
  "Flipper Length (mm)": 210,
  "Body Mass (g)": 4800
};
const baked = recipe.bake([newPenguin]);
recipeKnn.predict({ data: baked.data, X: baked.X })

// %% [markdown]
// The method classifies her as a Gentoo. The recipe rescaled her measurements with the means and standard deviations of the training penguins, without any extra line of code.

// %% [markdown]
// ## Exercises
//
// 1. A classifier makes errors on 2% of its training observations and 19% of its test observations. Suggest two explanations, and a way to investigate each.
// 2. A fraud detector classifies 99.2% of the transactions correctly. Only 0.5% of the transactions are fraudulent. Calculate the accuracy of a rule that accepts every transaction. Which entries of the confusion matrix would you ask for?
// 3. Fit the Gaussian process on the heart rate with other lengths $l$, and predict the heart rate at 22:00. What do you observe? Why?
// 4. Give the JavaScript network the four measurements in their original units, without standardizing them. Count the correct identifications, and explain why checking the dimensions of the matrices wouldn't have revealed this error.
// 5. In the array API, swap two names in `measures` for the test penguins only, and count the correct classifications. Which form of the API would have protected you from this error?
