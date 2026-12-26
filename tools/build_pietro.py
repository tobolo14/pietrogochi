"""Scolpisce Pietro (bulldog tigrato) come campo di distanza, lo riga e lo anima. Output: pietro.glb + pietro-glb.json"""
import numpy as np, json, struct, io, base64, sys, os
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
from PIL import Image, ImageDraw
OUT=sys.argv[1]; VOX=float(sys.argv[2]) if len(sys.argv)>2 else .0118
F=np.float32; A=lambda *v:np.array(v,F)
rng=np.random.default_rng(7); NG=rng.random((48,48,48)).astype(F)
def noise(p,f,seed=0.):
    q=(p*f+seed).reshape(-1,3).T%48
    return map_coordinates(NG,q,order=1,mode='grid-wrap').reshape(p.shape[:-1])
def fbm(p,f,s=0.): return (noise(p,f,s)+.5*noise(p,f*2.1,s+7)+.25*noise(p,f*4.3,s+3))/1.75
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k):
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
# ---------- skeleton (rest position in world, all axes aligned) ----------
B={}; order=[]
def bone(n,par,*p): B[n]=(par,np.array(p,float)); order.append(n)
bone('radice',None,0,0,0); bone('bacino','radice',0,.74,-.5); bone('schiena','bacino',0,.75,-.15)
bone('pancia','schiena',0,.7,-.08); bone('petto','schiena',0,.75,.2); bone('collo','petto',0,.86,.42)
H=np.array([0,1.05,.76]); bone('testa','collo',0,.98,.6)
bone('mandibola','testa',0,H[1]-.13,H[2]+.04); bone('lingua','mandibola',0,H[1]-.165,H[2]+.1)
for s,n in((1,'S'),(-1,'D')):
    bone('orecchio'+n,'testa',s*.18,H[1]+.19,H[2]-.05); bone('punta_orecchio'+n,'orecchio'+n,s*.29,H[1]+.215,H[2]-.0)
    bone('occhio'+n,'testa',s*.128,H[1]+.040,H[2]+.170); bone('palpebra'+n,'testa',s*.128,H[1]+.040,H[2]+.170)
bone('coda','bacino',0,.88,-.70); bone('coda2','coda',0,.97,-.79)
for s,n in((1,'S'),(-1,'D')):
    bone('spalla'+n,'petto',s*.215,.6,.32); bone('gomito'+n,'spalla'+n,s*.228,.38,.28); bone('zampa_ant'+n,'gomito'+n,s*.232,.12,.325)
    bone('anca'+n,'bacino',s*.19,.62,-.52); bone('ginocchio'+n,'anca'+n,s*.205,.42,-.42); bone('zampa_post'+n,'ginocchio'+n,s*.205,.23,-.66)
IDX={n:i for i,n in enumerate(order)}
# ---------- sdf primitives ----------
def ell(c,r):
    c=A(*c);r=A(*r)
    def f(p):
        q=(p-c)/r; k0=np.sqrt((q*q).sum(-1))+1e-6; q=q/r; k1=np.sqrt((q*q).sum(-1))+1e-6; return k0*(k0-1)/k1
    return f
def cone(a,b,ra,rb):
    a=A(*a);b=A(*b)
    def f(p):
        ab=b-a; t=np.clip(((p-a)@ab)/(ab@ab),0,1); d=p-a-t[...,None]*ab; return np.sqrt((d*d).sum(-1))-(ra+(rb-ra)*t)
    return f
def ribbon(pts,ws,th,wd):
    # curva liscia campionata (Catmull-Rom sui 3 punti)
    q=np.array(pts,float); tt=np.linspace(0,1,15); a,b,c_=q; m=2*b-.5*(a+c_); P=[A(*((1-t)**2*a+2*t*(1-t)*m+t*t*c_)) for t in tt]
    ws=[np.interp(t,[0,.5,1],ws) for t in tt]; wd=A(*wd); wd=wd/np.linalg.norm(wd)
    def f(p):
        best=None
        for i in range(len(P)-1):
            a,b=P[i],P[i+1]; ab=b-a; W_=wd-ab*(wd@ab)/(ab@ab); W_=W_/np.linalg.norm(W_); t=np.clip(((p-a)@ab)/(ab@ab),0,1); d=p-a-t[...,None]*ab
            w=ws[i]+(ws[i+1]-ws[i])*t; u=d@W_; r=d-u[...,None]*W_; n=np.sqrt((r*r).sum(-1))
            du=np.maximum(np.abs(u)-w,0); k=np.sqrt(du*du+n*n)-th
            best=k if best is None else np.minimum(best,k)
        return best
    return f
h=lambda x,y,z:(x,H[1]+y,H[2]+z)
PR=[] # (fn,k,bone,group)
def add(fn,k,b,g='u'): PR.append((fn,k,b,g))
add(ell((0,.70,.30),(.30,.30,.33)),.1,'petto'); add(ell((0,.72,.02),(.285,.265,.38)),.12,'schiena')
add(ell((0,.67,-.06),(.25,.24,.32)),.12,'pancia')
add(ell((0,.75,-.30),(.235,.21,.30)),.14,'schiena'); add(ell((0,.74,-.53),(.25,.225,.235)),.14,'bacino')
add(cone((0,.82,.38),(0,.97,.62),.25,.225),.12,'collo')
add(ell((0,.60,.47),(.17,.19,.14)),.12,'petto')
for s,n in((1,'S'),(-1,'D')):
    add(ell((s*.205,.66,.31),(.135,.22,.17)),.09,'spalla'+n)
    add(cone((s*.222,.55,.32),(s*.232,.38,.285),.118,.092),.08,'spalla'+n)
    add(cone((s*.23,.38,.285),(s*.234,.12,.325),.09,.07),.05,'gomito'+n)
    add(ell((s*.238,.062,.375),(.088,.062,.115)),.05,'zampa_ant'+n)
    for j,(dx,dz) in enumerate(((-.056,.07),(-.02,.098),(.022,.098),(.058,.07))): add(ell((s*.238+dx,.043,.375+dz),(.027,.04,.045)),.016,'zampa_ant'+n)
    add(ell((s*.185,.58,-.52),(.125,.235,.19)),.09,'anca'+n)
    add(cone((s*.2,.46,-.46),(s*.205,.24,-.645),.115,.066),.07,'ginocchio'+n)
    add(cone((s*.205,.23,-.65),(s*.21,.08,-.60),.062,.058),.04,'zampa_post'+n)
    add(ell((s*.212,.055,-.555),(.078,.055,.11)),.045,'zampa_post'+n)
    for j,(dx,dz) in enumerate(((-.05,.068),(-.018,.092),(.018,.092),(.05,.068))): add(ell((s*.212+dx,.038,-.555+dz),(.024,.036,.04)),.015,'zampa_post'+n)
