// ---
// title: 13 - Mechanistic modelling
// id: course-13-mech
// ---


// %% [markdown]
// # Mechanistic modelling
//
// By the end of this chapter, you'll be able to:
//
// - say what distinguishes a mechanistic model from a model guided by the data
// - define an ordinary differential equation and a partial differential equation
// - recognize a problem that calls for differential equations
// - model a system of ordinary differential equations in an ecological context
// - check that a simulation reflects the model, and not the tool that solves it
//
// We speak of mechanistic modelling when theoretical principles guide a model, as opposed to phenomenological modelling, which is guided by the data. In the terminology of the introduction, we take the role of the **mechanic**. There are many techniques of mechanistic modelling, but most rely on differential equations, the subject of this chapter. Let's start with a game.
//
// ## A game, not a model
//
// When he devised his game of life in 1970, the mathematician John Horton Conway gave a striking example of simple rules leading to unexpected results. The game consists of placing tokens on the squares of a grid. It evolves according to the number of tokens among the eight squares surrounding each token, or each empty square.
//
// 1. Tokens with 0 or 1 neighbour are removed.
// 2. Tokens with 2 or 3 neighbours stay put.
// 3. Tokens with more than 3 neighbours are removed.
// 4. A token is placed on each empty square that has exactly 3 neighbours.
//
// The rules evoke underpopulation, a stable neighbourhood, overpopulation and reproduction, hence the name. But the game of life isn't a model: no population lives on a grid by these four rules, and the rules weren't drawn from observations of any population. It's a game, played here for two ideas that follow us through the chapter: simple local rules can lead to outcomes that nobody would guess by reading them, and from a given start, the evolution is determined.
//
// The game is an application of a technique called *cellular automata*: the state of each square changes according to local rules. A human would spend hours calculating a single round with 50 tokens, would probably make a few mistakes, and would drink a few coffees. A computer handles hundreds of rounds on grids of hundreds of tokens in a few seconds.
//
// The folded cell below plays the game on a grid of 40 by 40 squares. The left edge is joined to the right edge, and the top to the bottom. At the start, each square has a 30% chance of holding a token. That's the only random step: once the first grid is known, the function `next` calculates each following generation. The cell ends with a slider that picks the generation to display.

// %% [javascript] #collapse-cell
import * as proba from '@tangent.to/proba@0.2.5';
import * as Plot from '@observablehq/plot@0.6.19';
import { rk45 } from '@tangent.to/ode@0.1.4';

// One generation of the game, on a grid whose edges wrap around.
const size = 40;
const around = [-1, 0, 1];
const wrap = (k) => (k + size) % size;

const next = (grid) =>
  grid.map((row, i) =>
    row.map((alive, j) => {
      let neighbours = 0;
      for (const di of around) for (const dj of around) {
        if (di || dj) neighbours += grid[wrap(i + di)][wrap(j + dj)];
      }
      return neighbours === 3 || (alive && neighbours === 2) ? 1 : 0;
    })
  );

// A random start, then 200 generations and the count of tokens.
const startRng = proba.createRng(2872);
const start = Array.from({ length: size }, () =>
  Array.from({ length: size }, () => (startRng.float() < 0.3 ? 1 : 0))
);

const generations = [start];
for (let g = 1; g <= 200; g++) generations.push(next(generations[g - 1]));

const population = generations.map((grid, g) => ({
  generation: g,
  alive: grid.flat().reduce((total, token) => total + token, 0)
}));

ui.slider("generation", { min: 0, max: 200, value: 0, label: "Generation" })

// %% [javascript] #collapse-cell
Plot.plot({
  width: 420,
  height: 420,
  axis: null,
  x: { domain: Array.from({ length: size }, (_, i) => i) },
  y: { domain: Array.from({ length: size }, (_, i) => i) },
  marks: [
    Plot.cell(
      generations[generation]
        .flatMap((row, i) => row.map((alive, j) => ({ i, j, alive })))
        .filter((d) => d.alive),
      { x: "j", y: "i", fill: "currentColor", inset: 0.5 }
    ),
    Plot.frame({ stroke: "#ccc" })
  ]
})

// %% [markdown]
// The figure below counts the tokens at each generation. The red line marks the generation shown on the grid.

