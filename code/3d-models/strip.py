import cv2, numpy as np
ims=[cv2.imread(f'out/strip{i}.png',-1) for i in (0,1)]
for i in ims: print(i.shape, (i[...,3]>128).mean())
im=np.vstack(ims).astype(np.float32); A=im[...,3]/255; I=im[...,:3].copy(); k=A>.4; ker=np.ones((5,5),np.float32)
for _ in range(30):
    w=k.astype(np.float32); s=cv2.filter2D(I*w[...,None],-1,ker,borderType=cv2.BORDER_REPLICATE); c=cv2.filter2D(w,-1,ker,borderType=cv2.BORDER_REPLICATE); n=(~k)&(c>0); I[n]=s[n]/c[n][:,None]; k|=n
I[~k]=I[A>.5].mean(0); o=np.dstack([I,A*255]).clip(0,255).astype(np.uint8); cv2.imwrite('/home/claude/karts/site/public/tex/wall.webp',o,[cv2.IMWRITE_WEBP_QUALITY,82])
bg=np.full_like(I,200); v=(I*A[...,None]+bg*(1-A[...,None])).astype(np.uint8); cv2.imwrite('out/strip.jpg',cv2.resize(v,(1500,1500),interpolation=cv2.INTER_AREA))
