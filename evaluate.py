"""Reproducible diagnostics on the published synthetic examples, not a benchmark."""

from pathlib import Path
from intake import read

schedule = read(Path("web/Schedule.csv").read_bytes(), "csv")["records"]
scan = read(Path("docs/schedule.png").read_bytes(), "png")["records"]
plan = read(Path("web/Level-01.pdf").read_bytes(), "pdf")["records"]
tags = [f"D{i:02}" for i in range(1, 9)]
print("Plan IDs", len({x["id"] for x in plan}.intersection(tags)), "/ 8")
print("Scanned rows", [(x["raw"], x["id"]) for x in scan])
print("Recovered scan IDs", len({x["id"] for x in scan}.intersection(tags[:3])), "/ 3")
print(
    "Schedule widths",
    sum(
        x["fields"]["width"] == expected
        for x, expected in zip(schedule, [926, 826, 926, 826, 926, 826, 926, 1820])
    ),
    "/ 8",
)