// %% [javascript] #collapse-cell
Plot.plot({
  height: 220,
  grid: true,
  x: { label: "Generation" },
  y: { label: "Tokens", domain: [0, 550] },
  marks: [
    Plot.line(population, { x: "generation", y: "alive" }),
    Plot.ruleX([generation], { stroke: "red" })
  ]
})

// %% [markdown]
// The count grows from 476 to 524 tokens in the first generation: 212 tokens are removed, and 260 are placed. By generation 50, it has fallen to 242. From generation 198, it stays at 32, and at generation 200 the tokens occupy exactly the same squares as at generation 198. Since the same grid always produces the same next grid, the game will alternate between these two grids forever: from a given start, its evolution is **deterministic**.
//
// The count hides what happens on the grid. Between generations 198 and 199, 2 tokens are removed and 2 are placed: someone who recorded only the count couldn't tell this grid apart from one where nothing moves. And someone who wanted to find the rules from the grids, without knowing them, couldn't learn from generation 198 whether a crowded token is removed from 4 neighbours or from 5: no token has 4 neighbours anymore. At generation 0, 61 tokens have exactly 4 neighbours, and the next grid would settle the question. Which observations we collect, and when, decides which mechanisms we can identify.
//
// ## Differential equations
//
// Differential equations solve problems involving gradients in time and in space. They're used to model the dynamics of populations, thermodynamics, the flow of water in soils, the transport of solutes, etc. There are two broad categories: ordinary and partial differential equations.
//
// **Ordinary differential equations (ODEs)**. Ordinary differential equations apply to functions of a single variable, which is often time. We can follow, for example, the evolution of the temperature at one point as a function of time, from an initial condition. Several ODEs are sometimes used together to create a system of ODEs, which we can call a *dynamical system*. The analytical solutions of ODEs are sometimes relatively easy to derive, but computers solve them numerically in a few lines of code.
//
// **Partial differential equations (PDEs)**. In this case, several variables are differentiated in the same function. They can be the coordinates in space $[x, y, z]$ (steady state), which can also be applied at different time steps (transient state). The problem is bounded not only by initial conditions, but also by conditions at the boundaries of the model. Since the analytical solutions of PDEs can rarely be derived, we'll almost always use numerical approaches, mainly the finite difference and finite element methods. This chapter doesn't cover the resolution of PDEs.
//
// ## Ordinary differential equations in ecological modelling
//
// The evolution of populations over time can be approached with systems of differential equations. A simple equation describing the growth of a population can be coupled with schemes of exploitation of this population, whether a forest operation, a forage field or a hunting ground. Populations can also be made to interact in schemes of biological relations. These processes can be implemented with random processes to generate probabilistic schemes. Moreover, biostatistics and machine learning can be put to work to calibrate the models.
//
// ### Evolution of a single population over time
//
// The growth of an isolated population (or of its density) over time depends on the conditions its environment offers it. In the case of the biomass of a crop growing at a constant rate, the growth rate is always the same.
//
// $$ \frac{d 🌿 }{dt} = c $$
//
// $$ \int_0^t c ~dt = \int_{🌿_0}^{🌿(t)} ~d🌿 $$
//
// $$ ct = 🌿(t) - 🌿_0 $$
//
// $$ 🌿(t) = 🌿_0 + ct $$
//
// The cell below draws this solution, with an initial biomass of 2 and a growth rate $c$ of 2 per time step.

// %% [javascript]
const steps = (from, to, by) =>
  Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => +(from + i * by).toFixed(10));

const constantGrowth = steps(0, 6, 0.1).map((time) => ({ time, y: 2 + 2 * time }));

Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Time" },
  y: { label: "Biomass", domain: [0, 16] },
  marks: [
    Plot.line(constantGrowth, { x: "time", y: "y" }),
    Plot.text([constantGrowth.at(-1)], {
      x: "time", y: "y", text: (d) => Math.round(d.y), dy: -10
    })
  ]
})

