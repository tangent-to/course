// ---
// title: 01 - Reading code and notebooks
// id: course-01-reading-code
// ---

// %% [markdown]
// # Reading code and notebooks
//
// By the end of this chapter, you'll be able to:
//
// - place data science in relation to statistics
// - work in a notebook that runs in your browser
// - carry out basic operations in JavaScript
// - tell apart the main types of objects: numbers, text, booleans, arrays, objects and tables
// - write a function, a loop and a condition
// - load a package
// - check a piece of code, whoever wrote it
//
// A data science project has three main steps. First, you **collect the data** and compile them properly. This can mean downloading existing data, running an experiment or carrying out a survey. Compiling the data in a format that can be imported used to be a long and tedious task, but now AI assistants can help a lot. Then, you **investigate the data**: you visualize them, fit models and test hypotheses. Finally, you **communicate the results**, the knowledge that emerges from your analysis, in visual and narrative form, *in a language suited to the person listening to you*, whether an expert or a novice, a reviewer or a manager ([Grolemund and Wickham, 2018](https://r4ds.had.co.nz/introduction.html)).
//
// Yes, you'll need to write code, or at least to read it. But as I said in the introduction, this isn't a programming course, and I'll favour intuitive approaches.
//
// ## Statistics or data science?
//
// According to [Whitlock and Schluter (2015)](http://whitlockschluter.zoology.ubc.ca/), statistics is the study of methods to describe and measure aspects of nature from samples. For [Grolemund and Wickham (2018)](https://r4ds.had.co.nz/introduction.html), data science is an exciting discipline that turns raw data into understanding, insight and knowledge. Yes, they really wrote thisL *exciting* - and I do agree, it really is. The difference between statistics and data science is subtle, and some people see only a difference of tone.
//
// > Data Science is statistics on a Mac. ([Big Data Borat](https://twitter.com/BigDataBorat/status/372350993255518208), 2013)
//
// Confined to its traditional applications, statistics is devoted to the design of experiments and to tests of hypotheses. Data science is less linear, in particular during the analysis, where new questions, hence new hypotheses, can arise as the analysis proceeds. This happens more when we face many observations on which many variables were measured.
//
// The amount of data we have access to today, thanks to measuring and storage technologies that cost relatively little, makes data science a particularly attractive discipline, not to say a [sexy](https://hbr.org/2012/10/data-scientist-the-sexiest-job-of-the-21st-century) one.
//
// ## Getting started with JavaScript
//
// JavaScript was created in 1995 to make web pages interactive. It now runs in every web browser, and it's one of the most widely used programming languages in the world. Like R and Python, it's a dynamic language. The code can be run line by line or block by block, a major advantage for work that calls for frequent interactions with the data.
//
// A programming language is learned a little like a spoken language. At first, the code may seem incomprehensible, and in front of the keyboard, you don't quite know how to express what you want. As you learn, the symbols, the functions and the style become familiar, and you slowly learn to translate into code what you want to do. As a language is learned by speaking it in everyday life, a programming language is best learned by solving your own problems.
//
// ## Your working environment
//
// The chapters of this course are notebooks that run in [tangent/note](https://note.tangent.to), in your browser. A notebook is a sequence of **cells**. A text cell, like this one, explains. A code cell contains instructions. To run a code cell, place your cursor in it and press `Ctrl + Enter` (`Cmd + Enter` on a Mac), or `Shift + Enter` to run it and move to the next cell. When the last line of a cell is an expression, the notebook displays its value below the cell.
//
// tangent/note is similar to [Observable](https://observablehq.com) notebooks, but designed for git workflows. It is also similat to Jupyter, Marimo, and other notebook technologies that emerged through the years.
//
// If you are working on note.tangent.to, your notebooks are saved in your browser's cache. A browser can clear its storage, so save a copy of the notebooks you care about.
//
// ## First steps
//
// JavaScript doesn't work with menus, by dancing a mouse to a music of clicks. You'll enter instructions with your keyboard, which you'll learn by heart as you go, or find by asking an agent or searching the internet. In my experience, when I work in a notebook, I always have a browser and an AI tab open, ready for a question.
//
// The steps that follow are first steps. They won't make you a black belt in programming. Most people who program learned by practising on their own data, by running into obstacles, and by learning how to overcome them or get around them.
//
// Let's see if JavaScript is as free as people say.
//
// > "Freedom is the freedom to say that two plus two make four. If that is granted, all else follows." George Orwell, *1984*

// %% [javascript]
2 + 2

// %% [markdown]
// And there you go.
//
// Mathematical operations are carried out as you'd expect. To display several results from the same cell, we gather them in an object, between braces, each under a name of our choice.