add(cone((0,.87,-.68),(0,.97,-.79),.075,.055),.07,'coda'); add(cone((0,.97,-.79),(.035,1.03,-.755),.055,.036),.035,'coda2')
# head
for s in(1,-1):
    add(ell(h(s*.085,.085,-.03),(.185,.19,.225)),.05,'testa')
    add(ell(h(s*.165,-.07,.0),(.125,.165,.17)),.075,'testa')
    add(ell(h(s*.118,.108,.135),(.085,.05,.085)),.05,'testa')
    add(ell(h(s*.128,-.012,.165),(.075,.035,.06)),.04,'testa')
    add(ell(h(s*.09,-.105,.215),(.108,.108,.125)),.024,'testa')      # labbra pendenti
    add(ell(h(s*.125,-.165,.15),(.068,.085,.105)),.03,'testa')
    add(cone(h(0,.055,.243),h(s*.13,-.025,.235),.03,.03),.022,'testa')  # ruga sul naso
    n='S' if s>0 else 'D'
    add(ribbon([h(s*.165,.165,-.05),h(s*.245,.238,-.035),h(s*.305,.205,.0)],[.075,.092,.092],.018,(-s*.25,0,1)),.035,'orecchio'+n)
    add(ribbon([h(s*.300,.209,.0),h(s*.348,.125,.03),h(s*.335,.03,.075)],[.092,.082,.024],.0175,(-s*.25,0.05,1)),.012,'punta_orecchio'+n)
add(ell(h(0,-.045,.21),(.13,.085,.12)),.04,'testa')
add(ell(h(0,-.12,-.05),(.18,.17,.2)),.09,'testa')
NOSE=ell(h(0,-.012,.325),(.074,.052,.045)); add(NOSE,.018,'testa')
add(ell(h(0,-.20,.165),(.125,.062,.15)),.03,'mandibola','j'); add(ell(h(0,-.185,.275),(.085,.045,.045)),.03,'mandibola','j')
CARVE=[ell(h(0,-.163,.2),(.098,.017,.17))]+[ell(h(s*.033,-.022,.372),(.016,.013,.022)) for s in(1,-1)]+[cone(h(0,-.045,.36),h(0,-.15,.355),.008,.009)]+[ell(h(s*.130,.040,.222),(.047,.031,.055)) for s in(1,-1)]
GR=[cone(h(s*.050,.036,.304),h(s*.120,-.008,.292),.004,.004) for s in(1,-1)]
CARVE+=GR
def field(p,detail=True):
    u=None;j=None
    for fn,k,b,g in PR:
        d=fn(p)
        if g=='u': u=d if u is None else smin(u,d,k)
        else: j=d if j is None else smin(j,d,k)
    d=smin(u,j,.012)
    for i,c in enumerate(CARVE): 
        k=.014; d=-smin(-d,c(p),k)
    # solco frontale, pieghe del collo e delle guance
    x,y,z=p[...,0],p[...,1]-H[1],p[...,2]-H[2]
    if detail:
        d=d+.007*np.exp(-(x/.03)**2)*ss(.03,.10,y)*ss(.24,.14,y)*ss(-.02,.12,z)
        nw=np.exp(-(((p[...,2]-.36)/.12)**2))*ss(.62,.8,p[...,1])
        d=d+nw*.007*np.sin((p[...,2]+.35*p[...,1]+.03*noise(p,4))*75)
        sx=np.abs(x); nn_=noise(p,14)*.6
        rm=np.sqrt(((sx-.05)*1.0)**2+(y+.09)**2+(z-.22)**2); d=d+.0055*np.sin((rm+.02*nn_)*120)*ss(.150,.175,rm)*ss(.275,.235,rm)*ss(.02,-.03,y)*ss(-.02,.08,z)   # pieghe delle guance
        d=d+.0045*np.sin((y+.35*sx+.02*nn_)*135)*ss(.075,.10,y)*ss(.19,.15,y)*ss(.12,.06,sx)*ss(.08,.14,z)                     # rughe della fronte
        d=d+(fbm(p,9)-.5)*.008*ss(.27,.22,np.abs(x)*(p[...,1]>.95))
    return d
# ---------- meshing ----------
lo=A(-.46,-.02,-.90); hi=A(.46,1.36,1.18)
ax=[np.arange(lo[i],hi[i],VOX,dtype=F) for i in range(3)]
vol=np.empty([len(a) for a in ax],F)
yz=np.stack(np.meshgrid(ax[1],ax[2],indexing='ij'),-1)
for i in range(0,len(ax[0]),8):
    xs=ax[0][i:i+8]; g=np.empty((len(xs),)+yz.shape[:2]+(3,),F); g[...,0]=xs[:,None,None]; g[...,1:]=yz; vol[i:i+8]=field(g)
V,T,_,_=marching_cubes(vol,0,spacing=(VOX,)*3); V=(V+lo).astype(F)
V[:,1]=np.maximum(V[:,1],0)
# componente connessa principale
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
n=len(V); g=coo_matrix((np.ones(len(T)*2),(np.r_[T[:,0],T[:,1]],np.r_[T[:,1],T[:,2]])),(n,n)); _,lab=connected_components(g,False)
keep=lab==np.bincount(lab).argmax(); mp=np.cumsum(keep)-1; T=mp[T[keep[T[:,0]]]]; V=V[keep]
e=.004; N=np.stack([field(V+A(*(np.eye(3)[i]*e)))-field(V-A(*(np.eye(3)[i]*e))) for i in range(3)],-1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
f=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); 
if (f*N[T[:,0]]).sum()<0: T=T[:,::-1]
print('verts',len(V),'tris',len(T))
# ---------- weights ----------
def weights(P,sharp=26.):
    D=np.full((len(P),len(order)),9.,F)
    for fn,k,b,g in PR: D[:,IDX[b]]=np.minimum(D[:,IDX[b]],fn(P))
    dm=D.min(1,keepdims=True); W=np.exp(-(D-dm)*sharp)
    # testa/mandibola: taglio netto; mandibola solo davanti
    yy=P[:,1]-H[1]; zz=P[:,2]-H[2]
    lower=ss(-.158,-.170,yy)*ss(.0,.12,zz)*ss(.135,.115,np.abs(P[:,0]))
    d_j=PR_J(P); d_fl=np.minimum(FL(P),9); lower=lower*(d_j<d_fl+.004)
    W[:,IDX['mandibola']]=0; W*= (1-lower)[:,None]; W[:,IDX['mandibola']]=lower*W.sum(1).clip(1)
    # orecchie non influenzano il cranio lontano
    for n,s in(('S',1),('D',-1)):
        m=ss(.15,.21,P[:,0]*s)
        for q in('orecchio','punta_orecchio'): W[:,IDX[q+n]]*=m
        for q in('spalla','gomito','zampa_ant','anca','ginocchio','zampa_post'): W[:,IDX[q+n]]*=ss(-.02,.09,P[:,0]*s)
    W/=W.sum(1,keepdims=True); J=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,J,1); w[w<.004]=0; w/=w.sum(1,keepdims=True)
    J[w==0]=0; return J.astype(np.uint8),w.astype(F)