// %% [markdown]
// In the case of a population that reproduces, a simple formulation models a linear evolution associated with a birth rate $n$ and a death rate $m$, where $r = n - m$ is the growth rate of a population of rabbits 🐰 as a function of time $t$.
//
// $$ \frac{d🐰}{dt} = n🐰 - m🐰 = r🐰 $$
//
// $$ \int_0^t dt = \int_{🐰_0}^{🐰(t)} \frac{1}{r🐰} ~d🐰 $$
//
// $$ t = \frac{1}{r} \ln(🐰) \bigg\rvert_{🐰_0}^{🐰(t)} $$
//
// $$ rt = \ln \left( \frac{🐰(t)}{🐰_0} \right) $$
//
// $$ 🐰(t) = 🐰_0 \exp(rt) $$
//
// The growth rate is constant for a constant population, but the growth of the population is exponential, since each new individual reproduces.

// %% [javascript]
const exponentialGrowth = steps(0, 10, 0.1)
  .map((time) => ({ time, y: 10 * Math.exp(0.2 * time) }));

Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Time (years)" },
  y: { label: "Rabbits", domain: [0, 80] },
  marks: [
    Plot.line(exponentialGrowth, { x: "time", y: "y" }),
    Plot.text([exponentialGrowth.at(-1)], {
      x: "time", y: "y", text: (d) => Math.round(d.y), dy: -10
    })
  ]
})

// %% [markdown]
// From 10 rabbits at the start, we have about 74 after 10 years... and nearly 5 billion after 100 years! In fact, since the carrying capacity of a population is generally limited, we can suppose that the birth rate decreases and the death rate increases linearly with the number of individuals.
//
// $$ n(🐰) = \alpha - \beta 🐰 $$
//
// $$ m(🐰) = \gamma + \delta 🐰 $$
//
// We then have
//
// $$ \frac{d🐰}{dt} = 🐰 \left( \alpha - \beta 🐰 \right) - 🐰 \left( \gamma + \delta 🐰 \right) = r🐰 \left( 1 - \frac{🐰}{K} \right) $$
//
// where $r = \alpha - \gamma$ is the intercept of the growth rate (theoretical, when the population is zero) and $K = \frac{\alpha-\gamma}{\beta + \delta}$ is the carrying capacity of the environment. A computer algebra system such as [SymPy](https://www.sympy.org) or [Maxima](https://maxima.sourceforge.io) can help derive an analytical solution. But at this point, we'll use a numerical approximation, with the function `rk45` of `tangent/ode`.
//
// `rk45` needs the elements of the ODE or of the system of ODEs. We must first specify at which time steps our ODE must be approximated. I extend the time range to 30 years to see the growth curve well. The initial conditions of the system of ODEs are defined in an array. The only initial condition of our ODE is the initial number of rabbits.
//
// We'll define the parameters in an object `p`. In our case, we have $r$, the growth rate at the origin, and $K$, the carrying capacity of the ecosystem. It's better to name the parameters to avoid errors.
//
// Finally, a function defines the ODE. It receives the time and the state of the system, and returns the derivatives in an array, in the same order as the initial conditions.

// %% [javascript]
const time = steps(0, 30, 0.5);
const y0 = [10];
const p = { r: 0.2, K: 40 };

const logistic = (t, [rabbits]) => [p.r * rabbits * (1 - rabbits / p.K)];

// %% [markdown]
// Once the time steps, the initial conditions, the parameters and the model are defined, we give them to `rk45`, along with the first and last times. The output holds the times in `t`, and the trajectory of each state variable in `y`: `y[0]` for the first, `y[1]` for the second, etc. The function `rows` arranges them in a table, one row per time step.

// %% [javascript]
const rows = (solution, names) =>
  solution.t.map((t, i) =>
    Object.fromEntries([["time", t], ...names.map((name, k) => [name, solution.y[k][i]])])
  );

const rabbitsOverTime = rows(
  rk45(logistic, [0, 30], y0, { tEval: time }),
  ["rabbits"]
);
rabbitsOverTime.slice(0, 6)

// %% [javascript]
Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Time (years)" },
  y: { label: "Rabbits", domain: [0, 42] },
  marks: [Plot.line(rabbitsOverTime, { x: "time", y: "rabbits" })]
})

