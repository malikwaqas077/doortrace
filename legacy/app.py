import streamlit as st
import pandas as pd
import json, hashlib
from pathlib import Path
from engine import SCHEDULE, NOTES, reconcile
st.set_page_config(page_title="DoorTrace | Estimate review", layout="wide")
st.markdown("""<style>
.block-container{padding-top:3.7rem;max-width:1180px}
[data-testid="stMetric"]{background:#eef6f6;border:1px solid #dce9eb;border-radius:12px;padding:12px 20px;color:#113b45}
</style><div style="background:linear-gradient(115deg,#0c313f,#11665e);color:white;padding:22px 32px;border-radius:14px"><small style="color:#89e9cf;letter-spacing:3px">DOORTRACE　 /　 ESTIMATING　　　　A-603　 ·　 LEVEL 01</small><h1 style="color:white;padding:8px 0">Schedule review</h1>Compare door records before they reach a quotation.</div>""",unsafe_allow_html=True)
st.caption("Synthetic office fit-out · Illustrative prices only · No fire performance or compliance assessment")
with st.expander("Drawing evidence  /  inspect OCR"):
    st.image("docs/schedule.png",width="stretch")
    raw=json.loads(Path("docs/ocr.json").read_text())
    st.table(pd.DataFrame({"Raw RapidOCR":[r[0] for r in raw],"Model score":[round(r[1],3) for r in raw],"Reviewed transcription":SCHEDULE.splitlines()}))
    st.info("All three IDs contain a letter O in place of zero. In the last row the rating and quantity merged. This example uses a saved OCR run and a manually checked transcription.")
def revision():
    st.session_state.spec=NOTES.replace("FD30 painted","FD60 painted")
def reset():
    st.session_state.spec=NOTES
    st.session_state.schedule=SCHEDULE
with st.expander("01　Source documents  /  edit sample"):
    schedule=st.text_area("Door schedule · ID, size in mm, rating, quantity",SCHEDULE,key="schedule",max_chars=8000)
    notes=st.text_area("Specification notes · one record per ID",NOTES,key="spec",max_chars=8000)
try:
    rows=reconcile(schedule,notes)
except ValueError as err:
    st.error(str(err))
    st.stop()
blocked=[r for r in rows if r['GBP'] is None]
st.button("Reset sample",on_click=reset)
a,b,c=st.columns(3)
a.metric("Doorsets requested",sum(r['Quantity'] for r in rows))
b.metric("Lines on hold",len(blocked))
c.metric("Matched subtotal","£"+format(sum(r['GBP'] or 0 for r in rows),','))
st.subheader("02　Reconciliation")
df=pd.DataFrame(rows)
df["GBP"]=df["GBP"].astype("Int64")
st.dataframe(df.iloc[:,:5], hide_index=True,width="stretch")
choice=st.selectbox("Inspect source evidence",[r['ID'] for r in blocked]+[r['ID'] for r in rows if r not in blocked])
record=next(r for r in rows if r['ID']==choice)
st.code(record['Schedule']+'\n'+record['Specification'],language=None)
if blocked:
    st.warning("Export paused. Check the original documents with the estimator. For the sample only, the revised D02 specification reads FD60. Load it below.")
    if schedule==SCHEDULE and notes==NOTES:
        st.button("Load verified sample revision C",on_click=revision,type="primary")
else:
    st.subheader("03　Estimator review")
    st.caption("Unit GBP = 180 + round(area in m² × 95) + 75 for FD60 + finish (oak 85, white 40).")
    ok=st.checkbox("I have reviewed the source pairs and illustrative rates", key=hashlib.sha256((schedule+"|"+notes).encode()).hexdigest())
    st.download_button("Export draft estimate",df.to_csv(index=False),"DoorTrace-draft.csv",disabled=not ok)
