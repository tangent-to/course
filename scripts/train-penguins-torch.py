"""Train a small PyTorch network on the penguins and export it for Chapter 11.

The script saves the trained network as data/penguins-torch.json. The
chapter downloads that file, rebuilds the network in JavaScript with
tangent/nn, and checks that both predict the same probabilities. Run it from
the repository root with any Python that has torch and numpy:

    python scripts/train-penguins-torch.py

The split is a rule the notebook can repeat without the data: the penguins
whose position in the table is a multiple of 3 are the test set.
"""

import json
import urllib.request
from pathlib import Path

import numpy as np
import torch

URL = "https://cdn.jsdelivr.net/npm/vega-datasets@2/data/penguins.json"
MEASURES = ["Beak Length (mm)", "Beak Depth (mm)", "Flipper Length (mm)", "Body Mass (g)"]
CLASSES = ["Adelie", "Chinstrap", "Gentoo"]

torch.set_default_dtype(torch.float64)
torch.manual_seed(0)

with urllib.request.urlopen(URL) as response:
    rows = [r for r in json.load(response) if r["Sex"] in ("MALE", "FEMALE")]

X = np.array([[r[m] for m in MEASURES] for r in rows], dtype=float)
y = np.array([CLASSES.index(r["Species"]) for r in rows])
test = np.arange(len(rows)) % 3 == 0
train = ~test

means = X[train].mean(axis=0)
sds = X[train].std(axis=0)
Z = torch.tensor((X - means) / sds)
labels = torch.tensor(y)

model = torch.nn.Sequential(torch.nn.Linear(4, 8), torch.nn.ReLU(), torch.nn.Linear(8, 3))
optimizer = torch.optim.Adam(model.parameters(), lr=0.05)
loss_fn = torch.nn.CrossEntropyLoss()
for _ in range(300):
    optimizer.zero_grad()
    loss = loss_fn(model(Z[train]), labels[train])
    loss.backward()
    optimizer.step()

with torch.no_grad():
    probabilities = torch.softmax(model(Z), dim=1).numpy()
accuracy = float((probabilities[test].argmax(axis=1) == y[test]).mean())

state = model.state_dict()
# The three test penguins the network is least sure about: where a wrong
# rebuild would show first
test_rows = np.flatnonzero(test)
check = [int(i) for i in test_rows[np.argsort(probabilities[test_rows].max(axis=1))[:3]]]
export = json.dumps({
    "classes": CLASSES,
    "measures": MEASURES,
    "means": means.tolist(),
    "sds": sds.tolist(),
    # torch.nn.Linear stores its weights as [outputs, inputs]
    "weights": {name: tensor.tolist() for name, tensor in state.items()},
    "testAccuracy": accuracy,
    "check": [{"row": i, "probabilities": probabilities[i].tolist()} for i in check],
}, indent=1)
out = Path(__file__).resolve().parent.parent / "data" / "penguins-torch.json"
out.write_text(export + "\n")
print(f"wrote {out}, test accuracy {accuracy:.3f}")