// %% [markdown]
// The population grows quickly at first, then slows down as it approaches the carrying capacity: 28 rabbits after 10 years, 38 after 20 years and 39.7 after 30 years, for a capacity of 40.
//
// **Exercise**. What would happen if the growth rate were negative? Take the opportunity to change the parameters `r` and `K`.
//
// **Exercise**. Other formulations exist to express growth rates (Gompertz, Allee, etc.). The Gompertz formulation, for instance, is written as follows.
//
// $$ \frac{d🐰}{dt} = r🐰 \ln \left( \frac{K}{🐰} \right) $$
//
// Enter this ODE in JavaScript and solve it with `rk45`.
//
// ### Exploited population
//
// A population can be exploited in different ways. First, the harvest can be constant, for example in livestock farming, or by hunting or gathering. Let's add a constant harvest to a logistic growth curve.
//
// $$ \frac{d🐰}{dt} = r🐰 \left( 1 - \frac{🐰}{K} \right) - Q $$
//
// where $Q$ is the quota, or constant harvest.
//
// The harvest can also be proportional to the population.
//
// $$ \frac{d🐰}{dt} = r🐰 \left( 1 - \frac{🐰}{K} \right) - E🐰 $$
//
// where $E$ is the exploitation effort.
//
// Or we can make a series of one-off harvests, such as the harvest of forage plants.
//
// $$ \frac{d🌿}{dt} = c - \left[ 🌿 - \gamma \right] \bigg\rvert_{t=a, b, c, d, e, ...} $$
//
// where $\gamma$ is the biomass left after the harvest, and $t=a, b, c, d, e, ...$ are the time steps where the block between the brackets is active, that is, the harvest periods. The analytical solution for a crop growing at a constant rate is rather easy to derive.
//
// The harvest functions can be adjusted as you see fit.
//
// Let's take as an example a constant harvest of 1 rabbit per year and a logistic growth.

// %% [javascript]
const pQuota = { r: 0.2, K: 40, Q: 1 };

const logisticQuota = (t, [rabbits]) =>
  [pQuota.r * rabbits * (1 - rabbits / pQuota.K) - pQuota.Q];

const quotaOverTime = rows(
  rk45(logisticQuota, [0, 30], y0, { tEval: time }),
  ["rabbits"]
);

Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Time (years)" },
  y: { label: "Rabbits", domain: [0, 42] },
  marks: [Plot.line(quotaOverTime, { x: "time", y: "rabbits" })]
})

// %% [markdown]
// With the quota, the population no longer approaches 40: it has 32 rabbits after 30 years, and levels off at 34, where the growth of the population equals the harvest.
//
// **Exercise**. Model a proportional harvest. What happens when the harvest is too high?
//
// **One-off exploitation**, such as a harvest or the administration of a series of treatments, calls for intermittent approaches. A function of derivatives can't make the state of the system jump. `rk45` can detect *events*, the moments where a function of the state crosses zero, but it doesn't change the state when they occur: we stop at the event, change the state ourselves, and start the integration again from there.
//
// In our case, we'll model a harvest of forage plants. The harvest is triggered when the yield reaches 2 t/ha, and leaves 0.3 t/ha on the ground to ensure regrowth for the following cuts. Let's first define the inputs of the model.

// %% [javascript]
const pField = { r: 0.1, K: 2.5 };
const field0 = 0.1;
const seasonEnd = 120;

// %% [markdown]
// The event is given by a function of the time and of the state, which triggers the event when its value is zero. In our case, the value is simply the yield minus 2, the quantity in the field. Note that other strategies could be used to trigger a harvest, for example the percentage of flowering, which would call for more advanced simulations.
//
// When the event is triggered, the quantity in the field goes back to 0.3 t/ha, a quantity that allows growth to resume. The model is the one used before: a logistic function.

// %% [javascript]
const harvestRoot = (t, [field]) => field - 2;
const left = 0.3;

const growth = (t, [field]) => [pField.r * field * (1 - field / pField.K)];

// %% [markdown]
// The loop below integrates the growth until the next harvest, records it, sets the field to 0.3 t/ha, and starts again, until the end of the season.

