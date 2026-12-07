from PIL import Image
import numpy as np
im = Image.open("public/assets/portraits/xiaoji-player.webp").convert("RGBA")
a = np.array(im.getchannel("A"))
h, w = a.shape
print("尺寸", w, h)
print("四角 alpha:", a[0,0], a[0,-1], a[-1,0], a[-1,-1])
print("透明像素占比: %.1f%%" % (100*np.count_nonzero(a<10)/a.size))
