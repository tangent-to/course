// ---
// title: 04 - Visualization
// id: course-04-visualization
// ---

// %% [markdown]
// # Visualization
//
// By the end of this chapter, you'll:
//
// - understand why data should be explored with figures
// - know the general guidelines for creating an appropriate figure
// - understand the difference between the imperative and the declarative ways of creating a figure
// - be able to create scatter plots, line charts, histograms, distributions and bar charts in JavaScript
// - know how to show a mean with its uncertainty, and how to choose colours everyone can read
// - know how to export a figure for a publication
//
// Do you recognize this image?
//
// <img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_mann-hockey-stick-2001.png" alt="The hockey stick of Mann et al. (2001)" width="600">
//
// *The hockey stick of Mann et al. (2001). Source: [IPCC, Climate Change 2001: The Scientific Basis](https://www.ipcc.ch/report/ar3/wg1/).*
//
// It was designed by Michael E. Mann, Raymond S. Bradley and Malcolm K. Hughes. The figure shows the evolution of temperatures, in °C, relative to the mean temperature between 1961 and 1990, on the y axis, against time, on the x axis. We know it today as the *hockey stick*, and we recognize its key role in raising the awareness of a whole civilization about global warming.
//
// Creating figures is a common task in a scientific workflow. A well-designed figure is dense with information. Data visualization lets us explore tables, all the way to visual elements meant for publication, whose information would otherwise be difficult, even impossible, to convey adequately.
//
// We'll draw with [Observable Plot](https://observablehq.com/plot/), and once with [D3](https://d3js.org/), the library on which Plot is built.

// %% [javascript]
import * as d3 from 'd3@7.9.0';
import * as Plot from '@observablehq/plot@0.6.19';
import * as aq from 'arquero@8.0.3';
import ds from '@tangent.to/ds@0.20.0';
import * as proba from '@tangent.to/proba@0.2.5';

// %% [markdown]
// ## Why explore with figures?
//
// Most of the figures you'll create won't be meant for publication. They'll probably serve first to explore data. This will let you bring out new perspectives.
//
// Take for example two variables, $x$ and $y$. You calculate their mean, their standard deviation and the correlation between the two variables (we'll see statistics in more detail in Chapter 5). The table holds 13 groups, called `dataset`.

// %% [javascript]
const rData = "https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/data";
const datasaurus = await fetch(`${rData}/DatasaurusDozen.tsv`)
  .then((response) => response.text())
  .then((text) => aq.fromCSV(text, { delimiter: "\t" }).objects());
const correlation = (rows) => {
  const mx = ds.core.math.mean(rows.map((d) => d.x));
  const my = ds.core.math.mean(rows.map((d) => d.y));
  return ds.core.math.sum(rows.map((d) => (d.x - mx) * (d.y - my))) /
    Math.sqrt(ds.core.math.sum(rows.map((d) => (d.x - mx) ** 2)) * ds.core.math.sum(rows.map((d) => (d.y - my) ** 2)));
};
[...Map.groupBy(datasaurus, (d) => d.dataset)].map(([dataset, rows]) => ({
  dataset,
  meanX: ds.core.math.mean(rows.map((d) => d.x)).toFixed(2),
  meanY: ds.core.math.mean(rows.map((d) => d.y)).toFixed(2),
  sdX: ds.core.math.sd(rows.map((d) => d.x)).toFixed(2),
  sdY: ds.core.math.sd(rows.map((d) => d.y)).toFixed(2),
  correlation: correlation(rows).toFixed(2)
}))

