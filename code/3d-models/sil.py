import cv2, numpy as np, json
def trace(p, eps, k):
    g=cv2.imread(p,0); m=(g<22).astype(np.uint8)*255; m=cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k))); cs,h=cv2.findContours(m,cv2.RETR_CCOMP,cv2.CHAIN_APPROX_NONE); a=[cv2.contourArea(c) for c in cs]; i=int(np.argmax(a)); q=cs[i][:,0].astype(float); n=len(q); w=np.hanning(9); w/=w.sum(); q=np.stack([np.convolve(np.r_[q[-4:,j],q[:,j],q[:4,j]],w,'valid') for j in (0,1)],1); c=cv2.approxPolyDP(q.astype(np.float32)[:,None],eps,True)[:,0].astype(float)
    lo=c.min(0); hi=c.max(0); s=100/(hi[0]-lo[0]); c=(c-lo)*s; print(p,len(c),(hi-lo)*s); return c,'M'+' '.join(f'{x:.1f} {y:.1f}' for x,y in c)+'Z',float((hi-lo)[1]*s)
R=trace('out/sil-0.jpg',.7,5); V=trace('out/silr-0.jpg',.7,3)
KA=trace('out/silk-0.jpg',.9,3)
json.dump(dict(rex=R[0].tolist(),rexh=R[2],raptor=V[0].tolist(),raph=V[2]),open('out/sil.json','w')); open('/home/claude/karts/site/src/lib-sil.ts','w').write(f"// outlines traced from our own 3D dinosaurs\nexport const REX = {{ d: '{R[1]}', w: 100, h: {R[2]:.1f} }}\nexport const RAPTOR = {{ d: '{V[1]}', w: 100, h: {V[2]:.1f} }}\nexport const KART = {{ d: '{KA[1]}', w: 100, h: {KA[2]:.1f} }}\n")
im=np.full((520,2500,3),255,np.uint8)
for k,(c,ox,s) in enumerate(((R[0],20,8.6),(V[0],930,8.4),(KA[0],1850,5))): cv2.fillPoly(im,[np.round((c*s+[ox,40])*16).astype(np.int32)],(20,20,20),cv2.LINE_AA,4)
cv2.imwrite('out/silv.png',im)
