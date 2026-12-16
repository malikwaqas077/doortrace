import streamlit as st
import pandas as pd
from engine import SCHEDULE, NOTES, reconcile
st.set_page_config(page_title="DoorTrace | Estimate review", layout="wide")
st.markdown('<div style="background:#123941;color:white;padding:22px 32px;border-radius:14px"><small style="color:#7ae5cb;letter-spacing:3px">DOORTRACE　 /　 ESTIMATING</small><h1 style="color:white">Schedule review</h1>Compare door records before they reach a quotation.</div>',unsafe_allow_html=True)
st.caption("Synthetic office fit-out · Illustrative prices only · No fire performance or compliance assessment")
with st.expander("01　Source documents  /  edit sample"):
    schedule=st.text_area("Door schedule · ID, size in mm, rating, quantity",SCHEDULE)
    notes=st.text_area("Specification notes · one record per ID",NOTES)
try:
    rows=reconcile(schedule,notes)
except ValueError as err:
    st.error(str(err))
    st.stop()
blocked=[r for r in rows if r['GBP'] is None]
a,b,c=st.columns(3)
a.metric("Doorsets requested",sum(r['Quantity'] for r in rows))
b.metric("Lines on hold",len(blocked))
c.metric("Matched subtotal","£"+format(sum(r['GBP'] or 0 for r in rows),','))
st.subheader("02　Reconciliation")
df=pd.DataFrame(rows)
st.dataframe(df.iloc[:,:5], hide_index=True,width="stretch")
choice=st.selectbox("Inspect source evidence",[r['ID'] for r in blocked]+[r['ID'] for r in rows if r not in blocked])
record=next(r for r in rows if r['ID']==choice)
st.code(record['Schedule']+'\n'+record['Specification'],language=None)
if blocked:
    st.warning("Export paused. Check the original documents with the estimator. For the sample only, the revised D02 specification reads FD60. Edit it above.")
else:
    st.subheader("03　Estimator review")
    st.caption("Unit GBP = 180 + round(area in m² × 95) + 75 for FD60 + finish (oak 85, white 40).")
    ok=st.checkbox("I have reviewed the source pairs and illustrative rates")
    st.download_button("Export draft estimate",df.to_csv(index=False),"DoorTrace-draft.csv",disabled=not ok)
