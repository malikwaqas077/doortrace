"""Reconcile synthetic schedule rows with specification text."""
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SCHEDULE = """D01 Reception | 926 x 2040 | FD30 | 2
D02 East stair | 826 x 2040 | FD60 | 1
D03 First floor store | 926 x 2040 | FD30 | 4"""
NOTES = """D01 Reception door 926 × 2040 FD30 oak veneer
D02 East stair 826 x 2040 FD30 painted white
D03 First floor store 926x2040 FD30 white paint"""
CATALOG = ["oak veneer natural oak finish", "white paint painted white finish"]
RATES = [85, 40]
vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(3,5))
features = vectorizer.fit_transform(CATALOG)

def read_fields(line):
    dims = re.findall(r'\b(\d{3,4})\s*[x×]\s*(\d{3,4})\b', line, re.I)
    classes = re.findall(r'\bFD\w*', line.upper())
    if len(dims)!=1 or len(classes)!=1 or classes[0] not in ('FD30','FD60'):
        raise ValueError('Expected one size and one FD30 or FD60 label')
    return tuple(map(int,dims[0])), classes[0]

def reconcile(schedule, notes):
    if max(len(schedule),len(notes))>8000:
        raise ValueError('Limit each input to 8,000 characters')
    def index(data):
        out={}
        for line in data.strip().splitlines():
            key=line.split()[0].upper() if line.strip() else ''
            if not re.fullmatch('D[0-9]+',key) or key in out:
                raise ValueError('Use unique door IDs, e.g. D01, on each line')
            out[key]=line
        return out
    rows, specs=index(schedule),index(notes)
    if not rows or specs.keys()-rows.keys():
        raise ValueError('Check schedule and unmatched specification IDs')
    result=[]
    for key,line in rows.items():
        note=specs.get(key,'')
        dims,rating=read_fields(line)
        qty=int(line.split('|')[-1])
        if not 1<=qty<=999 or min(dims)<100:
            raise ValueError('Check quantity or size')
        flags=[]
        try:
            size, label=read_fields(note)
            if dims!=size: flags.append('Size mismatch')
            if rating!=label: flags.append(f'{rating} vs {label}')
        except ValueError:
            flags.append('Missing or ambiguous specification')
        sims=cosine_similarity(vectorizer.transform([note]),features)[0]
        choice=int(sims.argmax())
        if max(sims)<.35 or min(sims)>.2:
            flags.append('Review finish')
        unit=180 + round(dims[0]*dims[1]*95/1e6) + (75 if rating=='FD60' else 0) + RATES[choice]
        result.append(dict(ID=key,Quantity=qty,Finish=['Oak veneer','White paint'][choice] if 'Review finish' not in flags else 'Unknown',
            Check=', '.join(flags) or 'Matched',GBP=None if flags else unit*qty,
            Schedule=line,Specification=note))
    return result