// %% [markdown]
// The means, standard deviations and correlations are about the same for all the groups: means of 54.3 for $x$ and 47.8 for $y$, standard deviations of 16.8 and 26.9, and correlations between −0.06 and −0.07. Can we conclude that all the groups are alike? Not yet.
//
// To show that these statistics won't teach you much about the structure of the data, [Matejka and Fitzmaurice (2017)](https://doi.org/10.1145/3025453.3025912) generated 12 data sets of $x$ and $y$ from a drawing of a dinosaur, each having practically the same statistics. But with very different structures!
//
// <img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/04_DinoSequentialSmaller.gif" alt="Animation showing the progression of the Datasaurus data set towards each target shape" width="600">
//
// *Animation showing the progression of the Datasaurus data set towards each target shape. Source: [Same Stats, Different Graphs: Generating Datasets with Varied Appearance and Identical Statistics through Simulated Annealing](https://doi.org/10.1145/3025453.3025912).*
//
// We'll come back to these data at the end of the chapter.
//
// ## Publishing a figure
//
// You're now aware of the importance of exploring data with figures. But what will ultimately come out of a project is the report you'll submit, the scientific article you'll publish or the blog post you'll share on social networks. The figures included in your publications deserve particular attention, so that your audience can understand the discoveries and perspectives your work offers. To do so, a figure must answer the question asked honestly, while being attractive.
//
// ### Five qualities of a good figure
//
// Alberto Cairo, a researcher who specializes in data visualization, published in 2016 the book [*The Truthful Art*](http://www.thefunctionalart.com/p/the-truthful-art-book.html), which lists five qualities of a well-designed visualization (the quotations of this section come from Alberto Cairo, *The Truthful Art* (2016), p. 45).
//
// > 1- **It is truthful**, as it's based on thorough and honest research.
//
// This applies as much to figures as to data analysis. It's coldly a matter of **presenting the data according to the most accurate interpretation**. The pitfalls to avoid are *cherry picking* and *overinterpreting the data*. Cherry picking is when we narrow the perspectives to support an argument. For example, removing data from a region or a decade that would make a conclusion fixed *a priori* look false. This applies as much to figures as to statistics (we'll talk about p-hacking in Chapter 5). Overinterpretation is when we jump to conclusions: for example, when we generate correlations, or even causal relations, from what is only background noise. On this subject, in [a talk](https://youtu.be/uw1Tag08dK4), *The F word: Protect your work from four hidden fallacies when working with data* (2018), Heather Krause insists on making sure that figures correctly answer the questions asked in a study.
//
// > 2- **It is functional**, as it constitutes an accurate depiction of the data, and it's built in a way that lets people do meaningful operations based on it.
//
// "The only worse design than a pie chart is several of them" (Edward Tufte, designer, quoted by Alberto Cairo, 2016, p. 50). Choosing the right figure to represent your data is much less a question of good taste than **a question of rational reasoning about the purpose of presenting a figure**. I'll present guidelines for selecting the type of figure that will present your data functionally, according to the purpose of the figure (by the way, do you really need a figure?).
//
// > 3- **It is beautiful**, in the sense of being attractive, intriguing, and even aesthetically pleasing for its intended audience — scientists, in the first place, but the general public, too.
//
// In the natural sciences, rational thinking and the ability to organize knowledge and create new avenues are qualities that are favoured over artistic talent. **Whether or not you have skills in visual arts, present information, not decorations**. Excel lets you add a 3D perspective to a bar chart. Does the depth hold any information? No. This decoration only adds confusion. Minimize: provide as much information as possible with as few graphical elements as possible. That's what the guidelines I'll introduce further on suggest.
//
// > 4- **It is insightful**, as it reveals evidence that we would have a hard time seeing otherwise.
//
// It's about prompting a *eureka*, in the sense that **it generates an idea, and sometimes an initiative, at a glance**. The hockey stick is an example where we spontaneously get an idea of the situation. This situation can be the presence of a phenomenon, such as the rise of the global temperature, but also the absence of phenomena that were nonetheless expected.
//
// > 5- **It is enlightening**, because if we grasp and accept the evidence it depicts, it will change our minds for the better.
//
// In presenting this quality, Alberto Cairo wanted to urge his readers to choose subjects of visual discussion so as to take part in a better world. As far as we're concerned, it's about properly **selecting the information we want to convey**. Imagine that you've worked for a few days to create a figure you're proud of, but you (or a hierarchically favoured colleague) realize that the figure gives little or no support to the point or the objective of your thesis, report or article. If that's the case, you'd better drop your work and consider your effort as a learning opportunity.
//
// ## Choosing the most appropriate type of figure
//
// Many ways of presenting data are commonly used, such as scatter plots, lines, histograms, bar charts and pie charts. The main types of figures will be covered in this chapter. Other specialized types will be covered in the appropriate chapters (figures oriented towards statistics, biplots, dendrograms, etc.).
//
// Data visualization has become a profession for many people with affinities for science, the arts and communication, some of whom share their expertise on the web. In this respect, the site [*from data to viz*](https://www.data-to-viz.com/) is worth keeping in your bookmarks. It includes decision trees that guide you towards the appropriate options for presenting your data, then provides examples for producing these visualizations. Its author also maintains [the D3 graph gallery](https://d3-graph-gallery.com/), whose recipes are written in JavaScript. I also suggest the [website of Ann K. Emery](https://annkemery.com/essentials/), which presents guidelines for choosing the adequate figure according to the data at hand. As for colours, the choice isn't trivial. If you care about the details of the aesthetic elements of your figures, I recommend reading this blog post by [Lisa Charlotte Rost](https://blog.datawrapper.de/colors/).
//
// Remember nonetheless that *colour is information*. About 1 man in 12 and 1 woman in 200 of European descent have a colour vision deficiency, most often between red and green. Choose colours they can tell apart, that survive a printout in black and white, and that suit the type of data.
//
// - **Continuous or ordered data.** A sequential palette, from light to dark, or a diverging palette when the data have a meaningful centre, such as zero (for example orange to white to blue). The palettes *viridis* and *cividis* were designed so that their lightness increases evenly, and so that people with a colour vision deficiency read them correctly. In Plot, the option is `color: { scheme: "viridis" }`.
// - **Categories.** Colours far apart from one another, and few of them. Beyond six or seven categories, colours no longer identify groups reliably, and facets work better. The palette of [Okabe and Ito](https://jfly.uni-koeln.de/color/), designed for colour vision deficiencies, is a safe choice for up to eight categories. In Plot, its colours go to the scale with `color: { range: [...] }`, as in the figures of distributions further on.
// - **Colour isn't the only channel.** A label written next to each line or group reads faster than a legend, and a shape or a position keeps the information when the colours fail.
//
// <img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_colorbrewer2.png" alt="Screenshot of colorbrewer2.org" width="400">
//
// *Screenshot of [colorbrewer2.org](https://colorbrewer2.org), which proposes colour palettes to create maps, but the information is relevant for any type of figure.*
//
// The [Financial Times](https://ft.com/vocabulary) also offers this visual guide.
//
// <a href="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_poster.png"><img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_poster.png" alt="The chart selection guide of the Financial Times" width="600"></a>
//
// Cairo (2016) suggests proceeding with these steps:
//
// 1. Think about the message you want to convey: compare categories $A$ and $B$, visualize a transition or a change from $A$ to $B$, present a relation between $A$ and $B$, or the distribution of $A$ and $B$ on a map.
// 2. Try different representations: if the message you want to convey has several parts, you might need more than one figure.
// 3. Put your data in order. That was the subject of Chapter 3.
// 4. Test the result. "Hey, what do you understand from this?" If the person shrugs, you'll have to reconsider your strategy.
//
// ## Choosing your visualization tool
//
// Visualization packages and software are based on approaches that could be placed on a spectrum going from imperative to declarative.
//
// ### Imperative approach
//
// With this approach, you state how to place the information in a graphical space. You state the symbols, the colours, the types of line, etc. Few things are automated, which leaves great flexibility, but requires devoting a lot of energy to the way of coding to obtain the desired figure. The chart module of Excel, as well as the JavaScript library D3, use imperative approaches.
//
// ### Declarative approach
//
// Strategies for automating figures have improved greatly in recent years. Rather than devoting your energy to creating a figure, it's now possible to specify what you want to present.
//
// > Declarative visualization lets you think about data and relationships, rather than incidental details.
// >
// > [*Jake Vanderplas, Declarative Statistical Visualization in Python with Altair*](https://www.youtube.com/watch?v=FytuB8nFHPQ)
//
// The declarative approach often goes through a *grammar of graphics*, that is, a language that explains what we want to present — in imperative mode, we rather specify how we want to present the data. In JavaScript, Observable Plot is a declarative library built on a grammar of graphics.
//
// ## Visualization in JavaScript
//
// In JavaScript, your visualization toolkit could include the following libraries.
//
// - **D3**. D3 (*Data-Driven Documents*) doesn't draw figures: it provides the pieces to build them, such as scales that turn a value into a position or a colour, axes, shapes and layouts. You place each element yourself, in the SVG format of web pages. As an imperative library, it can do everything or almost, including interactivity and animations, but writing the code takes time.
// - **Observable Plot**. Plot is built on D3, by the same team, and it's based on a grammar of graphics. From a table, one column can define the x axis, another the y axis, another the colour of the points or their size. Another column defining categories can split the figure into several figures aligned horizontally or vertically. Plot also draws maps, and adds interactive tips to a figure with a single option.
// - **`ds.plot`**. The specialized figures of `ds`, such as the biplots of Chapter 9 and the dendrograms of Chapter 8, are built with Plot.
//
// We'll quickly go over D3, go into more depth with Plot, then I'll briefly present interactive figures.
//
// ## Drawing with D3
//
// We'll first go over D3, in imperative mode. To practise, let's load the exercise table [`iris`](https://en.wikipedia.org/wiki/Iris_flower_data_set), published in 1936 by the famous biostatistician Ronald Fisher. Each row is an object, and we rename the columns as we load them.

// %% [javascript]
const courseData = "https://cdn.jsdelivr.net/gh/tangent-to/course@main/data";
const iris = await fetch(`${courseData}/iris.csv`)
  .then((response) => response.text())
  .then((text) => aq.fromCSV(text).objects())
  .then((rows) => rows.map((d) => ({
    sepalLength: d["Sepal.Length"],
    sepalWidth: d["Sepal.Width"],
    petalLength: d["Petal.Length"],
    petalWidth: d["Petal.Width"],
    species: d.Species
  })));
