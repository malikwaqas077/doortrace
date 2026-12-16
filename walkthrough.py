from PIL import Image, ImageDraw, ImageFont
import textwrap
slides=[
('overview',60,'Seven doorsets','Three schedule rows describe seven doorsets. One row disagrees with the specification. What can the estimator quote?'),
('ocr',180,'Read the schedule','This synthetic drawing contains three annotations. RapidOCR reads each row from a fixed region of the image.'),
('ocr',345,'Check the IDs','The OCR model read zero as the letter O three times. It also joined FD30 and the quantity 4 into FD304.'),
('sources',150,'Trace each value','The demo uses a manually checked transcription. Compare the door schedule with the separate specification notes.'),
('sources',300,'Match the finish','Character groups help match “painted white” to “white paint”. Dimensions and rating labels need an exact match.'),
('conflict',170,'Hold D02','The east stair record says FD60 on the schedule and FD30 in the notes. The estimator sees both original lines.'),
('conflict',310,'Pause export','The subtotal of £2,484 excludes D02. Export stays blocked while any line is disputed. No rating is approved by the software.'),
('review',90,'Review revision C','In this fictional example the revised specification confirms FD60. The matched subtotal rises by £455 to £2,939.'),
('review',330,'Check the estimate','Inspect the rates, the source pair and the quantity. An estimator must acknowledge the review before export.'),
('export',345,'Export the draft','The CSV includes both source records for each item. The next trial would measure missed conflicts and review time on unseen projects.')]
for i,(file,y,title,body) in enumerate(slides):
 im=Image.new('RGB',(1920,1080),'#0c313f')
 screen=Image.open('docs/'+file+'.png').crop((145,y,1295,y+650)).resize((1274,720))
 im.paste(screen,(50,185))
 d=ImageDraw.Draw(im)
 def put(x,y,t,n,c='white',bold=False):
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else '')+'.ttf',n)
    d.text((x,y),t,font=f,fill=c,spacing=14)
 put(50,65,'DOORTRACE     /     ESTIMATOR WALKTHROUGH',34,'#81e6cc',True)
 put(1700,65,f'{i+1:02}  /  10',32)
 put(1370,230,'\n'.join(textwrap.wrap(title,18)),43,'#81e6cc',True)
 put(1370,410,'\n'.join(textwrap.wrap(body,26)),32)
 put(50,965,'WAQAS AHMAD      /      Independent KTP prototype      •      Synthetic records and illustrative pricing',28)
 d.rectangle((0,1068,192*(i+1),1080),fill='#81e6cc')
 im.save(f'/tmp/doorframe{i}.png')
