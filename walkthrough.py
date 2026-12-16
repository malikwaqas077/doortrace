"""Record a captioned walkthrough of the running app, using the browser checks' screenshots."""

import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import textwrap, sys

base = Path("/tmp/doortrace-checks")
frames = [
    (
        "01",
        "Find the exception",
        "Eight doorsets, four sources and one disputed fire label. D03 is on hold, so only seven lines contribute to the estimate.",
    ),
    (
        "02",
        "Import an enquiry",
        "Start from a floor plan, door schedule, written specification and site measurements. Use new files or the downloadable examples.",
    ),
    (
        "03",
        "Locate the tags",
        "The PDF reader keeps the position of each door tag. These locations become clickable markers on the workspace plan.",
    ),
    (
        "12",
        "Check a scan",
        "Here a separate image test runs RapidOCR. Review the original image and recognised text, then correct misread tags before estimating.",
    ),
    (
        "04",
        "Compare D03",
        "The schedule says FD60. The specification says FD30. Both lines stay visible to the estimator and the quote is blocked.",
    ),
    (
        "05",
        "Load revision C",
        "The sample revised specification now agrees with the schedule. All eight lines can be priced. This check cannot certify a doorset.",
    ),
    (
        "06",
        "Change the design",
        "A simulated client revision changes the width and finish. The elevation and price update. The reviewer records why the change was made.",
    ),
    (
        "07",
        "Trace the costs",
        "Select any row to see its core, frame, finish, hardware, performance packages and labour. Each cost feeds the selling price.",
    ),
    (
        "08",
        "Update rates",
        "The estimator changes the hourly rate to £41. The system recalculates the lines, markup, delivery and tax.",
    ),
    (
        "09",
        "Review the draft",
        "Confirm the designs, quantities and rates with the project team. This is a supply-only estimate with illustrative prices.",
    ),
    (
        "10",
        "Export the quotation",
        "After review, download the customer PDF, production schedule and evidence CSV. Any subsequent design or rate change reopens review.",
    ),
    (
        "11",
        "Hand over the project",
        "The revision history records the source replacement, D03 decision, new labour rate and sign-off. Export the log for the next reviewer.",
    ),
]
ff = subprocess.Popen(
    [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "1920x1080",
        "-r",
        "1/9",
        "-i",
        "-",
        "-vf",
        "fps=12,format=yuv420p",
        "-c:v",
        "libx264",
        "-threads",
        "3",
        "-crf",
        "18",
        "-preset",
        "veryfast",
        "-movflags",
        "+faststart",
        sys.argv[1],
    ],
    stdin=subprocess.PIPE,
)
for j, (num, title, body) in enumerate(frames):
    im = Image.new("RGB", (1920, 1080), "#0d2639")
    d = ImageDraw.Draw(im)
    im.paste(Image.open(next(base.glob(num + "-*.png"))), (22, 40))

    def label(x, y, txt, n, color="#eff8f7", bold=False):
        font = ImageFont.truetype(
            "/usr/share/fonts/truetype/dejavu/DejaVuSans"
            + ("-Bold" if bold else "")
            + ".ttf",
            n,
        )
        d.text((x, y), txt, font=font, fill=color, spacing=13)

    label(1500, 65, "DOORTRACE    /    2.0", 25, "#7ce1c1", True)
    label(1500, 140, f"{j + 1:02}    /    12", 22)
    label(1500, 240, textwrap.fill(title, 16), 37, "#7ce1c1", True)
    label(1500, 405, textwrap.fill(body, 25), 27)
    label(1500, 948, "Waqas Ahmad", 22, "#7ce1c1", True)
    label(1500, 988, "Independent prototype", 20)
    d.rectangle((0, 1071, 160 * (j + 1), 1080), fill="#7ce1c1")
    ff.stdin.write(im.tobytes())
ff.stdin.close()
assert ff.wait() == 0