iris.slice(0, 3)

// %% [markdown]
// The table `iris` holds 5 columns, the first 4 describing the lengths and widths of the petals and sepals of different species of iris, whose name appears in the 5th column. To extract a column from a table, we map each row to its value, for example `iris.map((d) => d.species)`.
//
// D3 decides nothing for you. To draw a scatter plot of the length of the petals against the length of the sepals, we create a scale for each axis, which turns a length into a position in pixels, then an SVG element, then the axes, then one circle per flower.

// %% [javascript]
const irisChart = (() => {
  const width = 640, height = 400;
  const margin = { top: 20, right: 20, bottom: 40, left: 50 };
  const x = d3.scaleLinear()
    .domain(ds.core.math.extent(iris.map((d) => d.sepalLength))).nice()
    .range([margin.left, width - margin.right]);
  const y = d3.scaleLinear()
    .domain(ds.core.math.extent(iris.map((d) => d.petalLength))).nice()
    .range([height - margin.bottom, margin.top]);
  const svg = d3.create("svg")
    .attr("width", width).attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("font", "12px sans-serif");
  svg.append("g")
    .attr("transform", `translate(0,${height - margin.bottom})`)
    .call(d3.axisBottom(x));
  svg.append("g")
    .attr("transform", `translate(${margin.left},0)`)
    .call(d3.axisLeft(y));
  svg.append("text")
    .attr("x", width - margin.right).attr("y", height - 6)
    .attr("text-anchor", "end").text("Sepal length (cm)");
  svg.append("text")
    .attr("x", margin.left).attr("y", 12).text("Petal length (cm)");
  svg.append("g")
    .selectAll("circle")
    .data(iris)
    .join("circle")
    .attr("cx", (d) => x(d.sepalLength))
    .attr("cy", (d) => y(d.petalLength))
    .attr("r", 3)
    .attr("fill", "none")
    .attr("stroke", "black");
  return svg.node();
})();
irisChart

// %% [markdown]
// Each element of the figure is an instruction: the margins, the position of each axis, the text and the position of each title, the radius, the fill and the outline of the circles.
//
// **Exercise**. Change the radius of the circles, colour their outline in blue, and move the title of the y axis.
//
// The figure can receive other layers, such as lines, points, text or polygons. Let's create a data set: the height of a plant measured every 10 days, with a random error. The generator `proba.createRng(1)` makes the random draws reproducible.

// %% [javascript]
const growthRng = proba.createRng(1);
const normal = () => proba.normal.sample({ mu: 0, sigma: 2 }, growthRng);
const growth = Array.from({ length: 11 }, (_, i) => i * 10).map((time) => ({
  time,
  height: Math.abs(time * 0.1 + normal()) // abs for absolute value
}));
growth.slice(0, 3)

// %% [markdown]
// The next figure joins the points with a dashed line, then adds a straight line fitted to the points. Don't pay too much attention to the calculation of the slope and of the intercept for now: we'll see it in Chapter 5.

// %% [javascript]
const growthChart = (() => {
  const width = 640, height = 300;
  const margin = { top: 20, right: 20, bottom: 40, left: 50 };
  const x = d3.scaleLinear().domain([0, 100]).range([margin.left, width - margin.right]);
  const y = d3.scaleLinear()
    .domain([0, ds.core.math.max(growth.map((d) => d.height))]).nice()
    .range([height - margin.bottom, margin.top]);
  const mt = ds.core.math.mean(growth.map((d) => d.time));
  const mh = ds.core.math.mean(growth.map((d) => d.height));
  const slope = ds.core.math.sum(growth.map((d) => (d.time - mt) * (d.height - mh))) /
    ds.core.math.sum(growth.map((d) => (d.time - mt) ** 2));
  const intercept = mh - slope * mt;
  const svg = d3.create("svg")
    .attr("width", width).attr("height", height)
    .attr("viewBox", [0, 0, width, height])
    .style("max-width", "100%").style("font", "12px sans-serif");
  svg.append("g").attr("transform", `translate(0,${height - margin.bottom})`).call(d3.axisBottom(x));
  svg.append("g").attr("transform", `translate(${margin.left},0)`).call(d3.axisLeft(y));
  svg.append("text").attr("x", width - margin.right).attr("y", height - 6)
    .attr("text-anchor", "end").text("Time (days)");
  svg.append("text").attr("x", margin.left).attr("y", 12).text("Height (cm)");
  const line = d3.line().x((d) => x(d.time)).y((d) => y(d.height));
  svg.append("path").attr("d", line(growth))
    .attr("fill", "none").attr("stroke", "black").attr("stroke-dasharray", "4 4");
  svg.append("g").selectAll("circle").data(growth).join("circle")
    .attr("cx", (d) => x(d.time)).attr("cy", (d) => y(d.height)).attr("r", 3);
  svg.append("line")
    .attr("x1", x(0)).attr("y1", y(intercept))
    .attr("x2", x(100)).attr("y2", y(intercept + slope * 100))
    .attr("stroke", "steelblue").attr("stroke-width", 2);
  return svg.node();
})();
growthChart

// %% [markdown]
// The type of line is set by the attribute `stroke-dasharray` (`"4 4"`: 4 pixels drawn, 4 pixels skipped) and the width of the line by `stroke-width`.
//
// To export a figure, the function `save` of tangent/note writes it to a file, in the SVG format: `save("figures/my-figure.svg", irisChart)`. In a notebook opened with `note serve`, the file lands in the folder of the notebook. In a notebook opened from GitHub, it lands in the notebook's own folder, listed in the Files panel, from which you can download it.
//
// The SVG format creates a vector version of the figure, that is, the exported image is a file holding the shapes, not the pixels. This lets you edit your figure in a vector drawing program (such as [Inkscape](https://inkscape.org/)). The PNG format, useful for figures with drastic changes of colour, needs a high resolution for a publication, typically 300 pixels per inch. For photos, you'll prefer the JPG format. Some publishers may ask for vector formats such as PDF or EPS. If you can't find a way to change an aspect of the figure in the code (moving labels or legends, adding graphical elements), or if you need one of these other formats, open the SVG file in [Inkscape](https://inkscape.org/), edit it there and export it in the format you need.
//
// D3 includes a host of other features that I won't cover here, in favour of Plot.
//
// ## The grammar of graphics with Plot
//
// Each column is a graphical element and can be encoded to form the position in x, in y, the size of the points, their colour, or even the panel (facet). But what shape will the thingamajig we position take? Points, lines, boxplots, bars? That's what a grammar of graphics defines. Briefly, a grammar of graphics lets us chart data with marks (points, lines, etc.) on visual attributes (colours, size, shape). This approach brings out 5 components.
//
// 1. **The data**. Your table is of course a necessary argument to generate the figure.
// 2. **The marks**. An abstract term to designate points, lines, polygons, bars, arrows, etc. In Plot, they're called *marks*, for example `Plot.dot()` to define a mark of points.
// 3. **The encoded attributes**. The position, the size, the colour or the shape that the marks will take. In Plot, they're called *channels*.
// 4. **The constant attributes**. Attributes are constant when they don't depend on a variable. The default values are generally suitable, but some attributes can be specified: for example the shape or the colour of the points, the type of line, etc.
// 5. **The style**. The style of the figure lets you customize the way it's rendered: fonts, sizes, grid. Plot has no predefined themes, but it accepts styles for each figure.
//
// The workflow to create a figure from a grammar therefore looks like this:
//
// ```
// With my table,
// Create a mark (
//   encode(position X = column A,
//          position Y = column B,
//          colour = column C),
//   constant shape = 1)
// With a black and white style
// ```
//
// ## My first Plot
//
// For our first exercise, I'll load a table from the data file [`abalone`](https://archive.ics.uci.edu/dataset/1/abalone). For more details on tables, see Chapter 3. The data file is about a sea snail and includes the sex (M: male, F: female and I: infant), weights and dimensions of the individuals observed, and the number of rings counted in the shell. In this data set, the dimensions and the weights were divided by 200.

