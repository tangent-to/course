// ---
// title: 03 - Tables
// id: course-03-tables
// ---

// %% [markdown]
// # Tables
//
// By the end of this chapter, you'll be able to:
//
// - understand the rules that guide the creation and the management of tables
// - import and export data
// - carry out operations on tables with Arquero, including filtering rows, selecting columns, summarizing by group, and joining tables
//
// Data are used at every step of a scientific workflow. They feed the analysis and the modelling, and the results are themselves data that can feed later work. Well-organized data make the workflow easier.
//
// > **Saying.** Share of time devoted to scientific computing: 80% cleaning badly organized data, 20% computing.
//
// What is a datum? In the abstract, it's a value associated with a variable. A variable can be a dimension, a date, a colour or the result of a statistical test, to which we assign the quantitative or qualitative value of a number, a string of characters or a conventional symbol. For example, when you order a vegan latte, *latte* is the value you assign to the variable *type of coffee*, and *vegan* is the value of the variable *type of milk*.
//
// Although it's always better to organize the structures that will hold the data of an experiment before collecting the data, the analyst should expect to reorganize them along the way. Data that are well organized from the start will also be easier to reorganize.

// %% [markdown]
// ## Collections of data
//
// We saw in Chapter 1 that the preferred way of organizing data is a **table**: an organization in two dimensions, with *rows* and *columns*. It's better to respect the convention that **rows are observations and columns are variables**. Each variable can take the type of data that suits it.
//
// Imagine that you record weather data, such as the total precipitation or the mean temperature, every day for a week at sites A, B and C. Each site has its own characteristics, such as its longitude and latitude. Repeating the position of the site for every day of the week would be redundant. You'd rather create two tables: one to describe your observations, and another to describe the sites. You then create a collection of related tables: a **database**.
//
// JavaScript has no table type. Data usually come as an array of objects that share the same keys, one object per row. The package [Arquero](https://idl.uw.edu/arquero/) turns such an array into a table, a specialized object that stores the data by column and comes with operations to filter, summarize, reshape and join them, like the `dplyr` and `tidyr` packages of R.

// %% [javascript]
import * as aq from 'arquero@8.0.3';
import * as Plot from '@observablehq/plot@0.6.19';

// %% [markdown]
// ## Organizing a table
//
// To locate each cell of a table, each row and each column gets a *unique* identifier: an index for the rows, and a header for the columns.
//
// > **Rule no. 1.** One variable per column, one observation per row, one value per cell.
//
// The experimental units are described by one or more variables, with numbers or letters. Each variable should appear in a single column, and each row should correspond to an experimental unit on which these variables were measured. The rule seems simple, but it's rarely respected. Take the following table.

// %% [javascript]
const wideYields = [
  { site: "Sainte-Souris", treatmentA: 4.1, treatmentB: 8.2, treatmentC: 6.8 },
  { site: "Sainte-Fourmi", treatmentA: 5.8, treatmentB: 5.9, treatmentC: null },
  { site: "Saint-Ours", treatmentA: 2.9, treatmentB: 3.4, treatmentC: 4.6 }
];
wideYields

// %% [markdown]
// What's wrong with this table? Each row is an observation, but it contains several observations of the same variable, the yield, which is spread over several columns. *On second thought*, the type of treatment is a variable, and the yield is another. Arquero's `fold` gathers the three treatment columns into two: one for the name of the treatment, and one for the yield.

// %% [javascript]
const longYields = aq.from(wideYields)
  .fold(["treatmentA", "treatmentB", "treatmentC"], { as: ["treatment", "yield"] });
longYields

// %% [markdown]
// The table now has 9 rows, one per combination of site and treatment.
//
// The expression *on second thought* suggests some thinking about the meaning of the data. Some variables can be placed in the same column, and some can't. For example, the concentrations of copper, zinc and lead in a contaminated soil can be placed in a single column, "concentration", or spread over three columns, Cu, Zn and Pb. The first form is useful for figures, and the second for statistical processing. We'll go from one form to the other a little further down.
//
// > **Rule no. 2.** One table per observational unit: don't repeat information.
//
// Let's take the same experiment, and suppose that you measure the precipitation at the scale of the site. Adding a precipitation column to the table of yields would repeat the same value three times per site. It's better to split the information into two tables.

// %% [javascript]
const precipitation = [
  { site: "Sainte-Souris", precipitation: 813 },
  { site: "Sainte-Fourmi", precipitation: 642 },
  { site: "Saint-Ours", precipitation: 1028 }
];
longYields.join_left(aq.from(precipitation), "site")