// %% [javascript]
const harvests = [];
const fieldOverTime = [];
const season = steps(0, seasonEnd, 0.1);
let fieldStart = 0;
let fieldNow = field0;
while (true) {
  const solution = rk45(growth, [fieldStart, seasonEnd], [fieldNow], {
    events: harvestRoot,
    tEval: season.filter((t) => t > fieldStart)
  });
  const harvest = solution.events[0].t.find((t) => t > fieldStart + 1e-9);
  const stop = harvest ?? seasonEnd + 1;
  fieldOverTime.push({ time: fieldStart, field: fieldNow });
  solution.t.forEach((t, i) => {
    if (t < stop) fieldOverTime.push({ time: t, field: solution.y[0][i] });
  });
  if (harvest === undefined) break;
  fieldOverTime.push({ time: harvest, field: 2 });
  harvests.push(harvest);
  fieldStart = harvest;
  fieldNow = left;
}

Plot.plot({
  height: 260,
  grid: true,
  x: { label: "Time" },
  y: { label: "Yield (t/ha)", domain: [0, 2.2] },
  marks: [
    Plot.line(fieldOverTime, { x: "time", y: "field" }),
    Plot.ruleY([2], { stroke: "red", strokeDasharray: "4 3" })
  ]
})

// %% [javascript]
({
  harvests: harvests.map((t) => +t.toFixed(1)),
  leftAtTheEnd: +fieldOverTime.at(-1).field.toFixed(2)
})

// %% [markdown]
// The yield reaches 2 t/ha three times, at times 46, 79 and 113: we can organize three harvests of 1.7 t/ha. At the end of the season, 0.53 t/ha are left in the field.
//
// **Exercise**. What would happen if you left 0.15 t/ha in the field instead of 0.3? Or if you left 1 t/ha? Or if you triggered a harvest at 2.3 t/ha?
//
// **Challenge**. Can you model silage?
//
// ### Biological interactions
//
// The biological interactions between two species at a given stage of growth can take different forms, from mutualism (both species benefit from the relation) to competition (both species harm each other), through predation or parasitism (one species benefits from the other while harming it) or neutralism (no effect). These effects are summarized in a table by [Pringle (2016)](https://doi.org/10.1371/journal.pbio.2000891), in its first figure.
//
// These interactions can be described mathematically in systems of ODEs, or coupled ODEs. The most common case study is the predator-prey system of equations of **Lotka-Volterra**, two authors who independently developed similar equations, in 1925 and 1926 respectively.
//
// The Lotka-Volterra equations assume an unlimited growth of both species: the prey 🐰 reproduce by themselves ($\alpha 🐰$), while the predators 🦊 grow according to the availability of prey ($\delta 🐰🦊$). Conversely, the mortality of the prey depends on the number of predators ($- \beta 🐰🦊$), but the mortality of the predators is independent of the prey ($- \gamma 🦊$). We obtain a system of equations.
//
// $$\frac{d🐰}{dt} = \alpha 🐰 - \beta 🐰🦊 = 🐰 \left( \alpha - \beta 🦊 \right)$$
//
// $$\frac{d🦊}{dt} = \delta 🐰🦊 - \gamma 🦊 = 🦊 \left( \delta 🐰 - \gamma \right) $$
//
// At the equilibrium of 🐰, that is, where $\frac{d🐰}{dt} = 0$, we find $🐰=0$ or $🦊 = \frac{\alpha}{\beta}$. Likewise, at the equilibrium of 🦊, we find $🦊=0$ or $🐰 = \frac{\gamma}{\delta}$. In mathematical terms, these equilibria are *isoclines*: when the system crosses the isocline of a species, the derivative of that species is zero, and its population reaches a maximum or a minimum.
//
// Let's solve the Lotka-Volterra equations with `rk45`. Remember that we must define time steps at which to approximate the populations, initial conditions and parameters.

// %% [javascript]
const timeLV = steps(0, 30, 0.1);
const y0LV = [3, 1]; // rabbits, foxes
const pLV = {
  alpha: 2,   // growth rate of the rabbits (births - deaths, 1/year)
  beta: 0.8,  // predation rate of the rabbits (per fox per year)
  delta: 0.1, // conversion rate during predation (foxes per rabbit)
  gamma: 0.2  // natural mortality of the foxes (1/year)
};

// %% [markdown]
// We can calculate the isoclines right away.

// %% [javascript]
const rabbitIsocline = pLV.alpha / pLV.beta; // foxes at which the rabbits stop changing
const foxIsocline = pLV.gamma / pLV.delta;   // rabbits at which the foxes stop changing
({ rabbitIsocline, foxIsocline })

