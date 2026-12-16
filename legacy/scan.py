"""Generate a synthetic drawing extract and read the three known annotation regions."""
import json
from PIL import Image, ImageDraw, ImageFont
from rapidocr_onnxruntime import RapidOCR
from engine import SCHEDULE

im=Image.new('RGB',(1300,425),'#f4f9fa')
d=ImageDraw.Draw(im)
font=lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',n)
d.text((30,14),'A-603    /    LEVEL 01      •      DOOR SCHEDULE      /      REV B                            SYNTHETIC',font=font(26),fill='#145964')
ocr=RapidOCR(intra_op_num_threads=2,inter_op_num_threads=1)
items=[]
for i,line in enumerate(SCHEDULE.splitlines()):
    y=65+116*i
    d.rectangle((35,y+6,82,y+100),outline='#175260',width=3)
    d.line([(35,y+6),(82,y+53),(35,y+100)],fill='#175260',width=2)
    d.line((0,y,1300,y),fill='#bcd3d8')
    d.text((130,y+25),line.replace('|','   '),font=font(36),fill='#122e40')
    import numpy as np
    found,_=ocr(np.array(im.crop((108,y+5,1250,y+105))),use_det=False,use_cls=False)
    print(found)
    items.append(found[0])
im.save('docs/schedule.png')
with open('docs/ocr.json','w') as out: json.dump(items,out,indent=2)