// %% [markdown]
// Together, the two tables form a database. A **join**, here `join_left`, merges them through the column they share, `site`, when we need them together.
//
// > **Rule no. 3.** Don't mess up the data.
//
// For example:
//
// - **Adding comments in cells.** If a cell deserves a comment, put it in a file that describes the table, or in a comment column next to the column of the variable. If you didn't measure the pH of a sample, don't write "contaminated sample" in the cell.
// - **Inconsistent entries.** Categories or missing values are often written in different ways. Once imported, `St-Ours` and `Saint-Ours` will be treated as two different categories. Missing values shouldn't be written sometimes as an empty cell, sometimes as a dot, a dash or `NA`. The simplest is to leave these cells empty, every time.
// - **Including notes in a table.** The rule "one column, one variable" isn't respected if you add notes anywhere below or next to the table.
// - **Adding summaries.** If you add a row below a table with the mean of each column, what will happen when you import your table? The row will be treated as an additional observation.
// - **Including a hierarchy in the headers.** To record the texture of a soil, you organize your header on two rows: *Texture*, merged over three columns, then *Sand*, *Silt* and *Clay*. Your table is pretty, but it can't be imported properly: we need *a single header per column*, such as *Texture sand*, *Texture silt* and *Texture clay*. A tip: save the aesthetic work for the very end of a workflow.
//
// ## Table formats
//
// Several tools are available to create tables. Here are the most common.
//
// - **xls, xlsx or ods.** Spreadsheets like Microsoft Excel or LibreOffice Calc are used more as calculation tools than for storing data. Their files contain formulas, figures and cell formatting. *I don't recommend them for storing data*.
// - **csv**, for *comma separated values*, is a text file that you can open with any text editor. Each column is separated by a consistent character, conventionally a comma, but in French often a semicolon, to avoid confusion with the decimal comma. Each row of the table is a line of text.
// - **json** is also a text file. It allows nested tables and columns of different lengths, which makes it more flexible than csv, more compatible with JavaScript, but harder to read. It's widely used to share data between web applications, and we load the penguins of this course in this format.
// - **DuckDB** stores a database of several tables in a single file, without a server, and the file can easily be shared. It's built for analysis. It queries tables of millions of rows in the SQL language, reads csv and json files directly, and [runs in the browser](https://duckdb.org/docs/stable/clients/wasm/overview), so a notebook can use it too.
//
// **Encoding of text files.** Since csv and json files are text, pay particular attention to how the text is encoded. Accented characters can be imported incorrectly if you specify the wrong encoding. For files in Western languages, use the UTF-8 encoding.
//
// I suggest csv for small tables, and DuckDB for larger tables or for databases of several tables. This course focuses on csv and json, since they are both highly portable.
//
// ## Storing your data
//
// The most secure way to store your data is to confine them in a secure database on a secure server in a secure environment, and to encrypt the communications. It's also... the least accessible. Cloud storage can be convenient for backups and for sharing data with a team, which may in turn mess up your data. For a rigorous version tracking, development spaces such as GitHub and GitLab are more appropriate. In every case, make sure to respect the licence of the data, and keep a copy of the raw data, untouched.
//
// ## Importing a table
//
// We'll load data on the cultivation of cloudberry (*Rubus chamaemorus*), a small northern fruit, from [Parent et al. (2013)](https://doi.org/10.4236/ajps.2013.47183). The file is a csv in which the column separator is a semicolon and the decimal separator is a comma. `aq.loadCSV` reads it with the options `delimiter` and `decimal`, and recognizes by itself which columns hold numbers and which hold text. Empty cells become `null`.

// %% [javascript]
const dataUrl =
  "https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/data";
const semicolons = { delimiter: ";", decimal: "," };
const cloudberryRaw = await aq.loadCSV(`${dataUrl}/chicoute.csv`, semicolons);
({ rows: cloudberryRaw.numRows(), columns: cloudberryRaw.numCols() })

// %% [markdown]
// The table has 90 rows and 31 columns. Let's look at the names of its columns.

// %% [javascript]
cloudberryRaw.columnNames()

// %% [markdown]
// The names are in French, and each one carries its unit. `Rendement_g_5m2` is the yield (*rendement*) in grams per 5 m², and `N_pourc` the nitrogen in percent (*pourcentage*) of the dry mass. `rename` takes an object that maps old names to new ones. Let's give the columns English names, and keep the units. The 13 concentrations all end with `_pourc`, so a loop replaces this ending by `_pct` instead of writing 13 lines.