// %% [javascript]
({ subtraction: 67.1 - 43.3, product: 2 * 4, division: 1 / 2, power: 2 ** 4 });

// %% [markdown]
// The object is wrapped in parentheses. Without them, JavaScript reads a brace at the start of a line as the start of a block of code, not as an object, and the cell fails with the error `unexpected token: ':'` - which doesn't really help.
//
// The subtraction gives 23.799999999999997 instead of 23.8. Computers store numbers in base 2, in which 67.1 and 43.3 can't be written exactly, and the small error shows. Some languages hide it by rounding what they display, but the error is still there. It is inherent to the float64 format, which encodes every number in 64 `0`s and `1`s.
//
// The exponent is written `**`. In Excel and in R, it's written `^`, but in JavaScript, `^` means something else entirely: `2 ^ 4` gives 6, without an error message. This is the kind of trap you'll learn to recognize.
//
// JavaScript doesn't read what follows the characters `//`, which lets you comment your code. The spaces around the operators don't mean anything to JavaScript either, but they make the code easier to read.
//
// Assigning objects to names is fundamental in programming. In JavaScript, we write `const`, the name, `=` and the value. `const` means that the variable can't be reassigned, which is a good thing to avoid confusions on it's meaning. You might encounter variables defined such as `let a = 1;`, which allows reassignment, but in data science, I highly recommand `const`.

// %% [javascript]
const treeYield = 50; // apples per tree
const treeCount = 300; // trees
const appleCount = treeYield * treeCount;
appleCount

// %% [markdown]
// Technically, `appleCount` points to the number 15000, and we can carry out operations on it. JavaScript takes the case into account: if you type `AppleCount * 2` in a cell, you'll get the message `ReferenceError: AppleCount is not defined`. The name exists, but with a lowercase *a*.
//
// > **Note.** Error messages aren't always clear, but you'll learn to understand them. In every case, they're there to help you. Read them carefully!
//
// A name must start with a letter and can't contain spaces or reserved characters such as `+` or `*`. In JavaScript, the convention is to join the words of a name by capitalizing each word after the first, as in `treeYield`.
//
// Like most programming languages, JavaScript follows the usual priority of mathematical operations.

// %% [javascript]
10 - 9 ** 0.5 * 2;

// %% [markdown]
// The square root of 9 is 3, times 2 is 6, and 10 minus 6 is 4.
//
// ### Types of data
//
// So far, we've used numbers. JavaScript has a single type for numbers, whether they're whole or not. A **string** of characters contains one or more symbols, between quotation marks. **Booleans** can take only two values, `true` or `false`.
//
// Let's paste two strings together, and ask for the number of characters of the result.

// %% [javascript]
const first = "Polar";
const second = "bear";
const animal = `${first} ${second}`;
({ animal, characters: animal.length })

// %% [markdown]
// Ten characters, that's right: "Polar bear", including the space. The backquotes `` ` `` define a string in which `${…}` inserts the value of a name.
//
// In scientific computing, we often ask whether a result is true or false.

// %% [javascript]
const value = 17;
({
  lessThan10: value < 10,
  greaterThan10: value > 10,
  equalTo10: value === 10,
  differentFrom10: value !== 10,
  equalTo17: value === 17,
  notEqualTo17: !(value === 17)
})

// %% [markdown]
// We've seen that `=` is reserved for assigning names. To test whether two values are equal, we use the triple equals sign, `===`, and `!==` to test whether they differ. To invert a boolean, we use the exclamation mark `!`.
//
// ### Collections of data
//
// In science, we rarely work with single values. We prefer to organize them in collections.
//
// #### Arrays
//
// In JavaScript, an **array** is a sequence of values between square brackets, separated by commas.

// %% [javascript]
const species = [
  "Petromyzon marinus",
  "Lepisosteus osseus",
  "Amia calva",
  "Hiodon tergisus"
];
({
  first: species[0],
  second: species[1],
  firstThree: species.slice(0, 3),
  count: species.length
})

// %% [markdown]
// To access an element, we write the name of the array followed by the position of the element between square brackets. Watch out: in JavaScript, the first element has position **0**, not 1. `species[0]` is the lamprey, *Petromyzon marinus*. `slice(0, 3)` returns the elements from position 0 up to position 3, excluded.
//
// To add an element, we create a new array that contains the old one, spread with `...`, followed by the new element. To change an element, we assign a new value to its position.

// %% [javascript]
const moreSpecies = [...species, "Cyprinus carpio"];
moreSpecies[2] = "Lepomis gibbosus";
moreSpecies

// %% [markdown]
// The third element, *Amia calva*, was replaced by *Lepomis gibbosus*. Note that `const` prevents us from giving the name `moreSpecies` to another array, but not from changing what's inside the array.
//
// An array can contain other arrays. An array of arrays of numbers is how we write a **matrix** in JavaScript, row by row.