// %% [markdown]
// We then create our model, and run the approximation.

// %% [javascript]
const lotkaVolterra = (t, [rabbits, foxes]) => [
  pLV.alpha * rabbits - pLV.beta * rabbits * foxes,
  pLV.delta * rabbits * foxes - pLV.gamma * foxes
];

const lvOverTime = rows(
  rk45(lotkaVolterra, [0, 30], y0LV, { tEval: timeLV }),
  ["rabbits", "foxes"]
);
lvOverTime.slice(0, 6)

// %% [javascript] #collapse-cell
const longer = (table) =>
  table.flatMap((d) => [
    { time: d.time, species: "rabbits", value: d.rabbits },
    { time: d.time, species: "foxes", value: d.foxes }
  ]);

Plot.plot({
  height: 260,
  grid: true,
  color: { legend: true },
  x: { label: "Time (years)" },
  y: { label: "Population" },
  marks: [Plot.line(longer(lvOverTime), { x: "time", y: "value", stroke: "species" })]
})

// %% [markdown]
// When the population of rabbits grows, the population of foxes grows with a delay, until the population of rabbits falls until it's almost extinct. Under these conditions, the population of foxes can no longer be sustained, and decreases, which in turn gives the population of rabbits the opportunity to rise again. Here, the rabbits peak at about 12 at 1.6, 14.6 and 27.6 years, and the foxes at about 5, 1.3 to 1.4 years later. Between the peaks, the rabbits fall to 0.03.
//
// The next figure draws the foxes against the rabbits. The dashed lines are the isoclines: the rabbits stop changing on the horizontal line, at 2.5 foxes, and the foxes on the vertical line, at 2 rabbits.

// %% [javascript] #collapse-cell
Plot.plot({
  height: 320,
  grid: true,
  x: { label: "Rabbits" },
  y: { label: "Foxes" },
  marks: [
    Plot.line(lvOverTime, { x: "rabbits", y: "foxes", curve: "linear" }),
    Plot.ruleY([rabbitIsocline], { strokeDasharray: "4 3" }),
    Plot.ruleX([foxIsocline], { strokeDasharray: "4 3" })
  ]
})

// %% [markdown]
// The initial conditions are responsible for the amplitude of the cycles. Started at the intersection of the isoclines, with 2 rabbits and 2.5 foxes, the populations wouldn't move.
//
// **Exercise**. Check the effect of the parameters on the cycles.
//
// What would happen to the populations if we took a logistic growth profile for the rabbits instead?
//
// $$\frac{d🐰}{dt} = \alpha🐰 \left( 1-\frac{🐰}{K} \right) - \beta 🐰🦊 $$
//
// $$\frac{d🦊}{dt} = \delta 🐰🦊 - \gamma 🦊 $$
//
// For the isoclines, at the equilibrium where $\frac{d🐰}{dt} = 0$, we find $🦊=\frac{\alpha}{\beta} \left( 1-\frac{🐰}{K} \right)$ or $🐰=0$. As before, at the equilibrium of 🦊, we find $🦊=0$ or $🐰 = \frac{\gamma}{\delta}$.
//
// Let's take our parameters again, adding the carrying capacity of the rabbits, at $K = 40$. This time, the isocline of the rabbits is a function of the number of rabbits.

// %% [javascript]
const timeLogistic = steps(0, 60, 0.1);
const pLogistic = { ...pLV, K: 40 }; // K: carrying capacity of the ecosystem

const rabbitIsoclineLogistic = Array.from({ length: 41 }, (_, rabbits) => ({
  rabbits,
  foxes: (pLogistic.alpha / pLogistic.beta) * (1 - rabbits / pLogistic.K)
}));

// %% [markdown]
// The logistic model differs little from the classic Lotka-Volterra model.

// %% [javascript]
const lotkaVolterraLogistic = (t, [rabbits, foxes]) => [
  pLogistic.alpha * rabbits * (1 - rabbits / pLogistic.K) - pLogistic.beta * rabbits * foxes,
  pLogistic.delta * rabbits * foxes - pLogistic.gamma * foxes
];