// %% [javascript]
const abalone = await fetch(`${rData}/abalone.csv`)
  .then((response) => response.text())
  .then((text) => aq.fromCSV(text).objects());
abalone.slice(0, 3)

// %% [markdown]
// Following the grammar of graphics, we'll be able to create this scatter plot with the following attributes.
//
// 1. `Plot.plot({ marks: [...] })` creates the figure from a list of marks. Each mark receives its own table, here `abalone`.
// 2. The mark is a point, `Plot.dot()`. Its channels place the length of the shell in x (`x: "LongestShell"`) and the weight of the shell in y (`y: "ShellWeight"`), encode the colour on the variable `Type` (`stroke: "Type"`) and the size of the point on the number of rings (`r: "Rings"`).
// 3. The attribute `strokeOpacity: 0.5` is given a number, not the name of a column: it's an attribute identical for all the points.
// 4. Options of the figure, outside the marks, set the scales, such as `color: { legend: true }` to display the legend of the colours.

// %% [javascript]
Plot.plot({
  color: { legend: true },
  marks: [
    Plot.dot(abalone, {
      x: "LongestShell", y: "ShellWeight",
      stroke: "Type", r: "Rings", strokeOpacity: 0.5
    })
  ]
})

// %% [markdown]
// Plot draws a legend for the colours, but not for the size of the points: if the size carries information you want the reader to read, say it in the caption.
//
// There are several types of marks:
//
// - `Plot.dot()` for points
// - `Plot.line()` for lines
// - `Plot.barX()` and `Plot.barY()` for bar charts, and `Plot.rectY()` combined with `Plot.binX()` for histograms
// - `Plot.dot()` with the transform `Plot.dodgeY()` for distributions point by point, and `Plot.areaX()` for density curves
// - `Plot.ruleX()`, `Plot.ruleY()` and `Plot.link()` for error bars and segments
// - `Plot.geo()` for maps
// - etc.
//
// There are several encoding channels:
//
// - the position `x` and `y`
// - the size `r` (the radius of the points)
// - the shape of the points `symbol`
// - the colour, which can be discrete or continuous:
//   - `stroke`, for the colour of the outlines
//   - `fill`, for the colour of the fill
// - the transparency `fillOpacity` and `strokeOpacity`
// - and other specialized types you'll find in the documentation of the marks
//
// The types of marks and their channels are described in the [documentation of Plot](https://observablehq.com/plot/), which is worth keeping open next to your notebook.
//
// #### Facets
//
// In Plot, facets are a special type of encoding used to define grids of figures. They take two channels:
//
// - `fx`, a categorical variable that splits the figure into several figures placed side by side, in columns;
// - `fy`, a categorical variable that splits the figure into several figures stacked in rows.
//
// Used together, `fx` and `fy` form a grid.

// %% [javascript]
Plot.plot({
  color: { legend: true },
  marks: [
    Plot.dot(abalone, {
      x: "LongestShell", y: "ShellWeight", fx: "Type",
      stroke: "Type", r: "Rings", strokeOpacity: 0.5
    })
  ]
})

// %% [markdown]
// To discretize a continuous variable into ordered categories, we calculate a new column. Here, each abalone falls into a class of 5 rings, from 0 to 30: the class `(5,10]` holds the abalones with more than 5 rings and at most 10. Plot sorts categories in alphabetical order, which would place `(10,15]` before `(5,10]`: the option `domain` of the scale `fx` gives the order of the classes.

// %% [javascript]
const ringClass = (rings) => {
  const upper = Math.ceil(rings / 5) * 5;
  return `(${upper - 5},${upper}]`;
};
const ringClasses = Array.from({ length: 6 }, (_, i) => 5 + 5 * i).map(ringClass);
Plot.plot({
  height: 420,
  fx: { domain: ringClasses, label: "Rings" },
  marks: [
    Plot.frame({ stroke: "#ddd" }),
    Plot.dot(abalone, {
      x: "LongestShell", y: "ShellWeight",
      fx: (d) => ringClass(d.Rings), fy: "Type",
      stroke: "Type", strokeOpacity: 0.5, r: 1.5
    })
  ]
})

// %% [markdown]
// The facets share the same axes, with the same dimensions. Such a representation lets us compare the facets on the same scale. Unlike some other libraries, Plot doesn't let each facet have its own axes: if the ranges of the panels differ too much, draw separate figures.
//
// **Exercise**. Customize the figure of the abalones by replacing the variables and reorganizing the facets.
//
// ### Several sources of data
//
// The data to generate a figure may come from several tables. In Plot, each mark receives its own table: the figure doesn't have a default table. Let's add three abalones measured at a site A, marked with large crosses.

// %% [javascript]
const abaloneSiteA = [
  { LongestShell: 0.3, ShellWeight: 0.05 },
  { LongestShell: 0.8, ShellWeight: 0.81 },
  { LongestShell: 0.7, ShellWeight: 0.77 }
];
Plot.plot({
  color: { legend: true },
  marks: [
    Plot.dot(abalone, {
      x: "LongestShell", y: "ShellWeight",
      stroke: "Type", r: "Rings", strokeOpacity: 0.5
    }),
    Plot.dot(abaloneSiteA, {
      x: "LongestShell", y: "ShellWeight",
      symbol: "times", r: 8, stroke: "black", strokeWidth: 2
    })
  ]
})

// %% [markdown]
// ### Exporting with style
//
// Plot's default style is sober: no background, no grid. The option `grid: true` adds a grid, and the option `style` adjusts the rendering, such as the size of the characters. The details are in the [documentation of Plot](https://observablehq.com/plot/features/plots).
//
// You can also customize the titles of the axes (`label` in the options of the scales `x` and `y`) or of the figure (`title`, and `subtitle` or `caption`). Titles accept Unicode characters, which allow exponents: `"Dose (kg ha⁻¹)"`. It's also sometimes appropriate to specify the limits of the axes, with the option `domain` of the scales, for example `x: { domain: [0, 1] }`.
//
// To export a figure, `save("figures/abalone.svg", chart)` writes it in the SVG format, as for D3. The resolution of a figure meant for publication is typically more than 300 dpi: the SVG file can be exported in PNG at this resolution from Inkscape.