// %% [javascript]
const matrix = [
  [1, 5, 9],
  [2, 6, 10],
  [3, 7, 11],
  [4, 8, 12]
];
matrix[1][2]

// %% [markdown]
// `matrix[1][2]` is the element of the second row and the third column: 10.
//
// #### Objects
//
// We already have created objects to display our results. A JavaScript **object** is a collection of *values*, each identified by a *key*. The values can be of any type, including arrays and other objects.

// %% [javascript]
const myObject = {
  species: [
    "Petromyzon marinus", "Lepisosteus osseus", "Amia calva", "Hiodon tergisus"
  ],
  site: "A101",
  weatherStations: ["746583", "783786", "856363"]
};
({ site: myObject.site, firstStation: myObject["weatherStations"][0] })

// %% [markdown]
// We access a value by its key, after a dot, or between square brackets.
//
// #### Tables
//
// Finally, the most important type of collection is the table. A table is not a formal JavaScript type, but a way to organize arrays of objects: each object is a row, and the keys of the objects are the columns. The rows are observations, and the columns are variables, and columns are the same across rows.

// %% [javascript]
const fish = [
  { species: "Petromyzon marinus", weight: 10, length: 35 },
  { species: "Lepisosteus osseus", weight: 13, length: 44 },
  { species: "Amia calva", weight: 21, length: 50 },
  { species: "Hiodon tergisus", weight: 4, length: 8 }
];
fish

// %% [markdown]
// In tangent/note, an array of objects with the same keys is displayed as a table. To extract a column, we transform each row into the value of that column with `map`. The expression `(d) => d.weight` is a small function that reads: "given a row `d`, take its `weight`". To use `map`, we need to think row-wise. To keep some rows, we use `filter` with a condition.

// %% [javascript]
({
  weights: fish.map((d) => d.weight),
  heavierThan12: fish.filter((d) => d.weight > 12)
})

// %% [markdown]
// The weights are 10, 13, 21 and 4, and two fish weigh more than 12.
//
// ### Functions
//
// When you write a name followed by parentheses, such as `fish.map(...)`, you ask JavaScript to act by calling a function. Very generally, a function transforms something into something else. The package `ds`, which we'll load in a moment, contains a function `ds.core.math.mean`, which takes a collection of numbers and returns, you guessed it, their mean.
//
// The inputs of a function are called its **arguments**. Their definitions are always available in the documentation. For `ds.core.math.mean`, the documentation says that it refuses missing values, written `null` in JavaScript, unless you give it the option `{ naOmit: true }`.
//
// You're not limited to the functions others wrote. Let's say you want a function that calculates $x^3 - 2y + a$. We need the arguments `x`, `y` and `a`, and `a` gets a default value of 10.

// %% [javascript]
const operation = (x, y, a = 10) => x ** 3 - 2 * y + a;
({ withA: operation(2, 3, 1), withoutA: operation(2, 3) })

// %% [markdown]
// With `a = 1`, we get $8 - 6 + 1 = 3$. Without `a`, the function uses its default value, and returns 12.
//
// Such a function isn't very useful. But your own functions will let you avoid repeating the same operation many times in a workflow, which avoids writing too much code, and therefore potential errors. Personally, I use functions mostly to generate custom figures.
//
// ### Loops
//
// Loops let you carry out the same sequence of operations on several objects. Let's say we want the result of our operation for parameters that we store in a table.

// %% [javascript]
const params = [
  { x: 2, y: 3, a: 6 },
  { x: 4, y: 4, a: 1 },
  { x: 1, y: 8, a: 8 },
  { x: 5, y: 1, a: 2 },
  { x: 6, y: 0, a: 5 }
];
const results = [];
for (const p of params) {
  results.push(operation(p.x, p.y, p.a));
}
results

// %% [markdown]
// The `for` loop takes each row `p` of the table in turn, calculates the result, and adds it to the array `results` with `push`. The results are 8, 57, −7, 125 and 221.
//
// In JavaScript, we often replace this kind of loop by `map`, which applies a function to each row and returns the array of results. Here, we add the result as a new column of each row.

// %% [javascript]
params.map((p) => ({ ...p, result: operation(p.x, p.y, p.a) }))

// %% [markdown]
// `for` loops will let you generate in no time 10, 100 or 1000 figures, each one from a simulation with different initial conditions. Work that could take weeks in Excel can be done in a few seconds.
//
// A second tool is available for iterations: `while` loops. They repeat an operation as long as a criterion is met, which is useful when we look for a convergence. I cover them quickly, since they're rarely used in everyday workflows.

