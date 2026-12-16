# DoorTrace · estimating studio

[Open the live app](https://waqas-thinkcentre-m91p.tail92ae0.ts.net/doortrace/) · [Captioned walkthrough](https://github.com/malikwaqas077/doortrace/releases/tag/v2.0.0) · [Sample PDF quote](docs/v2/sample-quote.pdf)

An independent prototype for the University of Leeds and Decrobond knowledge transfer project. It takes a tagged plan, schedule, specification and site survey through a reviewable design, cost breakdown and draft quotation. All example pricing, product records, customers and technical inputs are fictional. No affiliation or endorsement is implied.

![DoorTrace workspace with a boardroom discrepancy](docs/v2/01-workspace.png)

## Try the project

1. The sample is one quotation for eight doorsets. Select D03 on the plan. The schedule says FD60 but the specification says FD30. The estimate excludes that line.
2. Open **Design & checks**, compare the two sources and import revision C. The app processes the new file through the same reader used for uploads. Seven priced lines become eight. The subtotal moves from £5,570.15 to £6,422.44.
3. In **Edit design**, change the finish, size, handing or hardware and record the decision. Try 2400 mm width on a single leaf to see an unsupported configuration blocked. The elevation is a schematic, not a shop drawing.
4. Select a register row in **Costing**. Inspect the component costs. Adjust rates, labour, waste, markup, delivery or VAT.
5. In **Quotation**, review source coverage before acknowledging the estimate. Download the draft PDF and production review CSV. Change a rate to see sign-off reopen.
6. **Activity** keeps a revision log and offers a JSON archive. The evidence CSV remains available while lines are held so colleagues can investigate exceptions.

## Bring a new enquiry

Use **New project** and upload non-confidential test data. One current source per type. Replacing a source resets all reviewed designs to avoid reusing stale approvals. Each browser keeps one working copy in local storage. Download an archive before replacing it. The JSON archive is for inspection, not a project import. Server extraction is transient and no shared project database is used.

| Source | Accepted input and interpretation |
|---|---|
| [Plan](web/Level-01.pdf) | Tagged PDF, PNG or JPEG. Plan markers use text bounding boxes. Select a page for multi-page PDFs. |
| [Schedule](web/Schedule.csv) | Required. Use tagged lines or CSV with headers ID, Room, Width, Height, Qty, Fire, Hand and Leaves. |
| [Specification](web/Specification.txt) | Required. Include door ID, FD label, acoustic target in dB, finish and hardware on a single line. [Example revised file](web/Revision-C.txt). |
| [Site](web/Site.csv) | Optional. Compare equivalent doorset dimensions in mm, not rough openings. |
| [Product evidence](web/Evidence.csv) | Optional CSV. Match label, leaf count and hardware, then screen size and acoustic target against the supplied limits. Use the supplied column order and simple unquoted fields. |

The reader accepts up to 6 MB per file, 5 PDF pages, 120 tagged records, 14 MP photos or 90,000 text characters. Use IDs such as D01, D-101 or D102A. The current vocabulary supports FD30, FD60 and S suffixes, single or double leaves, LH/RH, oak, walnut, white or laminate and lever, access or panic hardware. Inspect each source for dropped records. Correct misread IDs in Documents → Inspect, or replace a document with corrected text. Missing fields, conflicts and OCR readings require review. Supporting drawing packages, product tables and rates must be agreed with the manufacturer before operational use.

## Architecture

FastAPI isolates CPU-bound OCR and PDF parsing from a browser-based editor. Browser-side pricing and SVG drawing updates let an estimator compare several designs without re-uploading the enquiry.

~~~mermaid
flowchart LR
  A[PDF / scan / text / CSV] --> B[PDF text or RapidOCR]
  B --> C[Tag and dimension extraction]
  C --> D[ID join and TF-IDF finish matching]
  D --> E[Exceptions and product checks]
  E --> F[Design review]
  F --> G[Rate card and estimate]
  G --> H[Sign-off and PDF / CSV]
  F --> I[Local revision history]
  G --> I
~~~

## Run and test

Use Python 3.11 and Node 22. Run from the repository root.

~~~sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
npm ci
npm run build
npm test
python -m unittest
python evaluate.py
uvicorn server:app --port 8528
~~~

Open http://127.0.0.1:8528/doortrace/ . With Chrome installed, run `pip install playwright` and `python browser_check.py` in another activated terminal. Set DEMO_URL to test a deployment. The check uses a disposable browser, writes outputs to /tmp/doortrace-checks and tests both the sample and an empty project. Run `python samples.py` to regenerate the published synthetic files. The Dockerfile includes the UI build. Run `docker build -t doortrace .` and `docker run --rm -p 127.0.0.1:8528:8000 doortrace`.

## Evaluation and boundaries

On the bundled examples, the text-layer plan yielded all 8 expected door IDs and the schedule yielded 8/8 widths. The separate synthetic [scan](docs/schedule.png) returned “Dol”, “D02Eaststair” and “D03” at the starts of its three rows. ID normalisation recovered the three expected IDs on that input. These are development fixtures, not independent accuracy estimates. OCR output can merge tags, omit records and confuse quantities. All OCR-linked records are held for review. [Inspect recognition](docs/v2/12-ocr.png) · [Compare sources](docs/v2/04-comparison.png) · [Review a design](docs/v2/06-design.png) · [Check costing](docs/v2/07-costing.png).

This prototype does not read native CAD/BIM models, infer dimensions from unlabeled geometry, validate statutory compliance, certify fire or acoustic performance, authenticate reviewers or issue binding quotations. The product screen tests a limited subset of attributes. A real deployment needs controlled product evidence and approved rules, secure storage, access control, versioned approvals and validation against unseen completed projects. Measure missed conflicts, corrections per doorset and time per quote against the current estimating process before rollout.

The original text-only prototype is preserved in the v0.1.0 release and legacy folder.
