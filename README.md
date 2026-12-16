# DoorTrace
A self-initiated estimating prototype for the Leeds and Decrobond KTP. Streamlit keeps the evidence and exceptions on one screen and lets estimators test wording changes without sending documents to an external model.

Use Python 3.11. Run `pip install -r requirements.txt`, `python -m unittest` and `streamlit run app.py`. Alternatively build with `docker build -t doortrace .` and run `docker run -p 127.0.0.1:8501:8501 doortrace`.

## Try the synthetic example
Inspect D02. Its two labels disagree. The matched subtotal excludes that line (£2,484). In Source documents, simulate a confirmed revision by changing only D02 in the notes to FD60. Check the £2,939 total, acknowledge review and export the draft. Never change real source values just to clear a warning.

```mermaid
flowchart LR
  A[Schedule] --> C[Join by door ID]
  B[Notes] --> C
  C --> D[Size and label comparisons]
  C --> E[TF-IDF finish retrieval]
  D --> F[Hold exceptions]
  E --> F
  F --> G[Human review and CSV]
```

The parser accepts the sample text format only. Character n-grams rank two finish descriptions. Similarity thresholds are heuristics and may miss negation or unfamiliar finishes. All prices and records are fictional. No CAD ingestion, certification, compliance decision or commercial quotation. Tests exercise constructed cases and cannot establish accuracy on customer data.

Next, agree an annotated historical sample with estimators, add drawing OCR with page references and compare against manual entry on unseen projects. Track missed conflicts, field accuracy, corrections and review time before any integration.