const logisticOverTime = rows(
  rk45(lotkaVolterraLogistic, [0, 60], y0LV, { tEval: timeLogistic }),
  ["rabbits", "foxes"]
);

// %% [javascript] #collapse-cell
const lvFigures = (table) => [
  Plot.plot({
    width: 320,
    height: 260,
    grid: true,
    color: { legend: true },
    x: { label: "Time (years)" },
    y: { label: "Population" },
    marks: [Plot.line(longer(table), { x: "time", y: "value", stroke: "species" })]
  }),
  Plot.plot({
    width: 320,
    height: 260,
    grid: true,
    x: { label: "Rabbits", domain: [0, 10] },
    y: { label: "Foxes", domain: [0, 6] },
    marks: [
      Plot.line(table.filter((d) => d.rabbits <= 10), {
        x: "rabbits", y: "foxes", curve: "linear"
      }),
      Plot.ruleX([pLogistic.gamma / pLogistic.delta], { strokeDasharray: "4 3" }),
      Plot.line(rabbitIsoclineLogistic.filter((d) => d.rabbits <= 10), {
        x: "rabbits", y: "foxes", strokeDasharray: "4 3"
      })
    ]
  })
];

const sideBySide = (figures) => {
  const div = document.createElement("div");
  div.style.cssText = "display:flex;flex-wrap:wrap;gap:1rem;";
  div.append(...figures);
  return div;
};

sideBySide(lvFigures(logisticOverTime))

// %% [markdown]
// Designed this way, the system tends towards constant numbers, at the intersection of the isoclines: 2 rabbits and 2.375 foxes. After 60 years, it's still on its way, at 1.82 rabbits and 2.35 foxes.
//
// In the cycles studied so far, the numbers systematically reach a critical state, but recover again and again. It would be surprising, however, for the parameters of the equations (reproduction, mortality, predation, carrying capacity) to be constant. We can admit that the parameters may vary according to other parameters, or simply at random. It's possible to add stochasticity (random processes) to our functions. Moreover, several simulations can tell us about the risk of collapse of an ecosystem.
//
// But the numbers of the populations could then take negative values, which isn't admissible. One solution is to reformulate our equations so as to model the logarithm of the numbers, which can be recalculated with the exponential. A negative log transformed back with the exponential becomes a fraction of 1 (if $\log_{10}(x) = -1$, $x = 0.1$). Another approach is to bring a negative number back to zero. That's what we'll do, with the same times, initial conditions and parameters as before.
//
// > **Watch out: randomness inside a solver.** An adaptive solver such as `rk45` evaluates the function of derivatives several times per step, and compares the evaluations to choose the size of the next step. If the function draws new parameters at each call, the solver compares derivatives that don't belong to the same system, and the result depends on the solver more than on the model. With the R package deSolve, the variances used below make both populations collapse with the method `impAdams`, give another trajectory with `lsoda`, and change nothing visible with `rk4`. So we draw the parameters once per time step of 0.1 year, and integrate the model without randomness within each step.
//
// The function `simulate` draws each parameter from a normal distribution centred on its value. The number `seed` makes the draws reproducible.

// %% [javascript]
const spread = { alpha: 0.0005, beta: 0.0005, delta: 0.001, gamma: 0.001, K: 1 };

const simulate = (seed, step = 0.1) => {
  const parameterRng = proba.createRng(seed);
  let state = [...y0LV];
  const table = [{ time: 0, rabbits: state[0], foxes: state[1] }];
  for (let i = 0; i < Math.round(60 / step); i++) {
    const q = Object.fromEntries(
      Object.keys(spread).map((name) => [
        name,
        proba.normal.sample({ mu: pLogistic[name], sigma: spread[name] }, parameterRng)
      ])
    );
    const model = (t, [rabbits, foxes]) => [
      q.alpha * rabbits * (1 - rabbits / q.K) - q.beta * rabbits * foxes,
      q.delta * rabbits * foxes - q.gamma * foxes
    ];
    const t = i * step;
    const solution = rk45(model, [t, t + step], state, { tEval: [t + step] });
    // Negative numbers are brought back to zero.
    state = solution.y.map((trajectory) => Math.max(0, trajectory[0]));
    table.push({ time: +(t + step).toFixed(10), rabbits: state[0], foxes: state[1] });
  }
  return table;
};

