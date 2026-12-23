from PIL import Image,ImageDraw
from pathlib import Path
size=2048
img=Image.new('RGB',(size,size))
d=ImageDraw.Draw(img)
for y in range(size):
 t=y/size
 d.line((0,y,size,y),fill=(int(28-13*t),int(102-62*t),int(145-77*t)))
d.polygon([(1024,670),(710,506),(336,477),(336,1380),(711,1413),(1024,1570)],fill='#f4fcff')
d.polygon([(1080,670),(1394,506),(1724,477),(1724,1380),(1394,1413),(1080,1570)],fill='#8be5cd')
d.line([(488,819),(805,887)],fill='#26769a',width=73)
d.line([(488,1026),(760,1086)],fill='#26769a',width=73)
d.ellipse((1150,970,1890,1710),fill='#057863',outline='#e4fff5',width=44)
d.line([(1320,1326),(1462,1476),(1727,1193)],fill='white',width=90,joint='curve')
img.resize((1024,1024),Image.Resampling.LANCZOS).save('build/icon.png')
mask=Image.new('L',img.size)
ImageDraw.Draw(mask).rounded_rectangle((0,0,size-1,size-1),radius=436,fill=255)
img.putalpha(mask)
def shrink(n):return img.resize((n,n),Image.Resampling.LANCZOS)
shrink(512).save('build/shiti.ico',sizes=[(i,i) for i in [16,24,32,48,64,128,256]])
shrink(1024).save('build/shiti.icns')
shrink(192).save('build/android.png')