// %% [javascript]
const english = {
  CodeTourbiere: "bog",
  Ordre: "order",
  Site: "site",
  Traitement: "treatment",
  DemiParcelle: "half_plot",
  SousTraitement: "sub_treatment",
  Latitude_m: "latitude_m",
  Longitude_m: "longitude_m",
  Rendement_g_5m2: "yield_g_5m2",
  TotalRamet_nombre_m2: "ramets_m2",
  TotalVegetatif_nombre_m2: "vegetative_m2",
  TotalFloral_nombre_m2: "flowering_m2",
  TotalMale_nombre_m2: "male_m2",
  TotalFemelle_nombre_m2: "female_m2",
  FemelleFruit_nombre_m2: "female_fruit_m2",
  FemelleAvorte_nombre_m2: "female_aborted_m2",
  SterileFleur_nombre_m2: "sterile_flower_m2"
};
for (const name of cloudberryRaw.columnNames()) {
  if (name.endsWith("_pourc")) english[name] = name.replace("_pourc", "_pct");
}
const cloudberry = cloudberryRaw.rename(english);
cloudberry.slice(0, 5)

// %% [markdown]
// Each row is a plot, in a bog identified by its code, `bog`. The columns hold the coordinates of the plot, the yield in grams per 5 m², counts of the stems (*ramets*) per m², and the concentrations of 13 elements in the leaves, in percent of the dry mass.
//
// > **Watch out.** If we had converted every column to a number, the bogs coded `1` and `2` would have become the numbers 1 and 2, while the others stay text. Decide the type of each column; don't let the software guess.
//
// ## Selecting and filtering
//
// We use the term *select* when we choose columns, and *filter* when we keep rows according to criteria.
//
// To select the columns of concentrations, we can name them, or ask for all the columns whose name ends with `_pct`.

// %% [javascript]
cloudberry.select(aq.endswith("_pct")).slice(0, 3)

// %% [markdown]
// To filter, we use logical operations: `===`, `<`, `>`, or `includes` to check whether a value is among a list of accepted values. Conditions can be combined with *and*, `&&`, and *or*, `||`. As a reminder:
//
// | Operation | Result |
// |---|---|
// | True **and** True | True |
// | True **and** False | False |
// | False **and** False | False |
// | True **or** True | True |
// | True **or** False | True |
// | False **or** False | False |
//
// Let's keep the plots of the bogs `BEAU`, `MB` and `WTP` whose calcium concentration is below 0.4%, and select their concentrations. With Arquero, a function written in JavaScript is passed to `filter` through `aq.escape`.

// %% [javascript]
cloudberry
  .filter(aq.escape((d) =>
    d.Ca_pct < 0.4 && ["BEAU", "MB", "WTP"].includes(d.bog)))
  .select(aq.endswith("_pct"))

// %% [markdown]
// Four plots meet both conditions.
//
// ## Long and wide formats
//
// In the table `cloudberry`, each element has its own column. To summarize the concentrations of nitrogen, phosphorus and potassium element by element, we need a single column of concentrations, and a column that says which element each value belongs to. `fold` gathers the three columns into a column `nutrient`, which holds the former column names, and a column `concentration`, which holds the values.

// %% [javascript]
const cloudberryLong = cloudberry
  .select("ID", "bog", "N_pct", "P_pct", "K_pct")
  .fold(["N_pct", "P_pct", "K_pct"], { as: ["nutrient", "concentration"] });
({ rows: cloudberryLong.numRows(), first: cloudberryLong.slice(0, 3).objects() }) // .objects() turns an Arquero table to a JavaScript array of object

// %% [markdown]
// The 90 plots now take 270 rows, three per plot, one per nutrient. In this format, `groupby("nutrient")` splits the concentrations by element, and `rollup` summarizes each group, here with its minimum and maximum. We'll come back to these two functions below.

// %% [javascript]
cloudberryLong
  .groupby("nutrient")
  .rollup({ min: aq.op.min("concentration"), max: aq.op.max("concentration") })

// %% [markdown]
// Nitrogen ranges from 1.5% to 3.1% of the dry mass, phosphorus from 0.07% to 0.23%, and potassium from 0.35% to 1.54%.
//
// The inverse operation is `pivot`, which turns the names of a column into new columns, filled with the values of another column.

// %% [javascript]
cloudberryLong
  .groupby("ID", "bog")
  .pivot("nutrient", "concentration")
  .slice(0, 3)

// %% [markdown]
// We're back to one row per plot.
//
// The two operations work together. Grouping the long table by bog and by element gives one median per bog and per element, and `pivot` then puts the elements back in columns, one row per bog.

// %% [javascript]
cloudberryLong
  .groupby("bog", "nutrient")
  .rollup({ median: aq.op.median("concentration") })
  .groupby("bog")
  .pivot("nutrient", "median")

// %% [markdown]
// The bogs differ most in potassium. Its median goes from 0.40% at NTP to 1.19% at BEAU, three times more.
//
// ## Combining tables
//
// We introduced the notion of a database above. We may want to use the code of the bogs to add their names, the type of trial run there, and so on. Let's import the table of the bogs, and give its columns English names too.

