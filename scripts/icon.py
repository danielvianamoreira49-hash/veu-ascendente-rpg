from PIL import Image,ImageDraw
import glob
for p in glob.glob('android/app/src/main/res/**/*.png',recursive=True):
    W,H=Image.open(p).size; s=min(W,H)*(0.22 if 'splash' in p else 0.34)
    im=Image.new('RGBA',(W,H),'#17132b'); d=ImageDraw.Draw(im); x,y=W/2,H/2
    d.polygon([(x,y-s),(x+s*.7,y),(x,y+s),(x-s*.7,y)],fill='#e8c56a')
    d.polygon([(x,y-s*.5),(x+s*.3,y),(x,y+s*.5),(x-s*.3,y)],fill='#8a5cff')
    im.save(p)