// %% [javascript]
const abaloneChart = Plot.plot({
  title: "Abalone",
  grid: true,
  style: { fontSize: "14px" },
  x: { domain: [0, 1], label: "Longest shell (mm / 200)" },
  y: { label: "Shell weight (g / 200)" },
  color: { legend: true },
  marks: [
    Plot.dot(abalone, {
      x: "LongestShell", y: "ShellWeight",
      stroke: "Type", r: "Rings", strokeOpacity: 0.5
    })
  ]
});
abaloneChart

// %% [markdown]
// We'll now cover different types of figures, accessible through different marks:
//
// - scatter plots
// - line charts
// - histograms
// - distributions, point by point and as density curves
// - means and their uncertainty
// - bar charts
//
// ### Scatter plots
//
// The previous example is a scatter plot, which we generated with the mark `Plot.dot()`, already well introduced. Exploring these data showed that the weight of the shell grows faster than its length: roughly as the cube of the length, as expected of a volume. It's clear that the juvenile abalones (type I) are smaller and lighter, but we'll probably have to carry out statistical tests to check whether there are differences between males and females.
//
// The figure being very crowded, we used strategies to lighten it, with transparency and facets. Adding a small random shift in x or in y to each point, called *jitter*, can help appreciate the scatter of the points. Plot has no jitter mark: we add the shift to the channels ourselves.

// %% [javascript]
const jitterRng = proba.createRng(2);
const shiftX = () => proba.uniform.sample({ low: -0.05, high: 0.05 }, jitterRng);
const shiftY = () => proba.uniform.sample({ low: -0.1, high: 0.1 }, jitterRng);
Plot.plot({
  color: { legend: true },
  marks: [
    Plot.dot(abalone, {
      x: (d) => d.LongestShell + shiftX(),
      y: (d) => d.ShellWeight + shiftY(),
      stroke: "Type", r: "Rings", strokeOpacity: 0.5
    })
  ]
})

// %% [markdown]
// In this case, the jitter blurs the curve more than it helps: shifts of up to 0.1 are large next to weights that run from 0 to 1, and some juveniles end up with a negative weight. A smaller jitter would still be useful: 1,091 abalones have the same length and the same weight as another abalone of the table, and their points hide each other. Let's remember it for later.
//
// ### Line charts
//
// Lines are used to express links between a sequence of information. In most cases, it's a sequence of information in time, called time series. On the other hand, lines should be avoided if the sequence between the variables isn't obvious. We'll use a table of R on the growth of orange trees.

// %% [javascript]
const orange = await fetch(`${courseData}/orange.csv`)
  .then((response) => response.text())
  .then((text) => aq.fromCSV(text).objects());
orange.slice(0, 3)

// %% [markdown]
// The first column gives the number of the measured tree, the second its age, in days, and the third its circumference, in millimetres. The mark `Plot.line()` draws the trend of the circumference according to the age. By encoding the colour of the line to the tree, we draw one line for each of them.

// %% [javascript]
Plot.plot({
  color: { legend: true, type: "categorical" },
  marks: [
    Plot.line(orange, { x: "age", y: "circumference", stroke: "Tree", marker: "circle" })
  ]
})

// %% [markdown]
// The legend shows the tree numbers in increasing order: Plot sorts the categories in their natural order. In R, the same table comes with the trees in another order, 3, 1, 5, 2 and 4, the order of their final circumference, which makes the legend follow the lines from bottom to top. The order of the categories is information, and you choose it with the option `domain` of the scale. Let's calculate it.

// %% [javascript]
const treeOrder = [...Map.groupBy(orange, (d) => d.Tree)]
  .map(([tree, rows]) => [tree, ds.core.math.max(rows.map((d) => d.circumference))])
  .sort((a, b) => a[1] - b[1] || a[0] - b[0])
  .map(([tree]) => tree);
treeOrder

// %% [javascript]
Plot.plot({
  color: { legend: true, type: "categorical", domain: treeOrder },
  marks: [
    Plot.line(orange, { x: "age", y: "circumference", stroke: "Tree", marker: "circle" })
  ]
})

// %% [markdown]
// ### Histograms
//
// A histogram splits the x axis into increments, then presents on the y axis the number of data found in each increment. In Plot, the transform `Plot.binX()` counts the observations of each increment, and the mark `Plot.rectY()` draws them.
//
// Let's go back to our snails. How would you present the length of the shell according to the variable `Type`? With colours or facets? With colours, Plot stacks the bars of the three types.