jaws=[p[0] for p in PR if p[3]=='j']; PR_J=lambda P:np.minimum(jaws[0](P),jaws[1](P))
fl=[p[0] for p in PR if p[2]=='testa' and p[3]=='u'][:0]
_fl=[ell(h(s*.09,-.105,.215),(.108,.108,.125)) for s in(1,-1)]+[ell(h(s*.125,-.165,.15),(.068,.085,.105)) for s in(1,-1)]
FL=lambda P:np.min([q(P) for q in _fl],0)
J,W=weights(V)
# ---------- paint (sRGB 0..1) ----------
c=lambda *v:np.array(v,F)/255
def mix(a,b,t): return a+(b-a)*t[:,None]
def brindle(P):
    warp=fbm(P,5,2)*.22; st=P.copy(); st[:,2]=(P[:,2]+warp+P[:,1]*.22)*3.4; st[:,1]*=.75; st[:,0]*=.75
    s=ss(.46,.68,fbm(st,5.2,11)); fine=fbm(np.stack([P[:,0]*.8,P[:,1]*.8,(P[:,2]+warp)*4],-1),12,5)
    col=mix(c(150,98,58),c(190,142,92),ss(.35,.75,fbm(P,3,21))); col=mix(col,c(66,42,30),s*.72); col=mix(col,c(96,60,38),ss(.5,.75,fine)*.45)
    return mix(col,c(84,58,46),ss(.78,.98,P[:,1])*.38)
def paint(P):
    x,y,z=P[:,0],P[:,1],P[:,2]; hx,hy,hz=x,y-H[1],z-H[2]
    n1=(fbm(P,8)-.5)*.13; n2=(fbm(P,22,4)-.5)*.05; e=n1+n2
    br=brindle(P); white=mix(c(246,240,232),c(226,206,192),ss(.45,.8,fbm(P,7,9))*.5); tan=mix(c(158,98,56),c(104,66,44),ss(.4,.7,fbm(P,11,3)))
    w=np.zeros(len(P),F)
    chest=ss(.05,-.02,np.abs(x)-.17+e-(.62-y)*.10)*ss(.30,.36,z)*ss(.9,.82,y); w=np.maximum(w,chest*(1-ss(.10,.13,-x)*ss(.60,.56,y))*(1-ss(.13,.16,x)*ss(.60,.56,y)))
    w=np.maximum(w,ss(.47,.43,y+e*.5)*ss(.13,.09,np.abs(x))*ss(-.5,-.3,z)*.8)
    w=np.maximum(w,ss(.31,.27,y+e+np.abs(x-.24)*.1)*(x>0)*(z>.1))                         # calzino anteriore sinistro
    w=np.maximum(w,ss(.075,.05,y+e*.6)*(x<0)*(z>.1)*.85)                               # dita anteriore destro
    w=np.maximum(w,ss(.17,.13,y+e*.6)*(z<-.2))
    col=mix(br,white,w)
    # testa bianca
    isH=ss(-.27,-.23,hz+e*.4+np.maximum(-hy-.05,0)*.4)*ss(.72,.78,y)
    earm=np.maximum(J_ear(P),0)
    side=np.abs(hx)
    pD=ss(-.03,.03,(-hx-.092+e*.6-np.clip(hy-.05,0,.2)*.42-np.maximum(-hy,0)*.35))*ss(-.13,-.07,hy+e*.4+hz*.10)*ss(.265,.215,hz+e*.3)   # toppa occhio destro
    pD=np.maximum(pD,ss(.17,.2,-hx+e*.3)*ss(-.16,-.1,hy+e)*ss(.12,.04,hz))
    pS=ss(.165,.20,hx+e*.55)*ss(.10,.05,hz+e*.4)*ss(-.21,-.13,hy+e*.4)                # base orecchio sinistro
    spot=ss(.034,.024,np.sqrt((hx+.085)**2+(hz+.17)**2)+e*.2)*(hy>.1)
    hw=np.clip(isH*(1-np.maximum(np.maximum(pD,pS),spot)),0,1); hb=np.maximum(np.maximum(pD,pS),spot)*isH
    col=mix(col,tan,hb); col=mix(col,white,hw)
    col=mix(col,mix(c(82,58,50),c(58,42,38),ss(.3,.7,fbm(P,10,8))),earm)
    # muso: rosa, labbra scure, lacrime
    pink=ss(.16,.05,np.abs(hx)-.02+e)*ss(.10,.2,hz)*ss(.05,-.02,hy)*.30; col=mix(col,c(214,176,164),pink*isH)
    cr=ss(.035,.0,np.abs(hy+.055+(.155-hx.__abs__())*-.9)+0*e)*ss(.10,.13,side)*ss(.19,.165,side)*ss(.10,.14,hz)*ss(-.16,-.10,hy)*ss(.02,-.01,hy); 
    ln=ss(.03,.004,np.abs(np.sqrt(side**2+(np.maximum(hy+.05,-1))**2*0)-0))*0
    lip=ss(-.128,-.155,hy+e*.25)*ss(.12,.2,hz)*ss(.15,.11,side); col=mix(col,c(74,60,60),lip*.85)
    chin=ss(-.20,-.225,hy)*ss(.12,.2,hz); col=mix(col,white,chin*.7)
    phil=ss(.055,.03,side+e*.3)*ss(.29,.32,hz)*ss(.03,-.0,hy); col=mix(col,c(62,52,54),phil*.85)
    ey=np.sqrt((side-.128)**2+(hy-.042)**2*1.5+(hz-.21)**2); col=mix(col,c(38,26,24),ss(.068,.044,ey)*.9)
    gr=np.min([q(P) for q in GR],0); col=mix(col,c(92,58,48),ss(.022,.004,gr)*.45)
    nose=ss(.016,.009,NOSE(P)+n2*.1); col=mix(col,c(34,31,35),nose)
    cav=ss(.005,-.001,CARVE[0](P)-.006)*ss(-.13,-.15,hy); col=mix(col,c(128,46,54),cav*ss(.31,.27,hz))
    toe=ss(.05,.03,y)*ss(.008,.0,np.minimum(np.abs(z-.488),np.abs(z+.45)))*.0; 
    return col,nose
def J_ear(P):
    s=np.abs(P[:,0]); hy,hz=P[:,1]-H[1],P[:,2]-H[2]
    return ss(.205,.235,s+(noise(P,25)-.5)*.03)*ss(-.02,.02,hy)*ss(-.17,-.13,hz)*ss(.55,.75,np.clip(J_w(P),0,1))
def J_w(P):
    d=np.min([fn(P) for fn,k,b,g in PR if 'orecchio' in b],0); return ss(.018,.0,d)
