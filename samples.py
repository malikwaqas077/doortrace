from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from pathlib import Path
import json
from intake import read

base = Path("web")
rooms = [
    "Reception",
    "Studio",
    "Boardroom",
    "Library",
    "Kitchen",
    "Office",
    "Store",
    "Meeting",
]
c = Canvas(str(base / "Level-01.pdf"), pagesize=(1100, 610))


def ink(s):
    c.setFillColor(HexColor(s))
    c.setStrokeColor(HexColor(s))


def line(x, y, x2, y2, w=2):
    c.setLineWidth(w)
    c.line(x, y, x2, y2)


ink("#f1f5f8")
c.rect(0, 0, 1100, 610, fill=1)
ink("#456072")
c.setFont("Helvetica-Bold", 16)
c.drawString(54, 565, "01    /    RIVERSIDE STUDIOS     +     GENERAL ARRANGEMENT")
c.setFont("Helvetica", 12)
c.drawRightString(1046, 565, "A-104    /    REV B    /    SYNTHETIC    /    NTS")
ink("#c3d3de")
c.rect(52, 66, 996, 460, stroke=1, fill=0)
for i in range(4):
    for side in (0, 1):
        j = i + side * 4
        x = 52 + i * 249
        y = 339 if not side else 66
        ink("#ffffff")
        c.rect(x, y, 249, 187, fill=1)
        ink("#344e61")
        line(x, y, x, y + 187, 5)
        line(x + 249, y, x + 249, y + 187, 5)
        yy = y if not side else y + 187
        line(x, yy, x + 74, yy, 5)
        line(x + 126, yy, x + 249, yy, 5)
        edge = y + 187 if not side else y
        line(x, edge, x + 249, edge, 5)
        ink("#b4d2df")
        line(x + 34, edge, x + 215, edge, 4)
        ink("#68879a")
        line(x + 74, yy, x + 74, yy + (52 if not side else -52))
        c.arc(x + 22, yy - 52, x + 126, yy + 52, 0, 90 if not side else -90)
        c.setFont("Helvetica-Bold", 15)
        c.drawCentredString(x + 124, y + 91, rooms[j].upper())
        c.setFont("Helvetica-Bold", 13)
        c.drawString(x + 136, yy + (14 if not side else -24), f"D{j + 1:02}")
        ink("#b4c9d4")
        c.setLineWidth(1)
        for k in range(2):
            h = y + (136 if not side else 25)
            a = x + 40 + k * 95
            c.roundRect(a, h, 75, 24, 3)
            c.circle(a + 37, h + (-10 if not side else 34), 8)
ink("#7794a6")
c.drawCentredString(550, 291, "CENTRAL   CORRIDOR")
c.drawString(
    52,
    25,
    "A-104      NORTH WING                                          DOOR LOCATION PLAN                                        NOT FOR CONSTRUCTION",
)
c.save()
schedule = []
spec = []
site = []
for i, room in enumerate(rooms):
    key = f"D{i + 1:02}"
    w = [926, 826, 926, 826, 926, 826, 926, 1820][i]
    fd = "FD60" if i in (2, 6) else "FD30"
    schedule.append(
        f"{key}, {room}, {w} x 2040, {fd}, {'double' if i == 7 else 'single'}, {'RH' if i % 2 else 'LH'}, qty 1"
    )
    spec.append(
        f"{key} | {'FD30' if i == 2 else fd} | {[32, 35, 38, 35, 32, 35, 32, 38][i]} dB | {['oak veneer', 'white paint', 'walnut', 'oak veneer'][i % 4]} | {'access' if i == 6 else 'lever'}"
    )
    site.append(f"{key}, {w} x 2040")
for n, lines in [
    ("Schedule.csv", schedule),
    ("Specification.txt", spec),
    ("Site.csv", site),
]:
    (base / n).write_text("\n".join(lines))
(base / "Revision-C.txt").write_text(
    "\n".join(spec).replace("D03 | FD30", "D03 | FD60")
)
data = []
for kind, name in zip(
    ["plan", "schedule", "spec", "site"],
    ["Level-01.pdf", "Schedule.csv", "Specification.txt", "Site.csv"],
):
    doc = read((base / name).read_bytes(), name.split(".")[-1].lower())
    print(kind, len(doc["records"]), doc["records"][2])
    data.append(dict(doc, kind=kind, name=name))
(base / "example.json").write_text(json.dumps(data))