// %% [javascript]
Plot.plot({
  color: { legend: true },
  marks: [
    Plot.rectY(abalone, Plot.binX({ y: "count" }, { x: "LongestShell", fill: "Type" })),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// We can't see much. Let's try facets instead.

// %% [javascript]
Plot.plot({
  marks: [
    Plot.rectY(abalone, Plot.binX({ y: "count" }, { x: "LongestShell", fy: "Type" })),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// The facets now clearly distinguish the distribution of the lengths of the juveniles. The option `thresholds` sets the number of increments, which can be very useful when exploring data.

// %% [javascript]
Plot.plot({
  marks: [
    Plot.rectY(abalone, Plot.binX(
      { y: "count" },
      { x: "LongestShell", fy: "Type", thresholds: 60, inset: 0.5 }
    )),
    Plot.ruleY([0])
  ]
})

// %% [markdown]
// The number of increments is a parameter that shouldn't be underestimated. As proof, this [tweet by Nick Strayer](https://twitter.com/NicholasStrayer/status/1026893778404225024):
//
// > Histograms are fantastic, but make sure your bin-width/number is chosen well. This is the _exact_ same data, plotted with different bin-widths. Notice that the pattern doesn't necessarily get clearer as bin num increases.
//
// **Exercise**. Change the title of the x axis, as well as its limits. Can you colour the inside of the bars in blue?
//
// ### Showing every observation
//
// A histogram depends on its increments, and a boxplot reduces a distribution to five numbers, the median, the two quartiles and the ends of the whiskers. Two humps, a gap or a handful of observations can give the same box. When the observations aren't too numerous, show them all.
//
// The transform `Plot.dodgeY()` places the points side by side, without overlap, like bees in a swarm (a *beeswarm* plot). Each point is a flower of iris, placed according to the length of its petals. The colours come from the palette of Okabe and Ito, presented above.

// %% [javascript]
const okabeIto = ["#E69F00", "#56B4E9", "#009E73", "#F0E442", "#0072B2", "#D55E00", "#CC79A7", "#000000"];
Plot.plot({
  height: 300,
  marginLeft: 80,
  x: { label: "Petal length (cm)" },
  fy: { label: null, axis: "left" },
  color: { range: okabeIto },
  marks: [
    Plot.dot(iris, Plot.dodgeY({ anchor: "middle", x: "petalLength", fy: "species", fill: "species", r: 3 }))
  ]
})

// %% [markdown]
// The 50 setosas have petals from 1.0 to 1.9 cm, well apart from the two other species. The versicolors (3.0 to 5.1 cm) and the virginicas (4.5 to 6.9 cm) overlap. The points pile up in columns because the lengths were measured to the nearest millimetre.
//
// With thousands of observations, the points cover each other, and a **density curve** takes over. It places a small bell curve on each observation, and adds them up. The width of the bells, the *bandwidth* $h$, plays the role of the increments of a histogram. A common choice is the rule of thumb of Silverman, $h = 1.06\,s\,n^{-1/5}$, where $s$ is the standard deviation and $n$ the number of observations. Drawn symmetrically around an axis, the density curve becomes a *violin*. Let's draw the length of the shells of the 4,177 abalones.

// %% [javascript]
const densityCurve = (values, grid) => {
  const h = 1.06 * ds.core.math.sd(values) * values.length ** -0.2; // Silverman's rule of thumb
  return grid.map((x) => ({
    x,
    density: ds.core.math.mean(values.map((v) => proba.normal.pdf(x, { mu: v, sigma: h })))
  }));
};
const shellGrid = Array.from({ length: 81 }, (_, i) => i / 80); // from 0 to 1
const abaloneTypes = ["I", "F", "M"];
const violins = abaloneTypes.flatMap((type) =>
  densityCurve(abalone.filter((d) => d.Type === type).map((d) => d.LongestShell), shellGrid)
    .map((d) => ({ ...d, type }))
);
Plot.plot({
  height: 360,
  fx: { domain: abaloneTypes, label: "Type" },
  x: { axis: null },
  y: { label: "Longest shell (mm / 200)", grid: true },
  color: { range: okabeIto },
  marks: [
    Plot.areaX(violins, {
      y: "x", x1: (d) => -d.density, x2: (d) => d.density,
      fx: "type", fill: "type", fillOpacity: 0.8
    })
  ]
})

// %% [markdown]
// The juveniles have shorter shells, with a median of 0.435 against 0.58 for the males and 0.59 for the females. Males and females have nearly the same distribution. Theirs stretch towards small shells, while the juveniles' is nearly symmetric.
//
// **Exercise**. Multiply the bandwidth by 0.3, then by 3. Which features of the distributions survive both changes?
//
// ### Means and their uncertainty
//
// A bar topped with an error bar, sometimes called a *dynamite plot*, is the most common way of showing means in scientific articles, and one of the worst. [Weissgerber et al. (2015)](https://doi.org/10.1371/journal.pbio.1002128) showed that very different data give the same bars. The bar hides the number of observations and their distribution, and the error bar can be a standard deviation, a standard error or a confidence interval, three different things that captions often forget to name. The figure of the flowering stems in Chapter 3 is one of these bars.
//
// Show the observations, then add the mean and its uncertainty, and name it. Below, each pale point is a flower, the black point is the mean of its species, and the line is the 95% confidence interval of the mean, calculated with the *t* distribution (we'll see it in Chapter 5).

// %% [javascript]
const petalMeans = Object.entries(Object.groupBy(iris, (d) => d.species)).map(([species, rows]) => {
  const values = rows.map((d) => d.petalLength);
  const n = values.length;
  const mean = ds.core.math.mean(values);
  const t = proba.studentT.quantile(0.975, { nu: n - 1, mu: 0, sigma: 1 });
  const half = t * ds.core.math.sd(values) / Math.sqrt(n);
  return { species, n, mean, low: mean - half, high: mean + half };
});
Plot.plot({
  height: 300,
  marginLeft: 80,
  x: { label: "Petal length (cm)" },
  y: { axis: null },
  fy: { label: null, axis: "left" },
  color: { range: okabeIto },
  marks: [
    Plot.dot(iris, Plot.dodgeY({
      anchor: "middle", x: "petalLength", fy: "species", fill: "species", r: 3, fillOpacity: 0.35
    })),
    // y: () => 0 puts the interval and the mean on the middle line of each facet
    Plot.ruleY(petalMeans, { fy: "species", y: () => 0, x1: "low", x2: "high", strokeWidth: 3 }),
    Plot.dot(petalMeans, { fy: "species", y: () => 0, x: "mean", fill: "black", r: 5 })
  ]
})

// %% [markdown]
// The intervals are narrow. With 50 flowers per species, the mean is known to within 0.05 cm for the setosas (from 1.41 to 1.51 cm) and to within 0.16 cm for the virginicas (from 5.40 to 5.71 cm), while their flowers spread over a centimetre or more. The interval of the setosas hides behind its mean. A confidence interval describes the uncertainty about the mean, not the spread of the observations, and it narrows as the number of observations grows.
//
// Readers interpret intervals poorly, and research on the visualization of uncertainty proposes figures that show it as counts. A *quantile dot plot* draws, for example, 20 dots, each standing for 5% of the probability, and the reader counts the chances. [Kay et al. (2016)](https://doi.org/10.1145/2858036.2858558) found that readers estimated probabilities more consistently with it than with a density curve. *Hypothetical outcome plots* show random draws one after the other, as an animation, and [Hullman et al. (2015)](https://doi.org/10.1371/journal.pone.0142444) found that readers judged with them which of two variables was larger more accurately than with error bars or violins. Chapter 6 gives thousands of such draws.
//
// ### Bar charts
//
// Bar charts represent a continuous variable associated with a category. The bars are generally horizontal and ordered. We'll come back to it at the end of this chapter, but remember for now that in all cases, bar charts must include zero to avoid misinterpretations.
//
// For bar charts, we'll use data from the International Union for Conservation of Nature [distributed by the OECD](https://stats.oecd.org/Index.aspx?DataSetCode=WILD_LIFE). The file starts with an invisible character (a *byte order mark*) that would end up in the name of the first column: we remove it before reading the table.

// %% [javascript]
const threatened = await fetch(`${rData}/WILD_LIFE_14012020030114795.csv`)
  .then((response) => response.text())
  .then((text) => aq.fromCSV(text.replace(/^﻿/, ""), {
    parse: { "Flag Codes": String, Flags: String } // mostly empty columns, kept as text
  }).objects());
threatened.slice(0, 2)

// %% [markdown]
// The exercise consists in creating a horizontal bar chart of the number of critically endangered vascular plants for the 10 countries that have the most. I'll carry out a few operations on this table to end up with a table we can conveniently chart. We filter the table to obtain the number of critically endangered vascular plants, sum the species of each country, place them in descending order and finally select the first 10. As you can see, creating figures is closely linked to handling tables!

// %% [javascript]
const critical = [...Map.groupBy(
  threatened.filter((d) => d.IUCN === "CRITICAL" && d.SPEC === "VASCULAR_PLANT"),
  (d) => d.Country
)]
  .map(([country, rows]) => ({ country, species: ds.core.math.sum(rows.map((d) => d.Value)) }))
  .sort((a, b) => b.species - a.species)
  .slice(0, 10);
critical

// %% [markdown]
// The United States come first with 1,222 species, ahead of Japan (525) and Canada (315). The first type of bar chart we'll cover is obtained with the mark `Plot.barY()`.

// %% [javascript]
Plot.plot({
  marks: [Plot.barY(critical, { x: "country", y: "species" }), Plot.ruleY([0])]
})

// %% [markdown]
// This figure can be improved. The bars are vertical, and the names of the countries, in alphabetical order, run into each other. Remember that Plot sorts the categories in alphabetical order if no other order is specified. We can change the order with the option `sort` of the mark, which orders the y axis according to the values of x (`sort: { y: "-x" }`, in descending order). To turn the figure, we swap x and y, with `Plot.barX()`.

// %% [javascript]
Plot.plot({
  marginLeft: 110,
  marks: [
    Plot.barX(critical, { x: "species", y: "country", sort: { y: "-x" } }),
    Plot.ruleX([0])
  ]
})

// %% [markdown]
// The transform `Plot.groupY()` is a shortcut to count the occurrences of a single variable. For example, in the table `abalone`, the number of times each level of the variable `Type` appears.

// %% [javascript]
Plot.plot({
  marks: [
    Plot.barX(abalone, Plot.groupY({ x: "count" }, { y: "Type" })),
    Plot.ruleX([0])
  ]
})

// %% [markdown]
// Personally, I like to go through segments, with the mark `Plot.ruleY()`. This gives me the flexibility to set the width of the line and to add a point at the end to make it a [lollipop chart](https://www.data-to-viz.com/graph/lollipop.html). I also take the opportunity to add text (shifted horizontally) and to extend the limits to make sure the numbers show up well.

// %% [javascript]
Plot.plot({
  marginLeft: 110,
  x: { domain: [0, 1300], grid: true },
  y: { domain: critical.map((d) => d.country) },
  marks: [
    Plot.ruleY(critical, { y: "country", x1: 0, x2: "species", strokeWidth: 2 }),
    Plot.dot(critical, { y: "country", x: "species", r: 5, fill: "black" }),
    Plot.text(critical, { y: "country", x: "species", text: "species", dx: 10, textAnchor: "start" })
  ]
})

// %% [markdown]
// Bar charts can be placed in relation with others. Let's repeat our previous handling of the data, but including all the countries, for the three levels of alert, for fish. We also calculate the total of each country, to order the countries.

// %% [javascript]
const levels = ["CRITICAL", "ENDANGERED", "VULNERABLE"];
const fish = [...Map.groupBy(
  threatened.filter((d) => levels.includes(d.IUCN) && d.SPEC === "FISH_TOT"),
  (d) => d.Country
)].flatMap(([country, rows]) =>
  [...Map.groupBy(rows, (d) => d.IUCN)].map(([level, levelRows]) =>
    ({ country, level, species: ds.core.math.sum(levelRows.map((d) => d.Value)) })));
const fishCountries = [...Map.groupBy(fish, (d) => d.country)]
  .map(([country, rows]) => [country, -ds.core.math.sum(rows.map((d) => d.species))])
  .sort((a, b) => a[1] - b[1] || (a[0] < b[0] ? -1 : 1))
  .map(([country]) => country);
({ countries: fishCountries.length, first: fishCountries.slice(0, 3) })

// %% [markdown]
// The table holds 26 countries. Brazil comes first, ahead of Japan and Mexico. To place the bars of the three levels side by side, we split each country into a small facet (`fy`) in which the levels take the y position.

// %% [javascript]
Plot.plot({
  height: 900,
  marginLeft: 120,
  color: { legend: true },
  fy: { domain: fishCountries, label: null },
  y: { axis: null },
  marks: [
    Plot.barX(fish, { x: "species", y: "level", fy: "country", fill: "level" }),
    Plot.ruleX([0])
  ]
})

// %% [markdown]
// It's sometimes more practical to use facets for the levels.

// %% [javascript]
Plot.plot({
  height: 560,
  marginLeft: 120,
  y: { domain: fishCountries, label: null },
  marks: [
    Plot.barX(fish, { x: "species", y: "country", fx: "level" }),
    Plot.ruleX([0])
  ]
})

// %% [markdown]
// To perfect this figure, we could order the countries separately in each facet, but Plot uses the same y axis for all the facets, and let's not wander too far.
//
// ## Figures as a tool for exploring data
//
// <img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_ggplot2_exploratory.png" alt="Exploring data, drawing by Allison Horst" width="450">
//
// *Exploring data, a drawing by [Allison Horst](https://allisonhorst.com/).*
//
// Most of the figures you'll create won't be meant for publication, but will serve as a tool for exploring data. The datasaurus data set, presented at the beginning of the chapter, lets us grasp the importance of graphical tools to understand data properly.
//
// Let's first project the x and y coordinates on a figure.

// %% [javascript]
Plot.plot({
  aspectRatio: 1,
  marks: [Plot.dot(datasaurus, { x: "x", y: "y", r: 2 })]
})

// %% [markdown]
// This figure could look like a binormal distribution, or *a shotgun blast in a barn door*. But we see data aligned, sometimes in straight lines, sometimes in the shape of an ellipse. The table `datasaurus` has an additional column of information. Let's use it as a category to generate different colours.

// %% [javascript]
Plot.plot({
  aspectRatio: 1,
  color: { legend: true },
  marks: [Plot.dot(datasaurus, { x: "x", y: "y", r: 2, fill: "dataset" })]
})

// %% [markdown]
// It's not really clearer. Plot's default palette has 10 colours: with 13 groups, three colours are used twice, and the colours no longer identify the groups. There are, however, shapes emerging, such as ellipses and lines. And if I look closely, I see a star. Could the categories be better used if we split them into facets instead of colours? Plot places the facets in a single row or column. To wrap 13 facets on several rows, we calculate the column and the row of each group ourselves, and write the name of the group at the top of its facet. The option `aspectRatio: 1` gives the two axes the same scale.

// %% [javascript]
const datasets = [...new Set(datasaurus.map((d) => d.dataset))];
const column = (name) => datasets.indexOf(name) % 5;
const row = (name) => Math.floor(datasets.indexOf(name) / 5);
Plot.plot({
  aspectRatio: 1,
  marginTop: 30,
  fx: { axis: null },
  fy: { axis: null, padding: 0.2 },
  marks: [
    Plot.frame({ stroke: "#ddd" }),
    Plot.dot(datasaurus, {
      x: "x", y: "y", r: 1,
      fx: (d) => column(d.dataset), fy: (d) => row(d.dataset)
    }),
    Plot.text(datasets, {
      text: (d) => d, fx: column, fy: row,
      frameAnchor: "top", lineAnchor: "bottom", dy: -4
    })
  ]
})

// %% [markdown]
// There you go! Interestingly, neither the statistics nor the clustering algorithms would have helped us tell the groups apart!
//
// ### Interactive figures!
//
// Figures are traditionally static images. However, figures that don't depend on paper can be used in a different way, by adding a layer of interaction. In Plot, the option `tip: true` of a mark displays the values of the point closest to the pointer. Move your pointer over the lollipops.

// %% [javascript]
Plot.plot({
  marginLeft: 110,
  x: { domain: [0, 1300], grid: true },
  y: { domain: critical.map((d) => d.country) },
  marks: [
    Plot.ruleY(critical, { y: "country", x1: 0, x2: "species", strokeWidth: 2 }),
    Plot.dot(critical, { y: "country", x: "species", r: 6, fill: "black", tip: true })
  ]
})

// %% [markdown]
// You don't need an account with a service to publish an interactive figure: a notebook opened from GitHub, as this one, is already a web page, and its figures remain interactive for whoever opens it.
//
// ### Going further with Plot
//
// Plot is an elegant and versatile library. It still has many limitations, such as the shared axes of the facets and the absence of a legend for the size of the points. For what Plot doesn't do, D3 does everything, imperatively.
//
// - [Claus O. Wilke](https://clauswilke.com/) is a professor of integrative biology at the University of Texas at Austin. His book [Fundamentals of Data Visualization](https://clauswilke.com/dataviz/) is a theoretical and practical guide to data visualization. Its examples were made with R, but its advice applies to any tool.
// - The site [data-to-viz.com](https://www.data-to-viz.com/) helps you choose the figure to create according to your data.
// - The site [d3-graph-gallery.com](https://d3-graph-gallery.com/) offers recipes to create figures with D3.
// - The [documentation of Plot](https://observablehq.com/plot/) shows an example for each mark and each option.
//
// ## Extra: specific rules
//
// > Bad charts can arise because of ignorance of course, but frequently they exist for the same reason verbal or written bullshit does. Sometimes people don't care how they're presenting data as long as it makes their point, and sometimes they don't care how confusing it is as long as they look impressive. — BS King, [Calling BS Read-Along Week 6: Data Visualization](https://graphpaperdiaries.com/2017/04/09/calling-bs-read-along-week-6-data-visualization/)
//
// A visual representation is a sharp tool that can present a true state of the data as well as a misleading perspective. Quite often, one or more of the 5 qualities aren't respected. Opportunities for error abound. For now, let's note a few specific rules.
//
// ### Don't truncate the $y$ axis needlessly
//
// Truncating the vertical axis can lead to false conclusions.
//
// <img src="https://i2.wp.com/flowingdata.com/wp-content/uploads/2015/08/bar-plots1.png?w=1800" alt="Effects on perception of using different baselines" width="650">
//
// *Effects on perception of using different baselines. Source: Yau (2015), [Real Chart Rules to Follow](https://flowingdata.com/2015/08/11/real-chart-rules-to-follow/).*
//
// The rule seems simple: bar charts (used to represent a magnitude) should always show zero, and line charts (used to present trends) don't necessarily require zero ([Bergstrom and West, Calling bullshit: Misleading axes on graphs](https://callingbullshit.org/tools/tools_misleading_axes.html)). But zero isn't always tied to a particular quantity, for example a temperature or a log-ratio. Moreover, with a line chart we can always magnify trends by zooming in on a variation that is, all in all, minor. So we end up less with a rule than with a quality of a good figure, in particular Cairo's quality no. 1: offering an honest representation of the data. For example, Nathan Yau, author of the blog Flowing Data, [suggests](https://flowingdata.com/2015/08/31/bar-chart-baselines-start-at-zero/) presenting results relative to the initial measurement. That's what was done to generate the figure of Michael Mann et al., above, where zero corresponds to the mean of the temperatures recorded between 1961 and 1990.
//
// It can be tempting to truncate the $y$ axis when we want to superimpose two vertical axes. Often, using several vertical axes brings a perception of causality in situations of [spurious correlations](https://www.tylervigen.com/spurious-correlations). We shouldn't use several vertical axes.
//
// ### Use proportional ink
//
// This rule was proposed by Edward Tufte in *The Visual Display of Quantitative Information*. One of the reasons we avoid truncating the $y$ axis, particularly for bar charts, is that the area representing a measurement (the quantity of "ink" needed to draw it) should be proportional to its magnitude. Bar charts are particularly sensitive to this rule, since the width of the bars can amplify the area they occupy. Two solutions in this case: (1) use thin bars or (2) prefer "dot charts" (not to be confused with scatter plots).
//
// The ink may well be proportional, but the difficulty humans have in comparing the size of circles, and *a fortiori* the size of parts of circles, gives little advantage to pie charts, often used to illustrate proportions. Nathan Yau [suggests](https://flowingdata.com/2015/08/11/real-chart-rules-to-follow/) using them with suspicion and exploring [other options](https://flowingdata.com/2009/11/25/9-ways-to-visualize-proportions-a-guide/).
//
// <img src="https://i0.wp.com/flowingdata.com/wp-content/uploads/2015/08/pies.png?w=1800&ssl=1" alt="Pie charts compared" width="650">
//
// To compare two proportions, an interesting avenue is the slope chart, suggested in particular by [Ann K. Emery](https://annkemery.com/essentials/).
//
// <img src="https://cdn.jsdelivr.net/gh/essicolo/ecologie-mathematique-R@master/images/03_ann-emery-slope-chart.png" alt="A slope chart by Ann K. Emery" width="500">
//
// By extension, the slope chart becomes a line chart when several types of proportions are compared, or when proportions evolve along continuous data.
//
// In the same way, [bubble charts](https://datavizcatalogue.com/methods/bubble_chart.html) shouldn't represent quantities, but rather put data in context: the area of a circle doesn't let us grasp the population of a country, but lets us roughly compare the population of a country with that of the others.
//
// ### Publish your data
//
// You may have already leafed through an article and wanted access to the data included in a figure. There are tools to digitize figures to extract their data. But the process is tedious, long, and often imprecise. More and more, researchers are encouraged to publish their data and their calculations. A figure exported as an image should be accompanied by the data and the calculations used to generate it. A notebook goes further: the figure, its data and the code that links them travel together, and anyone can open it and repeat the calculation.
//
// ### Visit Junk Charts from time to time
//
// The statistician and blogger Kaiser Fung works daily at proposing improvements to bad figures on his blog [Junk Charts](https://junkcharts.typepad.com/).
//
// ## Exercises
//
// 1. Draw the histogram of the length of the shells of the juvenile abalones with 5, 20 and 100 increments. Which statements about the distribution hold with all three, and which depend on the number of increments?
// 2. An assistant hands you the vertical bar chart of the critically endangered vascular plants, with a y axis that starts at 100. What do you change, and why?
// 3. A colleague shows you only the table of means, standard deviations and correlations of the 13 groups of `datasaurus`, and concludes that the groups come from the same process. What would you ask to see?
// 4. A report superimposes, with two vertical axes, the number of threatened fish species of a country and its fishing effort, and concludes that fishing threatens the fish. Which of Cairo's five qualities does the figure fail, and what figure would you draw instead?
// 5. Redraw the lollipop chart for the critically endangered birds (`SPEC` equal to `"BIRD"`). Check the value of the first country against the table before you show the figure to anyone.