C,NM=paint(V)
ao=np.ones(len(V),F)
for hh,wt in((.02,.35),(.05,.35),(.11,.3)): ao-=wt*np.clip(1-field(V+N*hh,False)/hh,0,1)
ao=np.clip(ao,0,1); C=C*(.38+.62*ao[:,None])
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
# ---------- parti separate ----------
def sphere(c0,r,nu=40,nv=28,col=None,half=None,tilt=0,squash=(1,1,1)):
    v=np.linspace(0,np.pi if half is None else half,nv); u=np.linspace(0,2*np.pi,nu+1)
    vv,uu=np.meshgrid(v,u,indexing='ij'); d=np.stack([np.sin(vv)*np.cos(uu),np.cos(vv),np.sin(vv)*np.sin(uu)],-1).reshape(-1,3)
    cc=col(d); t=tilt; R=np.array([[1,0,0],[0,np.cos(t),-np.sin(t)],[0,np.sin(t),np.cos(t)]]); d2=d@R.T
    P=np.array(c0)+d2*r*np.array(squash); Nn=d2/np.array(squash); Nn/=np.linalg.norm(Nn,axis=1,keepdims=True)
    I=[]; m=nu+1
    for i in range(nv-1):
        for j in range(nu): a=i*m+j; I+=[(a,a+1,a+m),(a+1,a+m+1,a+m)]
    return P.astype(F),Nn.astype(F),cc.astype(F),np.array(I)
parts=[]
def rigid(m,b,mat): P,Nn,cc,I=m; JJ=np.zeros((len(P),4),np.uint8); JJ[:,0]=IDX[b]; WW=np.zeros((len(P),4),F); WW[:,0]=1; parts.append((mat,P,Nn,lin(cc),I,JJ,WW,None))
for s,n in((1,'S'),(-1,'D')):
    p0=B['occhio'+n][1]; fw=np.array([s*.16,-.02,1.]); fw/=np.linalg.norm(fw)
    def eye(d,fw=fw):
        a=np.arccos(np.clip(d@fw,-1,1)); col=np.tile(c(196,170,160),(len(d),1)); col=mix(col,c(30,17,13),ss(1.12,1.0,a)); col=mix(col,c(70,38,22),ss(.92,.6,a)); col=mix(col,c(12,8,8),ss(.46,.38,a))
        hl=np.array([.18,.36,.9]); hl/=np.linalg.norm(hl); return mix(col,c(255,255,255),ss(.17,.11,np.arccos(np.clip(d@hl,-1,1))))
    # polo verso +z per densita' sull'iride
    e0=sphere(p0,.0405,56,56,lambda d:eye(np.stack([d[:,0],-d[:,2],d[:,1]],-1)),tilt=np.pi/2); rigid(e0,'occhio'+n,'occhi')
    fur=c(120,76,48) if s<0 else c(200,172,160)
    lid=lambda d,fur=fur:mix(np.tile(fur,(len(d),1)),c(34,22,20),ss(.34,.10,d[:,1]))
    rigid(sphere(p0,.0440,40,16,lid,half=np.pi/2,tilt=-.27),'palpebra'+n,'pelo')
    rigid(sphere(p0,.0434,40,14,lid,half=np.pi/2,tilt=np.pi+.50),'testa','pelo')
    cv=lambda d:np.tile(c(244,236,214),(len(d),1)); rigid(sphere((s*.055,H[1]-.172,H[2]+.262),.012,12,10,cv,squash=(.8,2,.8)),'mandibola','denti')
def hair(a,b,r0,b_):
    a=np.array(a);b=np.array(b); n=7; P=[];I=[]; mid=(a+b)/2+np.array([0,.012,0])
    for i in range(n):
        t=i/(n-1); q=(1-t)**2*a+2*t*(1-t)*mid+t*t*b
        for k in range(3): P.append(q+r0*(1-t*.9)*np.array([0,np.cos(k*TAU_/3),np.sin(k*TAU_/3)]))
    for i in range(n-1):
        for k in range(3): u=i*3+k;w=i*3+(k+1)%3; I+=[(u,w,u+3),(w,w+3,u+3)]
    P=np.array(P); c0=P-np.repeat(P.reshape(-1,3,3).mean(1),3,0); rigid((P.astype(F),(c0/(np.linalg.norm(c0,axis=1,keepdims=True)+1e-9)).astype(F),np.tile(c(70,58,54),(len(P),1)).astype(F),np.array(I)),b_,'denti')