// %% [javascript]
let x = 100;
const steps = [];
while (x > 1.1) {
  x = Math.sqrt(x);
  steps.push(x);
}
steps

// %% [markdown]
// We set `x` to 100. Then, as long as `x > 1.1` is true, we replace `x` by its square root and record it. After six square roots, `x` is 1.0746, and the loop stops. We wrote `let` instead of `const`, because the value of `x` changes.
//
// ### Conditions: `if`, `else if`, `else`
//
// > If condition 1 is met, carry out the sequence of instructions 1. If condition 1 isn't met, and if condition 2 is met, carry out the sequence of instructions 2. Otherwise, carry out the sequence of instructions 3.
//
// That's how we express a sequence of conditions. Let's take the simple example of a continuous value that we classify. If $x < 10$, it's low. If $10 \leq x < 20$, it's medium. If $x \geq 20$, it's high.

// %% [javascript]
const classify = (value, limit1 = 10, limit2 = 20) => {
  if (value < limit1) {
    return "low";
  } else if (value < limit2) {
    return "medium";
  } else {
    return "high";
  }
};
[-10, 15.4, 1000].map((value) => classify(value))

// %% [markdown]
// A condition starts with `if`, followed by a test between parentheses. If the test returns `true`, the instructions between braces are carried out. Otherwise, we move on to the next one.
//
// ## Loading a package
//
// The operations of a general nature, such as square roots or arrays, are built into JavaScript. Teams have also developed packages for their specialized needs, and made them available to everyone. Packages are like the specialized apps you install on a phone. To use them, you have to open them.
//
// I generally open all the packages of a workflow at the very beginning of a notebook. In this course, we load them with `import`, followed by the name we give the package and its address. The notebook downloads the packages from the web the first time you run the cell. The number after the `@` is the version: without it, the notebook would load the latest version on the day you open it, and an analysis that worked last year could break, or give a different result without warning.

// %% [javascript]
import ds from '@tangent.to/ds@0.20.0';

// %% [markdown]
// ## Checking a piece of code
//
// Whether the code comes from a colleague, from the internet or from an AI assistant, you're the one who answers for the result. Let's take a mean with a missing value. `ds.core.math.mean(values)` stops with the message `Missing value at index 5`, and asks you to decide. With the option `{ naOmit: true }`, it leaves the missing value out. If we first convert every value to a number with `Number`, as an assistant could well do to be safe, the `null` becomes a 0, and nothing is missing anymore.

// %% [javascript]
const values = [6, 1, 7, 4, 9, null, 1];
({
  leavingOutTheMissingValue: ds.core.math.mean(values, { naOmit: true }),
  afterNumber: ds.core.math.mean(values.map(Number))
})

// %% [markdown]
// The first mean, 4.67, is calculated on the six measured values. The second, 4, includes a 0 that nobody measured. Both run without an error message, and nothing in the second result looks wrong. To catch this kind of error, test the code on a small example whose answer you know, and count how many values went into the calculation.
//
// The packages of the tangent suite come with their documentation, which you can display in the notebook. The cell below displays the documentation of the function `GLM` of `ds`, which we'll use in Chapter 5. You can also give an assistant the files `llms.txt` and `llms-full.txt` of a package, so that it works from the real documentation rather than from memory.

// %% [javascript]
await ds.help("stats.GLM")

// %% [markdown]
// ## Finally...
//
// As with a spoken language, you learn to express yourself in a programming language only by putting yourself to the test, which you'll do throughout this course. To encourage you, here are a few tips.
//
// - **JavaScript doesn't like ambiguity.** A single misplaced comma and it no longer knows what to do. This can be frustrating at first, but this rigidity is necessary for scientific computing.
// - **Copy and paste is your friend.** Keeping in mind that you're responsible for your code and that you respect copyright, don't be afraid to copy lines of code and adapt them afterwards.
// - **The error you get, others got before you.** The question-and-answer site [Stack Overflow](https://stackoverflow.com/questions/tagged/javascript) is an invaluable resource, where people who posted questions received answers from experts. Learn to search intelligently by formulating your questions precisely! AI will also answers rapidly.
// - **Study and practise.** Error messages are common, even among experienced programmers. The best way to learn a language is to speak it, to study its quirks, and to test them in a conversation.
//
// ## Exercises
//
// 1. Access the second element of the array of species stored in `myObject`.
// 2. Find, by yourself, how to obtain the number of elements of an array. Then find how to obtain the largest weight of the table `fish`.
// 3. Rewrite the function `classify` so that the limits are 5 and 50, and classify the weights of the table `fish`.
// 4. Calculate the mean of `[6, 1, 7, 4, 9, null, 1]` by hand, first ignoring the missing value, then counting it as a 0. Which of the two means did the code above calculate in each case?

// %% [javascript]