const randomOverTime = simulate(14389);

sideBySide(lvFigures(randomOverTime))

// %% [javascript]
({
  largestGapRabbits: +Math.max(...randomOverTime.map((d, i) =>
    Math.abs(d.rabbits - logisticOverTime[i].rabbits))).toFixed(3),
  largestGapFoxes: +Math.max(...randomOverTime.map((d, i) =>
    Math.abs(d.foxes - logisticOverTime[i].foxes))).toFixed(3)
})

// %% [markdown]
// The figures can hardly be told apart from the previous ones: the random rabbits never move more than about 0.05 away from the curve without randomness, and the foxes about 0.02. With these small variances, the system stays stable.
//
// By running several simulations in a loop, we can evaluate the risk of collapse of the numbers of a species. The cell below runs 100 simulations, and keeps the smallest number of rabbits and of foxes reached in each.

// %% [javascript]
const lows = Array.from({ length: 100 }, (_, i) => i + 1).map((seed) => {
  const table = simulate(seed);
  return {
    seed,
    rabbits: Math.min(...table.map((d) => d.rabbits)),
    foxes: Math.min(...table.map((d) => d.foxes))
  };
});
({
  lowestRabbits: +Math.min(...lows.map((d) => d.rabbits)).toFixed(3),
  lowestFoxes: +Math.min(...lows.map((d) => d.foxes)).toFixed(3)
})

// %% [markdown]
// In none of the 100 simulations do the rabbits fall below 0.29, or the foxes below their initial number of 1. To estimate a real risk of collapse, the variances must come from observations of the populations, not from the values chosen here.
//
// We modelled a biological relation of predation. The literature offers a whole range of ODE models to describe biological relations, which can be modelled between several species to create complex food webs. However, the difficulty of collecting data in sufficient quantity and quality makes these models hard to grasp.
//
// **Exercise**. Model an interspecific competition where each population grows logistically.
//
// $$\frac{d🐁}{dt} = r_1 🐁 \left( 1-\frac{🐁}{K_1} -\alpha \frac{🐀}{K_2} \right) $$
//
// $$\frac{d🐀}{dt} = r_2 🐀 \left( 1-\frac{🐀}{K_2} -\beta \frac{🐁}{K_1} \right) $$
//
// where $r_1$ and $r_2$ are the respective growth rates of the 🐁 and of the 🐀, and $K_1$ and $K_2$ are the carrying capacities of the 🐁 and of the 🐀. The coefficient $\alpha$ describes the magnitude of the competition of 🐀 on 🐁, and the coefficient $\beta$ the magnitude of the competition of 🐁 on 🐀 ($\alpha$ and $\beta$ are $\geq 0$).
//
// **Exercise**. Biological interactions are a good introduction to systems of ordinary differential equations. The equations of [Lorenz (1963)](https://doi.org/10.1175/1520-0469%281963%29020%3C0130:DNF%3E2.0.CO;2), however, are often mentioned: he developed a chaotic system of ODEs from three equations,
//
// $$ X' = aX + YZ, $$
//
// $$ Y' = b \left(Y-Z\right), $$
//
// $$ Z' = -XY + cY - Z, $$
//
// where, written in this order, $X$ measures the distortion of the vertical temperature profile, $Y$ the intensity of the convection and $Z$ the horizontal temperature difference, with the parameters $a = -8/3$, $b=-10$ and $c=28$.
//
// Solve the Lorenz equations with `rk45`. Draw the relations between X, Y and Z.
//
// ## Exercises
//
// 1. Change the seed in `proba.createRng(2872)` of the game of life and run the cells again. Does the game always settle? After how many generations?
// 2. An assistant writes a predator-prey simulation in which the function given to `rk45` draws random parameters at each call. It reports that the rabbits go extinct in a third of the runs. What do you check before believing it?
// 3. The model with a quota of 1 rabbit per year reproduces ten years of counts well. A manager wants to raise the quota to 2.5 rabbits per year. What does the model say, and what would you need to know before trusting it?
// 4. A biologist counts a population of birds every spring for ten years and finds the same number each time. What can they conclude about the births and the deaths?
