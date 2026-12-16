from pathlib import Path
import logging
from fastapi import FastAPI, HTTPException, Request, UploadFile
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from intake import lock, read

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware("http")
async def limit(request: Request, call_next):
    if request.method == "POST":
        if (
            request.headers.get("sec-fetch-site") == "cross-site"
            or not request.headers.get("content-length", "").isdigit()
            or int(request.headers["content-length"]) > 6500000
        ):
            from fastapi.responses import PlainTextResponse

            return PlainTextResponse("Invalid request or file too large", 413)
    res = await call_next(request)
    res.headers["X-Content-Type-Options"] = "nosniff"
    res.headers["Cache-Control"] = "no-cache"
    res.headers["Referrer-Policy"] = "no-referrer"
    return res


@app.get("/")
def start():
    return RedirectResponse("/doortrace/")


@app.get("/doortrace/_stcore/health")
def health():
    return "ok"


@app.post("/doortrace/read")
def ingest(file: UploadFile):
    ext = Path(file.filename or "").suffix.lower()[1:]
    if ext not in ("txt", "csv", "pdf", "png", "jpg", "jpeg"):
        raise HTTPException(400, "Use PDF, JPG, PNG, TXT or CSV.")
    if not lock.acquire(timeout=6):
        raise HTTPException(503, "Reader busy. Retry shortly.")
    try:
        result = read(file.file.read(), ext)
        logging.info("Processed %s with %d tags", ext, len(result["records"]))
        return result
    except Exception as e:
        raise HTTPException(
            422,
            str(e)
            if isinstance(e, ValueError)
            and str(e).startswith(
                ("Check CSV", "Use PDFs", "Split this", "Text limit", "Please reduce")
            )
            else "Could not read this file. Check the format or paste the source text.",
        ) from e
    finally:
        lock.release()


app.mount("/doortrace", StaticFiles(directory="web", html=True))