// %% [javascript]
const bogs = (await aq.loadCSV(`${dataUrl}/chicoute_tourbieres.csv`, semicolons))
  .rename({ Tourbiere: "name", CodeTourbiere: "bog", Type: "type", TypeCulture: "cultivation" });
bogs

// %% [markdown]
// The two tables are linked by the column `bog`. The function `join_left` adds to each row of `cloudberry` the columns of the matching row of `bogs`. The cell displays, for each code, the name of the bog that the join found.

// %% [javascript]
const merged = cloudberry.join_left(bogs, "bog");
merged
  .groupby("bog")
  .rollup({ plots: aq.op.count(), name: aq.op.any("name") })

// %% [markdown]
// Every plot found the name of its bog, except the 5 plots of the bog `NTP`: the table of bogs has no row for this code, so the join leaves their name empty. A left join keeps these rows anyway, without warning. Count the rows that found no match.
//
// The table of bogs also gives the same name, *Sphaigne (BS2F)*, to two codes, `BS2` and `1`. That's an inconsistent entry (rule no. 3), worth checking with whoever compiled the table.
//
// Other types of joins exist. `join_left(x, y)` keeps all the rows of x, and adds what it finds in y. `join_right` does the opposite. An inner join, `join`, keeps only the rows found in both tables, and a full join, `join_full`, keeps all the rows of both. [Garrick Aden-Buie](https://www.garrickadenbuie.com/) prepared [nice animations](https://www.garrickadenbuie.com/project/tidyexplain/) of the different joins.
//
// ## Operations on tables
//
// Tables can be split into pieces on which we calculate whatever we like: a sum, a mean or a median, a standard deviation, a minimum and a maximum, or a count. With Arquero, `rollup` reduces many values to a single one, and `groupby` splits the table into small tables, one per group, before `rollup` combines them. Arquero's functions ignore missing values. Let's calculate the mean yield, along with the number of plots and the number of yields actually measured.

// %% [javascript]
cloudberry
  .rollup({
    plots: aq.op.count(),
    measured: aq.op.valid("yield_g_5m2"),
    meanYield: aq.op.mean("yield_g_5m2")
  })

// %% [markdown]
// The mean yield is 13.3 g per 5 m², calculated on the 40 plots where the yield was measured, out of 90. Always check how many values went into a mean.
//
// Now let's summarize the number of flowering stems per m² in each bog.

// %% [javascript]
const flowers = cloudberry
  .groupby("bog")
  .rollup({
    plots: aq.op.count(),
    mean: aq.op.mean("flowering_m2"),
    sd: aq.op.stdev("flowering_m2")
  })
  .orderby(aq.desc("mean"));
flowers

// %% [markdown]
// The figure draws the mean of each bog as a bar, with a line from one standard deviation below to one above.

// %% [javascript]
Plot.plot({
  marginLeft: 60,
  x: { label: "Flowering stems per m²", grid: true },
  y: { label: "Bog", domain: flowers.array("bog") },
  marks: [
    Plot.barX(flowers, { x: "mean", y: "bog", fill: "#bbb" }),
    Plot.ruleY(flowers, {
      y: "bog", x1: (d) => d.mean - d.sd, x2: (d) => d.mean + d.sd
    })
  ]
})

// %% [markdown]
// The bog `BEAU` has by far the most flowering stems, 149 per m² on average, twice as many as the next bog, coded `1`, with 72. The standard deviations are large: at `BEAU`, the number of stems varies by 53 per m² from one plot to another.
//
// Watch the counts. The bog coded `1` has 20 plots, but its mean is calculated on the 16 plots where the flowering stems were counted.
//
// ## Exporting a table
//
// `toCSV` turns a table into the text of a csv file. In a notebook opened with `note serve`, the function `save` writes it to a file next to the notebook, for example `save("flowers.csv", flowers.toCSV())`. In a notebook opened from a link, the files are saved in the browser.

// %% [javascript]
flowers.toCSV().split("\n").slice(0, 3)

// %% [markdown]
// ## Going further
//
// The book [R for Data Science](https://r4ds.hadley.nz/), by Hadley Wickham and Garrett Grolemund, is a must, and its principles apply in any language. The [documentation of Arquero](https://idl.uw.edu/arquero/) lists all its operations.
//
// ## Exercises
//
// 1. Inspect the table `cloudberry`: which columns have missing values, and how many?
// 2. Calculate the mean and the standard deviation of the 13 concentrations, for each bog.
//
// ## Reference
//
// Parent, L.E., Parent, S.É., Herbert-Gentile, V., Naess, K. and Lapointe, L. 2013. Mineral balance plasticity of cloudberry (*Rubus chamaemorus*) in Quebec-Labrador bogs. *American Journal of Plant Sciences*, 4, 1508–1520. DOI: [10.4236/ajps.2013.47183](https://doi.org/10.4236/ajps.2013.47183)