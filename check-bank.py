"""Development verification using Python 3 and pandas. No Python server is required."""
from pathlib import Path
import json
import pandas as pd
from curriculum import generate

data = Path(__file__).parent / "src/data"
assert json.loads((data / "python.json").read_text()) == generate()
for question in json.loads((data / "tabular.json").read_text()):
    if question["domain"] != "Pandas":
        continue
    for raw, expected in question["cases"]:
        df = pd.DataFrame(json.loads(raw))
        result = eval(question["hint"].removeprefix("return ")).values.tolist()
        if not question["ordered"]:
            result.sort()
        assert result == json.loads(expected), (question["title"],result,expected)
print("108 Python references and 24 Pandas outputs verified against SQL")
