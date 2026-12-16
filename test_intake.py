from unittest import TestCase
from pathlib import Path
from fastapi.testclient import TestClient
from server import app
from intake import extract, read, parse


class TestReader(TestCase):
    def test_plan(self):
        r = read(Path("web/Level-01.pdf").read_bytes(), "pdf")
        self.assertEqual(
            [x["id"] for x in r["records"]], [f"D{i:02}" for i in range(1, 9)]
        )
        self.assertTrue(all(0 < x["x"] < 1 and 0 < x["y"] < 1 for x in r["records"]))

    def test_csv(self):
        r = read(
            b"Door ID,Width mm,Height,Qty,Fire,Acoustic dB,Leaves,Handing,Finish,Hardware\nD-43,876,2100,3,30,35,1,RH,oak,lever",
            "csv",
        )["records"][0]
        self.assertEqual(r["id"], "D43")
        self.assertEqual(
            r["fields"],
            dict(
                width=876,
                height=2100,
                qty=3,
                fire="FD30",
                db=35,
                leaves=1,
                hand="RH",
                finish="Oak",
                hardware="Lever",
            ),
        )

    def test_ambiguous(self):
        for t in ["oak and walnut", "not oak", "no white paint", "unknown"]:
            self.assertNotIn("finish", extract(t))

    def test_document_api(self):
        client = TestClient(app)
        for name in [
            "Schedule.csv",
            "Specification.txt",
            "Site.csv",
            "Revision-C.txt",
            "Level-01.pdf",
        ]:
            res = client.post(
                "/doortrace/read",
                files={"file": (name, Path("web", name).read_bytes())},
            )
            self.assertEqual(len(res.json()["records"]), 8)
        for name in ["bad.pdf", "bad.exe", "bad.png"]:
            self.assertIn(
                client.post(
                    "/doortrace/read", files={"file": (name, b"invalid")}
                ).status_code,
                [400, 422],
            )

    def test_scan_correction(self):
        for src in ("Dol Reception", "D01Reception", "DO1 reception"):
            rec = parse([(1, 0, 0, src, 0.75)])[0]
            self.assertEqual(rec["id"], "D01")
            self.assertEqual(rec["raw"], src)