TAU_=2*np.pi; rw=np.random.default_rng(5)
for s in(1,-1):
    for k in range(9): y=-.075-.022*(k%3)-rw.random()*.008; z=.285-.03*(k//3); hair(h(s*(.135+.018*(k//3)),y,z),h(s*(.245+rw.random()*.05),y-.02+rw.random()*.05,z+.03-rw.random()*.07),.0011,'testa')
rigid(sphere((0,H[1]-.172,H[2]+.165),.09,36,24,lambda d:mix(np.tile(c(222,112,120),(len(d),1)),c(176,70,84),np.exp(-(d[:,0]/.09)**2)*(d[:,1]>0)),squash=(.68,.11,1.05)),'lingua','lingua')
# ---------- bandana: avvolta sul collo per raymarch dall'asse ----------
axA=np.array([0,.79,.36]); axB=np.array([0,1.0,.66]); D0=axB-axA; L=np.linalg.norm(D0); D0/=L
Xx=np.array([1.,0,0]); Up=np.cross(D0,Xx); Up=Up if Up[1]>0 else -Up
nu,nv=150,32; th=np.linspace(-np.pi,np.pi,nu); grid=np.zeros((nv,nu,3)); uv=np.zeros((nv,nu,2))
front=np.cos(th) # th=0 in basso davanti
tri=np.clip(1-np.abs(th-.35)/1.25,0,1) # punta spostata verso la spalla sinistra, come nel video
for i in range(nv):
    v=i/(nv-1); top=.56*L-.05*front; wid=.075+.20*tri**1.1
    s0=top-v*wid; o=axA+D0*s0[:,None]; dr=(np.sin(th)[:,None]*Xx-np.cos(th)[:,None]*Up)
    r=np.full(nu,.50); # dall'esterno verso l'interno
    lim=np.full(nu,False)
    for _ in range(60):
        dd=field((o+dr*r[:,None]).astype(F),False); r=np.maximum(r-np.maximum(dd-.012,-.004)*.7,.12)
    grid[i]=o+dr*r[:,None]; uv[i,:,0]=(th/np.pi+1)*2.2; uv[i,:,1]=(v*wid)/.30
from scipy.ndimage import gaussian_filter
for k in range(3): grid[...,k]=gaussian_filter(grid[...,k],(1.6,2.0),mode=('nearest','wrap'))
gu=np.gradient(grid,axis=1); gv=np.gradient(grid,axis=0); nn=np.cross(gu,gv); nn/=np.linalg.norm(nn,axis=-1,keepdims=True)
out=grid-(axA+D0*(((grid-axA)@D0)[...,None])); 
if (nn*out).sum()<0: nn=-nn
ripple=.004*np.sin(th*17+np.linspace(0,3,nv)[:,None]*2); G1=grid+nn*(.006+ripple[...,None]); G2=grid-nn*.004
P=np.r_[G1.reshape(-1,3),G2.reshape(-1,3)].astype(F); Nn=np.r_[nn.reshape(-1,3),-nn.reshape(-1,3)].astype(F); UV=np.r_[uv.reshape(-1,2),uv.reshape(-1,2)].astype(F)
I=[]
for i in range(nv-1):
    for j in range(nu-1): a=i*nu+j; I+=[(a,a+1,a+nu),(a+1,a+nu+1,a+nu)]
I=np.array(I); t0=I[0]; 
if np.dot(np.cross(P[t0[1]]-P[t0[0]],P[t0[2]]-P[t0[0]]),Nn[t0[0]])<0: I=I[:,::-1]
I=np.r_[I,I[:,::-1]+nu*nv]
tree=cKDTree(V); 
def copyw(P): _,ii=tree.query(P,k=6); Wd=np.zeros((len(P),len(order)),F); [np.add.at(Wd,(np.arange(len(P))[:,None],J[ii[:,q]]),W[ii[:,q]]) for q in range(6)]; Wd[:,IDX['testa']]*=.3; Wd[:,[IDX['mandibola']]]=0; Wd/=Wd.sum(1,keepdims=True); JJ=np.argsort(-Wd,1)[:,:4]; w=np.take_along_axis(Wd,JJ,1); w/=w.sum(1,keepdims=True); JJ[w==0]=0; return JJ.astype(np.uint8),w.astype(F)
JJ,WW=copyw(P); parts.append(('bandana',P,Nn,np.ones((len(P),3),F),I,JJ,WW,UV))
top=grid[nv//3,0]; red=lambda d:mix(np.tile(c(206,40,44),(len(d),1)),c(236,226,220),ss(.2,.35,np.sin(d[:,0]*9)))
for q in((top+[0,.018,0],(.028,.02,.022)),(top+[.05,.02,-.015],(.05,.010,.018)),(top+[-.05,.02,-.02],(.05,.010,.018))):
    rigid(sphere(q[0],1.,20,14,red,squash=q[1]),'collo','stoffa')
# texture bandana
im=Image.new('RGB',(512,256),(22,84,190)); d=ImageDraw.Draw(im); r2=np.random.default_rng(3)
def star(x,y,r,f): d.polygon([(x+np.sin(k*np.pi/5)*(r if k%2==0 else r*.42),y-np.cos(k*np.pi/5)*(r if k%2==0 else r*.42)) for k in range(10)],fill=f)
for (x,y,a) in((90,60,.3),(300,170,-.4),(455,50,.7),(190,215,-.2),(400,235,.4)):
    lay=Image.new('RGBA',(150,90),(0,0,0,0)); ld=ImageDraw.Draw(lay)
    for k in range(6): ld.rectangle([0,k*15,150,k*15+14],fill=(214,44,50,255) if k%2==0 else (246,240,236,255))
    ld.rectangle([0,0,52,44],fill=(20,50,130,255)); lay=lay.resize((96,54)).rotate(np.degrees(a),expand=True,resample=Image.BICUBIC); im.paste(lay,(x-lay.width//2,y-lay.height//2),lay)
for i in range(16):
    for j in range(8):
        x,y=i*32+(j%2)*16+6,j*32+14
        if im.getpixel((min(x,511),y))[2]>170 and im.getpixel((min(x,511),y))[0]<60: star(x,y,7,(250,250,250))
bio=io.BytesIO(); im.save(bio,'PNG'); PNG=bio.getvalue()
# ---------- animazioni ----------
RP={n:B[n][1] for n in order}; LO={n:(B[n][1]-(B[B[n][0]][1] if B[n][0] else 0)) for n in order}
def E(x=0,y=0,z=0):
    cx,sx,cy,sy,cz,sz=np.cos(x),np.sin(x),np.cos(y),np.sin(y),np.cos(z),np.sin(z)
    return np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def quat(R):
    from scipy.spatial.transform import Rotation as Ro; return Ro.from_matrix(R).as_quat()
FEET={'AS':('spallaS','gomitoS','zampa_antS',-1),'AD':('spallaD','gomitoD','zampa_antD',-1),'PS':('ancaS','ginocchioS','zampa_postS',1),'PD':('ancaD','ginocchioD','zampa_postD',1)}
def frame(d,pole):
    d=d/np.linalg.norm(d); x=np.cross(pole,d); x/=np.linalg.norm(x)+1e-9; return np.stack([x,d,np.cross(x,d)],1)
def solve(p):
    """p: rot={bone:(x,y,z)}, pos={bone:(dx,dy,dz)}, feet={AS:(dx,dy,dz,pitch)}, scale"""
    R={};Wp={};L={};pos={}
    for n in order:
        par=B[n][0]; L[n]=E(*p.get(n,(0,0,0))); pos[n]=LO[n]+np.array(p.get('@'+n,(0,0,0)))
    def fk(ns):
        for n in ns:
            par=B[n][0]
            if par is None: R[n]=L[n];Wp[n]=pos[n]
            else: R[n]=R[par]@L[n]; Wp[n]=Wp[par]+R[par]@pos[n]
    L['mandibola']=E(p.get('mandibola',(0,0,0))[0]-.105)
    fk(order); roll=R['radice']
    for k,(u,l,f,sg) in FEET.items():
        if k in p.get('free',()): continue
        ft=p.get(k,(0,0,0,0)); tgt=roll@(RP[f]+np.array(ft[:3]))+pos['radice']; a=Wp[u]
        r1=RP[l]-RP[u]; r2=RP[f]-RP[l]; l1,l2=np.linalg.norm(r1),np.linalg.norm(r2); v=tgt-a; dd=np.linalg.norm(v); dc=np.clip(dd,abs(l1-l2)+.03,(l1+l2)*.998); v=v/dd
        pole=roll@np.array([ft[4] if len(ft)>4 else 0,ft[5] if len(ft)>5 else 0,sg*1.]); pole=pole-v*(pole@v); pole/=np.linalg.norm(pole)+1e-9
        ca=(l1*l1+dc*dc-l2*l2)/(2*l1*dc); sa=np.sqrt(max(0,1-ca*ca)); knee=a+v*(l1*ca)+pole*(l1*sa); end=a+v*dc
        pr=np.array([0,0,sg*1.]); Ru=frame(knee-a,pole)@frame(r1,pr).T; Rl=frame(end-knee,pole)@frame(r2,pr).T; Rf=roll@E(ft[3] if len(ft)>3 else 0)
        L[u]=R[B[u][0]].T@Ru; L[l]=Ru.T@Rl; L[f]=Rl.T@Rf; R[u],R[l],R[f]=Ru,Rl,Rf
    return {n:quat(L[n]) for n in order},pos,{n:p.get('#'+n,(1,1,1)) for n in order}
S=np.sin; C2=np.cos; TAU=2*np.pi
bump=lambda t,a,b:float(ss(a,a+(b-a)*.35,t)*ss(b,b-(b-a)*.35,t))
def blink(p,t,ts,base=0.):
    c0=max([bump(t,x,x+.22) for x in ts]+[base]); [p.__setitem__('palpebra'+s,(c0*.86,0,0)) for s in'SD']
def breathe(p,ph,a=.02): b=1+a*S(ph); p['#pancia']=(b,1+a*.8*S(ph),1)
def wag(p,ph,a=.5): p['coda']=(0,a*S(ph),a*.4*S(ph)); p['coda2']=(0,a*.6*S(ph-.6),0)
def ears(p,a,b=None): b=a if b is None else b; p['orecchioS']=(0,0,a); p['orecchioD']=(0,0,-b); p['punta_orecchioS']=(0,0,a*.7); p['punta_orecchioD']=(0,0,-b*.7)
def tongue(p,o,ph=0): p['mandibola']=(.10+.26*o+.05*o*S(ph),0,0); p['@lingua']=(0,.0,.085*o); p['lingua']=(.42*o+.10*o*S(ph),0,0)
def k_idle(u,T):
    t=u*T;p={}; breathe(p,TAU*u*3,.022); wag(p,TAU*u*6,.28); look=bump(t,1.2,2.8)-bump(t,3.6,5.2)
    p['collo']=(.02*S(TAU*u*3),look*.18,0); p['testa']=(.03*S(TAU*u*3+.6)-.02,look*.28,.10*bump(t,3.6,5.2)); ears(p,.04+.16*bump(t,2.9,3.2),.04+.16*bump(t,.6,.9)); blink(p,t,[.9,3.1,5.4])
    p['@bacino']=(.012*S(TAU*u),.004*S(TAU*u*3),0); return p
def gait(u,amp,lift,ph,duty=.6):
    x=(u+ph)%1
    if x<duty: return amp*(1-2*x/duty),0
    y=(x-duty)/(1-duty); return amp*(-1+2*y*y*(3-2*y)),lift*S(np.pi*y)
def k_walk(u,T,amp=.13,lift=.07,run=False):
    p={}; ph={'AS':0,'PD':.08 if not run else .5,'AD':.5 if not run else .08,'PS':.58 if not run else .58}
    for k,q in ph.items(): z,y=gait(u,amp,lift,q,.62 if not run else .45); p[k]=(0,y,z,(.5 if k[0]=='A' else .3)*y/lift*(1 if z<0 else -.2))
    b=S(TAU*u*2); p['@bacino']=(.014*S(TAU*u),-.015+.010*b*(1 if not run else 2.6),0); p['bacino']=(.02*b*(1 if not run else 3),.05*S(TAU*u),.05*S(TAU*u)); p['petto']=(-.02*b*(1 if not run else 4),-.07*S(TAU*u),-.05*S(TAU*u))
    p['collo']=(.05*b,0,0); p['testa']=(-.05*S(TAU*u*2+.6),0,.05*S(TAU*u)); ears(p,.12*S(TAU*u*2+1)*(1 if not run else 2.2)); wag(p,TAU*u*2,.35); breathe(p,TAU*u,.02); blink(p,u*T,[])
    if run: tongue(p,.9,TAU*u*2)
    return p
SIT={'@bacino':(0,-.475,.10),'bacino':(-.70,0,0),'schiena':(.05,0,0),'petto':(.12,0,0),'collo':(.26,0,0),'testa':(.24,0,0),'AS':(.0,0,-.17,0),'AD':(0,0,-.17,0),'PS':(.10,-.14,.27,-.55,.5,.9),'PD':(-.10,-.14,.27,-.55,-.5,.9),'coda':(.6,0,0)}
def add2(a,b): return {k:tuple(np.add(a.get(k,(0,)*len(v) if k[0]!='#' else (0,)*3),v)) if k!='free' and k[0]!='#' and len(a.get(k,v))==len(v) else v for k,v in {**a,**b}.items()} if 0 else merge(a,b)
def merge(a,b):
    o=dict(a)
    for k,v in b.items():
        if k in o and k!='free' and k[0]!='#':
            n=max(len(o[k]),len(v)); o[k]=tuple(np.r_[o[k],np.zeros(n-len(o[k]))]+np.r_[v,np.zeros(n-len(v))])
        else: o[k]=v
    return o
def lerp(a,b,t):
    o={}
    for k in set(a)|set(b):
        if k=='free': continue
        d=(1,1,1) if k[0]=='#' else (0,); x=np.array(a.get(k,d),float); y=np.array(b.get(k,d),float); n=max(len(x),len(y)); x=np.r_[x,np.zeros(n-len(x))];y=np.r_[y,np.zeros(n-len(y))]; o[k]=tuple(x+(y-x)*t)
    return o
def k_sit(u,T):
    t=u*T;p={}; breathe(p,TAU*u*2,.025); look=bump(t,.8,2.6); p['testa']=(.03*S(TAU*u*2),look*.35,-look*.12); wag(p,TAU*u*5,.3); ears(p,.05+.1*look); blink(p,t,[.5,2.7,3.0]); return merge(SIT,p)
LIE={'@bacino':(0,-.50,.04),'bacino':(-.02,0,0),'petto':(.06,0,0),'collo':(.30,0,0),'testa':(-.02,0,0),'AS':(.07,-.055,.24,0,.5,.6),'AD':(-.07,-.055,.24,0,-.5,.6),'PS':(.16,-.15,.30,-.55,.7),'PD':(-.16,-.15,.30,-.55,-.7)}
def k_sleep(u,T): 
    p={}; breathe(p,TAU*u,.06); p['collo']=(.44+.02*S(TAU*u),.12,0); p['testa']=(-.38,.10,.14); ears(p,-.12+.02*S(TAU*u),-.12+.12*bump(u*T,2.4,2.7)); blink(p,0,[],1.); p['mandibola']=(.05+.05*max(0,S(TAU*u)),0,0); q=merge(LIE,p); return q
def k_lie(u,T): 
    p={}; breathe(p,TAU*u*2,.03); p['testa']=(-.12+.03*S(TAU*u*2),.3*S(TAU*u),0); wag(p,TAU*u*4,.25); tongue(p,.55,TAU*u*8); blink(p,u*T,[1.1,2.6]); return merge(LIE,p)
def k_eat(u,T):
    t=u*T;p={}; c0=S(TAU*u*6); p['petto']=(.16,0,0);p['@bacino']=(0,-.03,-.02); p['collo']=(.80+.05*c0,0,0); p['testa']=(.38+.10*c0,.06*S(TAU*u),0); p['mandibola']=(.22+.20*S(TAU*u*6+.8),0,0); ears(p,.05+.10*c0); wag(p,TAU*u*5,.55); breathe(p,TAU*u*2,.02); blink(p,t,[1.],.25); p['AS']=(.03,0,.03,0);p['AD']=(-.03,0,.03,0); return p
def k_bark(u,T):
    t=u*T;p={}; b=bump(t,.15,.45)+bump(t,.6,.95); p['collo']=(-.22*b,0,0);p['testa']=(-.20*b+.05,0,0);p['mandibola']=(.50*b,0,0);p['petto']=(-.10*b,0,0);p['@bacino']=(0,-.02*b,-.05*b); ears(p,.25*b); wag(p,TAU*u*3,.3); breathe(p,TAU*u*2,.04); blink(p,t,[]); return p
def k_happy(u,T):
    p={}; j=max(0,S(TAU*u*2)); q=max(0,-S(TAU*u*2)); p['@bacino']=(0,.17*j-.07*q,0); p['bacino']=(-.12*S(TAU*u*2+.7),.18*S(TAU*u),0)
    for k in('AS','AD'): p[k]=(0,.20*j,.05*j,.5*j)
    for k in('PS','PD'): p[k]=(0,.15*j,-.04*j,.5*j)
    p['testa']=(-.15*j,0,.18*S(TAU*u)); ears(p,.38*j-.1*q); wag(p,TAU*u*6,.8); tongue(p,.9,TAU*u*4); blink(p,0,[],.35); return p
def k_no(u,T):
    p={}; env=float(ss(0,.15,u)*ss(1,.8,u)); s=S(TAU*u*3)*env; p['collo']=(.05*env,s*.25,0);p['testa']=(.10*env,s*.5,0); ears(p,-s*.25,s*.25); blink(p,0,[],.75*env); breathe(p,TAU*u,.03); p['@bacino']=(0,-.01,-.03*env); return p
def k_sad(u,T):
    p={}; breathe(p,TAU*u,.05); p['collo']=(.42+.02*S(TAU*u),.05*S(TAU*u),0);p['testa']=(.22,.05*S(TAU*u),.05); ears(p,-.16); blink(p,u*T,[1.6],.40); p['coda']=(-.55,0,0); return merge(SIT,p)
def k_poop(u,T):
    p={}; s=S(TAU*u*9)*.006; p['@bacino']=(s,-.27+.01*S(TAU*u*2),.04);p['bacino']=(-.34,0,0);p['petto']=(.20,0,0);p['collo']=(.14,0,0);p['testa']=(.08+.04*S(TAU*u*2),.25*S(TAU*u),0); p['AS']=(0,0,-.10,0);p['AD']=(0,0,-.10,0);p['PS']=(.05,0,.10,0,.3);p['PD']=(-.05,0,.10,0,-.3);p['coda']=(-.5,0,0); blink(p,0,[],.45+.3*S(TAU*u*2)); ears(p,-.05); return p
def k_sick(u,T):
    p={}; sh=S(TAU*u*24)*.008*(bump(u*T,1.,2.)); p['collo']=(.50,.05,0);p['testa']=(-.30+.04*S(TAU*u*2),.12+sh*4,-.12); breathe(p,TAU*u*3,.05); ears(p,-.18); blink(p,0,[],.62+.1*S(TAU*u)); tongue(p,.6,TAU*u*6); p['@pancia']=(sh,0,0); return merge(LIE,p)
def k_pet(u,T):
    p={}; breathe(p,TAU*u*2,.03);p['testa']=(-.22,.10*S(TAU*u),.26*S(TAU*u));p['collo']=(-.06,.05*S(TAU*u),0); ears(p,-.12+.1*S(TAU*u*2)); wag(p,TAU*u*6,.85); blink(p,0,[],.95); tongue(p,.6,TAU*u*4); return merge(SIT,p)
def k_scold(u,T):
    p={}; p['@bacino']=(0,-.10,-.05);p['collo']=(.42,.12,0);p['testa']=(.02,.18+.03*S(TAU*u),.10); ears(p,-.2); breathe(p,TAU*u*2,.03); blink(p,u*T,[.8,1.0],.12); p['occhioS']=p['occhioD']=(-.22,-.2,0); p['coda']=(-.6,0,0); return p
def k_shake(u,T):
    p={}; e=float(ss(0,.12,u)*ss(1,.85,u)); s=S(TAU*u*9); p['collo']=(.08*e,0,.22*s*e);p['testa']=(.05*e,0,.45*S(TAU*u*9+.5)*e);p['petto']=(0,0,.12*S(TAU*u*9-.6)*e);p['schiena']=(0,0,.10*S(TAU*u*9-1.2)*e); ears(p,.5*e*s,-.5*e*s); blink(p,0,[],e); p['coda']=(0,.6*s*e,0); return p
def k_paw(u,T):
    e=float(ss(.05,.25,u)*ss(.98,.8,u)); w=S(TAU*u*3)*e; p={'AS':(.01,.34*e+.03*w,.19*e,-.35*e),'petto':(-.02*e,0,-.06*e),'testa':(-.05,-.12*e,.14*e)}; breathe(p,TAU*u*2,.03); wag(p,TAU*u*6,.5); tongue(p,.7*e,TAU*u*5); blink(p,u*T,[1.2]); return merge(SIT,p)
def k_turn(s):
    def f(u,T):
        e=float(ss(0,.18,u)*ss(1,.85,u)); p={'collo':(0,s*.45*e,0),'testa':(-.05*e,s*.62*e,-s*.10*e),'petto':(0,s*.12*e,0)}; ears(p,.22*e); blink(p,u*T,[.06]); wag(p,TAU*u*3,.4); breathe(p,TAU*u,.02); return p
    return f
def k_dance(u,T):
    p={}; s=S(TAU*u*2); p['@bacino']=(.05*s,-.05+.03*abs(C2(TAU*u*2)),0);p['bacino']=(0,.16*s,.10*s);p['petto']=(0,-.16*s,-.08*s);p['testa']=(.10*S(TAU*u*4),0,-.22*s);p['collo']=(.10*S(TAU*u*4),0,0)
    a=max(0,S(TAU*u*2));b=max(0,-S(TAU*u*2)); p['AS']=(.02*a,.16*a,.06*a,.4*a);p['AD']=(-.02*b,.16*b,.06*b,.4*b); ears(p,.25*S(TAU*u*4)); wag(p,TAU*u*4,.9); tongue(p,.7,TAU*u*4); blink(p,0,[],.2); return p
def k_faint(u,T): 
    p={}; p['collo']=(.44,0,0);p['testa']=(-.40,0,.10); blink(p,0,[],1.); breathe(p,TAU*u,.015); ears(p,-.15); return merge(LIE,p)
CL=[('fermo',6,k_idle,1),('cammina',1.0,k_walk,1),('corre',.5,lambda u,T:k_walk(u,T,.24,.13,True),1),('seduto',4,k_sit,1),('sdraiato',4,k_lie,1),('dorme',4,k_sleep,1),('mangia',2,k_eat,1),('abbaia',1.2,k_bark,1),('salta_felice',1.4,k_happy,1),('balla',2,k_dance,1),('dice_no',1.4,k_no,1),('triste',4,k_sad,1),('coccole',2.4,k_pet,1),('da_la_zampa',3,k_paw,1),('sgridato',2.4,k_scold,1),('bisognino',2.4,k_poop,1),('malato',4,k_sick,1),('si_scrolla',1.6,k_shake,1),('guarda_sinistra',1.6,k_turn(1),1),('guarda_destra',1.6,k_turn(-1),1),('riposo_eterno',4,k_faint,1)]
# ---------- GLB ----------
bin=bytearray(); bv=[];acc=[]
def push(a,ct,ty,target=None,mm=False,norm=False):
    while len(bin)%4: bin.append(0)
    b=a.tobytes(); v={'buffer':0,'byteOffset':len(bin),'byteLength':len(b)}; 
    if target: v['target']=target
    bv.append(v); bin.extend(b); ac={'bufferView':len(bv)-1,'componentType':ct,'count':len(a),'type':ty}
    if norm: ac['normalized']=True
    if mm: q=a.reshape(len(a),-1); ac['min']=[float(x) for x in q.min(0)];ac['max']=[float(x) for x in q.max(0)]
    acc.append(ac); return len(acc)-1
mats=['pelo','naso','occhi','denti','lingua','bandana','stoffa']
rough={'pelo':.92,'naso':.42,'occhi':.06,'denti':.3,'lingua':.35,'bandana':.85,'stoffa':.85}
gm=[{'name':m,'pbrMetallicRoughness':{'baseColorFactor':[1,1,1,1],'metallicFactor':0,'roughnessFactor':rough[m]}} for m in mats]
gm[5]['pbrMetallicRoughness']['baseColorTexture']={'index':0}
tn=NM[T].min(1)>.97
allp=[('pelo',V,N,lin(C).astype(F),T[~tn],J,W,None),('naso',V,N,lin(C).astype(F),T[tn],J,W,None)]
g=0
for m in mats:   # unisce le parti con lo stesso materiale
    ps=[p for p in parts if p[0]==m]
    if not ps: continue
    off=0;Is=[]
    for p in ps: 
        I=p[4]; t=I[len(I)//2]; Is.append(I+off); off+=len(p[1])
    allp.append((m,*(np.concatenate([p[k] for p in ps]) for k in(1,2,3)),np.concatenate(Is),*(np.concatenate([p[k] for p in ps]) for k in(5,6)),ps[0][7]))
def furlen(P):
    x,y,z=np.abs(P[:,0]),P[:,1]-H[1],P[:,2]-H[2]
    f=np.ones(len(P),F); f*=1-.55*ss(-.05,.12,z); ey=np.sqrt((x-.130)**2+(y-.04)**2+(z-.20)**2); f*=ss(.045,.075,ey)
    f*=ss(.012,.05,NOSE(P)); f*=1-.9*ss(-.10,-.15,y)*ss(.12,.2,z)*ss(.16,.11,x); f*=np.where(np.min([fn(P) for fn,k,b,g in PR if 'orecchio' in b],0)<.006,np.where(x>.2,.32,f),f); f*=1-.5*ss(.16,.06,P[:,1])
    f*=ss(.010,.034,cKDTree(grid.reshape(-1,3)).query(P)[0])   # niente pelo sotto la bandana
    return np.clip(f,0,1)
prims=[]
for m,P,Nn,cc,I,JJ,WW,UV in allp:
    used=np.unique(I); mp=np.zeros(len(P),int); mp[used]=np.arange(len(used)); I=mp[I]; P,Nn,cc,JJ,WW=P[used],Nn[used],cc[used],JJ[used],WW[used]
    fc=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); bad=(fc*Nn[I].sum(1)).sum(1)<0; I=I.copy(); I[bad]=I[bad][:,::-1]
    al=furlen(P) if (m=='pelo' and len(P)>9000) else np.full(len(P),.0)
    wq=np.round(WW*255).astype(int); wq[:,0]+=255-wq.sum(1); col=np.c_[np.clip(cc,0,1)*65535,al*65535].astype(np.uint16)
    at={'POSITION':push(P.astype(F),5126,'VEC3',34962,True),'NORMAL':push(Nn.astype(F),5126,'VEC3',34962),'JOINTS_0':push(JJ.astype(np.uint8),5121,'VEC4',34962),'WEIGHTS_0':push(wq.astype(np.uint8),5121,'VEC4',34962,norm=True)}
    if m!='bandana': at['COLOR_0']=push(col,5123,'VEC4',34962,norm=True)
    if UV is not None: at['TEXCOORD_0']=push(UV[used].astype(F),5126,'VEC2',34962)
    prims.append({'attributes':at,'indices':push(I.astype(np.uint32).ravel(),5125,'SCALAR',34963),'material':mats.index(m)}); print(m,len(P),len(I))
nodes=[{'name':n,'translation':[float(x) for x in LO[n]],'children':[IDX[k] for k in order if B[k][0]==n]} for n in order]
for x in nodes:
    if not x['children']: del x['children']
ibm=np.tile(np.eye(4,dtype=F),(len(order),1,1)); 
for i,n in enumerate(order): ibm[i,3,:3]=-RP[n]
nodes.append({'name':'Pietro_mesh','mesh':0,'skin':0}); nodes.append({'name':'Pietro','children':[0,len(order)]})
anims=[]
for name,T_,fn,_ in CL:
    fps=20 if T_>1.1 else 30; nf=max(2,int(round(T_*fps))+1); ts=np.linspace(0,T_,nf).astype(F); fr=[solve(fn((i/(nf-1)) if i<nf-1 else 0.0 if name not in('dice_no','da_la_zampa') else 1.,T_)) for i in range(nf)]
    ti=push(ts,5126,'SCALAR',mm=True); t1=push(ts[:1],5126,'SCALAR',mm=True); sm=[];ch=[]
    for i,n in enumerate(order):
        for path,k,ty in(('rotation',0,'VEC4'),('translation',1,'VEC3'),('scale',2,'VEC3')):
            a=np.array([f0[k][n] for f0 in fr],F)
            if k==0:
                for q in range(1,nf):
                    if a[q]@a[q-1]<0: a[q]*=-1
            const=np.abs(a-a[0]).max()<1e-4
            if k>0 and const and n not in('bacino','lingua','pancia'): continue
            if const: a=a[:1]
            sm.append({'input':t1 if const else ti,'output':push(a,5126,ty),'interpolation':'LINEAR'}); ch.append({'sampler':len(sm)-1,'target':{'node':i,'path':path}})
    anims.append({'name':name,'samplers':sm,'channels':ch})
while len(bin)%4: bin.append(0)
bv.append({'buffer':0,'byteOffset':len(bin),'byteLength':len(PNG)}); bin.extend(PNG); ibv=len(bv)-1
skin={'joints':list(range(len(order))),'inverseBindMatrices':push(ibm.reshape(-1,16),5126,'MAT4'),'skeleton':0}
while len(bin)%4: bin.append(0)
G={'asset':{'version':'2.0','generator':'Pietrogochi'},'scene':0,'scenes':[{'nodes':[len(order)+1]}],'nodes':nodes,'meshes':[{'name':'Pietro','primitives':prims}],'skins':[skin],'materials':gm,'textures':[{'source':0,'sampler':0}],'samplers':[{'wrapS':10497,'wrapT':10497,'magFilter':9729,'minFilter':9987}],'images':[{'bufferView':ibv,'mimeType':'image/png'}],'animations':anims,'accessors':acc,'bufferViews':bv,'buffers':[{'byteLength':len(bin)}]}
j=json.dumps(G,separators=(',',':')).encode(); j+=b' '*(-len(j)%4)
glb=struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bin))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin),b'BIN\0')+bytes(bin)
open(OUT+'/pietro.glb','wb').write(glb); s=json.dumps({'glb':base64.b64encode(glb).decode()}); open(OUT+'/pietro-glb.json','w').write(s); print('glb',len(glb),'json',len(s))
