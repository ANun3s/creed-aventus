"""Elementos olfativos. Procedurais, exceto limão e lima (digitalizações CC0 do Poly Haven; a lima serve de bergamota)."""
import sys,os,math,random
sys.path.insert(0,os.path.dirname(__file__)); from common import *
from mathutils import Matrix, Euler
import bmesh
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); reset()
rnd=random.Random(11); U=rnd.uniform; T=math.tau
def TRS(p,r=(0,0,0),s=1): return Matrix.Translation(Vector(p))@Euler(r).to_matrix().to_4x4()@Matrix.Diagonal((s,s,s,1) if not hasattr(s,'__len__') else (*s,1))
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))

def half(R,peel,cut,cA,cB,seed,squash=.93,nip=0):
    m=Mesh()
    def dome(u,v):
        a=u*T; t=v*math.pi/2; r=R*math.sin(t); y=-R*squash*math.cos(t)
        n=noise.noise(Vector((math.cos(a)*r*2.2+seed,math.sin(a)*r*2.2,y*2.2)))
        k=1+.022*n*math.sin(t*2); y-=nip*math.exp(-(t/.22)**2)
        e=math.exp(-((1-v)/.03)**2)*.012
        return (math.cos(a)*(r*k-e),y*k,math.sin(a)*(r*k-e)),(u*7,v*3.5),mix(cA,cB,.5+.5*n)
    m.grid(dome,72,26,peel,flip=True)
    def face(u,v):
        a=u*T; r=R*v*.988; n=noise.noise(Vector((math.cos(a)*r*7+seed,math.sin(a)*r*7,3)))
        y=.006*n*(1 if v<.86 else 0)-(.012 if v>.985 else 0)+.004*math.cos(v*9)
        return (math.cos(a)*r,y,math.sin(a)*r),(.5+.488*v*math.cos(a),.5+.488*v*math.sin(a)),(1,1,1)
    m.grid(face,72,18,cut,flip=False); return m
def slice_(R,th,peel,cut,c,seed,frac=1):
    m=Mesh(); A=T*frac
    for sgn in (1,-1):
        def face(u,v,sgn=sgn):
            a=u*A; r=R*v*.985; n=noise.noise(Vector((math.cos(a)*r*6+seed,math.sin(a)*r*6,sgn)))
            w=.03*R*math.sin(a*2+seed)*v*v
            return (math.cos(a)*r,sgn*(th/2+.005*n-(.01 if v>.98 else 0))+w,math.sin(a)*r),(.5+.488*v*math.cos(a),.5+.488*v*math.sin(a)),(1,1,1)
        m.grid(face,64,12,cut,flip=(sgn<0))
    def edge(u,v):
        a=u*A; k=math.sin(v*math.pi); w=.03*R*math.sin(a*2+seed)
        return (math.cos(a)*R*(.985+.015*k),th*(v-.5)*1.0+w,math.sin(a)*R*(.985+.015*k)),(u*8,v*.4),c
    m.grid(edge,64,5,peel,flip=True)
    if frac<1:
        for a,f in ((0,False),(A,True)):
            def cutf(u,v,a=a): r=R*.985*u; return (math.cos(a)*r,th*(v-.5)+.03*R*math.sin(a*2+seed)*u*u,math.sin(a)*r),(.5+.488*u*math.cos(a),.5+.488*u*math.sin(a)),(.95,.95,.95)
            m.grid(cutf,10,2,cut,flip=f)
    return m
def tube(m,pts,r0,r1,sides,mat_,c0,c1,uvs=1):
    prev=None; up=Vector((.3,.9,.2)).normalized(); n=len(pts)
    for i,p in enumerate(pts):
        t=(Vector(pts[min(n-1,i+1)])-Vector(pts[max(0,i-1)])).normalized(); a=t.cross(up).normalized(); b=t.cross(a); k=i/(n-1); r=r0+(r1-r0)*k
        row=[m.vert(Vector(p)+(a*math.cos(j/sides*T)+b*math.sin(j/sides*T))*r,(j/sides*uvs,k*uvs*4),mix(c0,c1,k)) for j in range(sides+1)]
        if prev:
            for j in range(sides): m.face((prev[j],row[j],row[j+1],prev[j+1]),mat_)
        prev=row
def walk(p,d,L,n,curl,seed):
    p=Vector(p); d=Vector(d).normalized(); out=[p.copy()]
    for i in range(n):
        q=noise.noise_vector(Vector((seed,i*.35,seed*.7))); d=(d+q*curl).normalized(); p=p+d*(L/n); out.append(p.copy())
    return out

def petal(L,W,cup,curl,ruff,seed,nu=10,nv=13,base=.16,mt='magnolia',tint=(1,1,1),tip=.0,rnd_=3.2):
    m=Mesh()
    def f(u,v):
        s=u*2-1; w=W*(base+(1-base)*math.sin(min(1,v*1.25)**.8*math.pi*.5))*math.sqrt(max(0,1-max(0,(v-.45)/.55)**rnd_))
        w=max(w,.004); bend=cup*v*v*.5-curl*max(0,v-.62)**2*2.6
        x=s*w; v0=v; y=L*(1-(1-v)**1.35*(1-.0))*(1-.06*abs(s)**2*(1-v))+tip*(1-abs(s))*v**8; z=(bend+.42*(s*w)**2/max(W,.01)*(1-.35*v)-.018*math.exp(-(s/.16)**2)*(1-v))
        z+=ruff*noise.noise(Vector((s*2.1+seed,v*2.6,seed)))*(.3+v)*(.4+abs(s)); x+=ruff*.5*noise.noise(Vector((seed,v*3,s)))
        return (x,y,z),(u,v),tint
    m.grid(f,nu,nv,mt); return m
def flower_place(m,pt,az,open_,r,y,roll=0):
    # pétala cresce em +y; 'open_' inclina para fora (0 = vertical)
    M=Matrix.Rotation(az,4,'Y')@Matrix.Translation((0,y,r))@Matrix.Rotation(open_,4,'X')@Matrix.Rotation(roll,4,'Y'); m.add(pt,M)
def chip(L,W,H,seed,c0,c1,rough=.05,res=(18,40)):
    """Fragmento fendido: superfícies ao longo do veio, topos lascados."""
    m=Mesh(); nu,nv=res
    def f(u,v):
        a=u*T; cx,cy=math.cos(a),math.sin(a); p=5; k=(abs(cx)**p+abs(cy)**p)**(-1/p); x=cx*k*W/2; z=cy*k*H/2
        t=(v-.5)*2; y=t*L/2
        tw=1-.35*max(0,abs(t)-.75)/.25*(.5+.5*noise.noise(Vector((seed,a,t*2)))) 
        g=noise.fractal(Vector((x*9+seed,y*.9,z*9)),1,2.1,4); x*=tw*(1+rough*1.6*g); z*=tw*(1+rough*2.2*g)
        y+=(.075*noise.fractal(Vector((x*16+seed,z*16,seed+t)),.8,2,3))*abs(t)**10
        col=mix(c0,c1,.5+.5*noise.noise(Vector((x*6+seed,y*.6,z*6)))); return (x,y,z),((u*(2*W+2*H))*1.1,y*1.1+seed),col
    ids=m.grid(f,nu,nv,'wood')
    for row,t in ((ids[0],-1),(ids[-1],1)):
        c=m.vert((0,t*L/2*.98,0),(0,0),mix(c0,c1,.2)); 
        for i in range(nu): m.face((c,row[i],row[i+1]) if t>0 else (c,row[i+1],row[i]),'wood')
    return m
def leaf(L,W,seed):
    m=Mesh(); nu,nv=14,40
    def f(u,v):
        s=u*2-1; prof=(math.sin(math.pi*min(1,v**.72))**.80)*(1-.12*v); ser=.055*abs(((v*13)%1)-.5)*2*(1 if .06<v<.95 else 0)
        w=max(.004,W*prof*(1+ser*abs(s)**6)); x=s*w; y=L*v-.02*abs(s)*L*v
        z=.16*L*math.sin(v*2.0)-.30*L*v*v+.20*abs(x)+.022*math.sin(v*26-abs(s)*5)*abs(s)*(1-v*.5)+.05*noise.noise(Vector((s+seed,v*3,seed)))
        return (x,y,z),(u*.96+.02,v),(1,1,1)
    m.grid(f,nu,nv,'leaf'); return m
import bmesh
def ico(name,sub,fn,mt,flat=False):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); m=Mesh()
    for v in bm.verts: p,c=fn(v.co.copy()); m.vert(p,(v.co.x*.5+.5,v.co.y*.5+.5),c)
    for f in bm.faces: m.face([v.index for v in f.verts],mt)
    return m

OB={}
bA,bB=(.60,.66,.10),(.72,.70,.16); lA,lB=(.93,.74,.10),(.96,.80,.16)
OB['bergamota_meia']=half(.5,'peel','cut_bergamot',bA,bB,9,1.06,.06)
OB['bergamota_fatia']=slice_(.46,.06,'peel','cut_bergamot',bA,3)
OB['limao_fatia']=slice_(.46,.055,'peel','cut_lemon',lA,5)
OB['limao_meia']=half(.46,'peel','cut_lemon',lA,lB,4,1.18,.10)
# folha de groselheira: cinco lóbulos serrilhados
def currant(L,seed):
    m=Mesh(); LB=[(-1.45,.50),(-.74,.80),(0,1.0),(.74,.80),(1.45,.50)]
    def rad(a):
        r=.30
        for c,k in LB: r=max(r,k*max(0,1-abs((a-c)/.60)**1.7)**.62)
        return r*(1+.045*(abs(((a*9)%1)-.5)*2-.5))
    def f(u,v):
        a=(u-.5)*2*2.35; r=rad(a)*v*L; x=math.sin(a)*r; y=math.cos(a)*r+.0
        fold=min(abs(a-c) for c,_ in LB); z=.10*L*(fold*v)-.22*L*v*v*(.6+.4*math.cos(a))+.05*L*noise.noise(Vector((x*3+seed,y*3,seed)))*v
        return (x,y,z),(.5+x/L*.52,.06+(y/L)*.86),(1,1,1)
    m.grid(f,64,16,'currant'); tube(m,walk((0,.01,0),(.1,-1,.25),.5*L,9,.07,seed),.014*L,.018*L,7,'stem',(.42,.50,.20),(.40,.34,.16)); return m
OB['folha_groselha']=currant(.62,2.2)
o=Mesh(); st=walk((0,-.6,0),(.1,1,0),1.1,14,.07,9); tube(o,st,.020,.010,8,'stem',(.36,.26,.15),(.42,.48,.20))
for i,(k,az,op,s) in enumerate([(4,.3,1.15,.50),(7,2.5,1.0,.54),(10,4.5,.95,.46),(13,1.2,.55,.36)]):
    M=Matrix.Translation(Vector(st[k]))@Matrix.Rotation(az,4,'Y')@Matrix.Rotation(op,4,'X')@Matrix.Translation((0,s*.48,0)); o.add(currant(s,i*7+1.3),M)
OB['groselha']=o
# ---------- abacaxi: malha de olhos em espiral ----------
def eyes(u,v):
    a,b=u*8+v*9.5,u*-13+v*9.5; fa,fb=(a%1)-.5,(b%1)-.5; return fa,fb,(math.floor(a),math.floor(b))
def pbody(u,v):
    an=u*T; t=v; y=-.62+1.24*t; R=.40*(math.sin(math.pi*min(1,max(0,.10+.80*t)))**.42)*(1-.16*t)
    if t<.04: R*=(t/.04)**.5*.55+.45
    fa,fb,c=eyes(u,t); e=max(abs(fa),abs(fb))*2; h=(1-e**3.2); sp=math.exp(-((fa*fa+(fb)**2)/.006)); n=noise.noise(Vector((c[0]*1.7,c[1]*2.3,.5))); q=noise.fractal(Vector((fa*9+c[0]*3,fb*9+c[1]*5,1)),1,2,3)
    r=R*(1+.085*h+.05*sp*(1 if fb<0 else .6)+.012*q); yy=y+.018*sp
    base=mix((.50,.24,.06),(.80,.46,.12),.5+.5*n); base=mix(base,(.46,.44,.14),max(0,noise.noise(Vector((an,y*2,3))))*.8); col=mix((.14,.07,.03),base,min(1,h*1.5)); col=mix(col,(.80,.66,.42),min(1,sp*1.2)); col=tuple(x*(1+.22*q) for x in col)
    return (math.cos(an)*r,yy,math.sin(an)*r),(u*6,v*6),col
def crown(m,y0,n,S,seed):
    rr_=random.Random(seed)
    for i in range(n):
        t=i/(n-1); az=i*2.399963; L=S*(.34+.66*math.sin(math.pi*min(1,.22+.78*t))**.8)*rr_.uniform(.88,1.12); op=1.25*(1-t)**1.2+.10; w=.055*S*(1-.45*t); cv=.9*(1-t)+.25
        def f(u,v,L=L,w=w,cv=cv,seed_=i):
            s=u*2-1; ww=w*(1-v**2.4)*(.7+.6*math.sin(min(1,v*2.2)*math.pi/2)); ang=cv*v*v; return (s*ww,L*(v-.12*ang*v),-L*.30*ang+abs(s)*ww*.55),(u,v),mix(mix((.40,.46,.22),(.16,.30,.12),min(1,v*2.2)),(.38,.42,.26),abs(s)**4*.6+.25*max(0,v-.8)*4)
        p=Mesh(); p.grid(f,6,16,'pineleaf'); q=Mesh(); q.add(p,Matrix.Rotation(math.pi,4,'Y')); r=.055*S*(1-t)+.004
        m.add(q,Matrix.Translation((0,y0+.11*S*t,0))@Matrix.Rotation(az,4,'Y')@Matrix.Translation((0,0,r))@Matrix.Rotation(op,4,'X'))
o=Mesh(); o.grid(pbody,208,150,'pineskin',flip=True)
c=o.vert((0,.60,0),(0,0),(.3,.25,.1)); crown(o,.585,64,.95,5); OB['abacaxi']=o
def pslice(R,th,a0,a1,seed,n=96):
    m=Mesh(); full=a1-a0>6.28
    def rim(a): return R*(1+.035*abs(math.sin(a*6.5))+.02*noise.noise(Vector((math.cos(a)*3+seed,math.sin(a)*3,1))))
    for sg in (1,-1):
        def f(u,v,sg=sg):
            a=a0+u*(a1-a0); r=rim(a)*v*.985; nn=noise.fractal(Vector((math.cos(a)*r*9+seed,math.sin(a)*r*9,sg)),1,2,3); y=sg*(th/2+.010*nn*(v if v<.97 else 0)-(.016 if v>.985 else 0)-.018*math.exp(-((v-.26)/.04)**2))
            return (math.cos(a)*r,y,math.sin(a)*r),(.5+.485*v*math.cos(a),.5+.485*v*math.sin(a)),(1,1,1)
        m.grid(f,n,22,'cut_pineapple',flip=sg<0)
    def e(u,v):
        a=a0+u*(a1-a0); k=math.sin(v*math.pi); nn=noise.fractal(Vector((a*7+seed,v*5,2)),1,2,4); r=rim(a)*(.985+.035*k+.02*nn*k); return (math.cos(a)*r,th*(v-.5),math.sin(a)*r),(u*6,v),mix((.30,.15,.05),(.78,.46,.13),.5+.5*nn)
    m.grid(e,n*2,10,'pineskin',flip=True)
    if not full:
        for a,fl in((a0,False),(a1,True)):
            def cf(u,v,a=a):
                nn=noise.fractal(Vector((u*9+seed,v*6,a)),1,2,3); r=rim(a)*.985*u; d=.012*nn; return (math.cos(a)*r-math.sin(a)*d,th*(v-.5),math.sin(a)*r+math.cos(a)*d),(.5+.485*u,.5+.1*(v-.5)),mix((.98,.94,.80),(1,1,1),.5+nn*.5)
            m.grid(cf,26,8,'cut_pineapple',flip=fl)
    return m
OB['abacaxi_fatia']=pslice(.5,.15,0,T,3); OB['abacaxi_quarto']=pslice(.62,.22,-.48,.48,8,40)
# ---------- pimenta-rosa ----------
def ico(sub,fn,mt):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=sub,radius=1); m=Mesh()
    for v in bm.verts: p,c=fn(v.co.copy()); m.vert(p,(math.atan2(v.co.z,v.co.x)/T*2,v.co.y*.8),c)
    for f in bm.faces: m.face([v.index for v in f.verts],mt)
    return m
def corn(r,s,sub=3):
    k=U(0,1); base=mix((.62,.10,.13),(.80,.24,.24),k)
    def f(c): n=noise.fractal(c*2.6+Vector((s,0,0)),1,2,4); dm=math.exp(-((1-c.y)/.02)); return c*r*(1+.035*n-.10*dm),tuple(x*(1+.45*n-.5*dm) for x in base)
    return ico(sub,f,'pepper')
OB['pimenta']=corn(.5,3.3,4)
o=Mesh(); st=walk((-.1,.62,0),(.12,-1,.05),1.2,18,.10,4); tube(o,st,.012,.006,6,'stem',(.44,.34,.18),(.46,.38,.2))
for i in range(40):
    k=2+int(i/40*16); b=Vector(st[k]); a=i*2.4; d=Vector((math.cos(a),-.25,math.sin(a))).normalized(); ln=U(.07,.20)*(1.25-.5*i/40); e=b+d*ln; tube(o,[b,b+d*ln*.5+Vector((0,.012,0)),e],.0045,.0035,5,'stem',(.5,.4,.2),(.56,.42,.24)); o.add(corn(U(.052,.072),U(0,90),2),TRS(e+d*.05,(U(0,6),U(0,6),0)))
OB['pimenta_cacho']=o
# ---------- jasmim ----------
def jas(S,seed,n=6):
    m=Mesh()
    for i in range(n):
        pt=petal(.46*S,.135*S,.10,.28,.02,seed+i*3.1,10,16,.30,'jasmine',(1,1,1),.05,3.0); q=Mesh(); q.add(pt,Matrix.Rotation(math.pi,4,'Y')); flower_place(m,q,(i+U(-.07,.07))/n*T,1.28+U(-.12,.10),.018*S,0)
    tube(m,walk((0,.012*S,0),(0,-1,.12),.44*S,8,.03,seed),.026*S,.016*S,10,'stem',(.88,.86,.66),(.52,.58,.28))
    for i in range(2): tube(m,[(.004,0,0),(.006*S,.03*S,.004),(.01*S*(1-2*i),.05*S,0)],.008*S,.010*S,6,'stem',(.86,.76,.36),(.90,.80,.42))
    return m
OB['jasmim']=jas(1.05,3)
o=Mesh(); st=walk((-.15,-.62,0),(.25,1,.1),1.05,14,.07,6); tube(o,st,.013,.008,7,'stem',(.26,.36,.14),(.36,.46,.2))
for (k,p,r,s) in [(13,(.10,.14,.16),(.9,.2,-.2),.92),(10,(-.28,.06,.18),(.8,-.5,.4),.80),(8,(.34,-.14,.12),(1.1,.6,-.6),.74)]:
    b=Vector(st[k]); e=b+Vector(p); tube(o,[b,b.lerp(e,.5)+Vector((0,.03,0)),e+Vector((0,-.1,-.1))],.007,.007,6,'stem',(.34,.44,.2),(.46,.54,.26)); o.add(jas(s,U(0,50)),TRS(e,r))
for i in range(4): b=Vector(st[13])+Vector((U(-.2,.1),U(.0,.16),U(-.15,.05))); tube(o,[Vector(st[12]),b,b+Vector((U(-.03,.03),.08,.02)),b+Vector((U(-.03,.03),.17,.03)),b+Vector((0,.23,.04))],.008,.004,8,'stem',(.40,.50,.22),(.96,.93,.86)); tube(o,[b+Vector((0,.05,.0)),b+Vector((.0,.10,.02)),b+Vector((.0,.17,.03)),b+Vector((0,.235,.04))],.020,.006,8,'stem',(.95,.91,.86),(.98,.96,.92))
for i,(k,az,s) in enumerate([(3,.6,.46),(4,3.4,.50),(7,2.2,.40)]): o.add(leaf(s,s*.26,i*4),Matrix.Translation(Vector(st[k]))@Matrix.Rotation(az,4,'Y')@Matrix.Rotation(1.0,4,'X'))
OB['jasmim_ramo']=o
p=Mesh(); p.add(petal(.5,.17,.22,.30,.04,4,10,14,.3,'jasmine'),Matrix.Translation((0,-.25,0))); OB['petala']=p
# ---------- bétula: folhas de casca enroladas e lenho ----------
def bark(L,R,arc,curl,seed,th=.022):
    m=Mesh(); nu,nv=48,56
    def sf(u,v,o):
        e=.06*noise.fractal(Vector((v*5+seed,u*2,0)),1,2,4); a=(u-.5)*arc*(1+.10*noise.noise(Vector((v*2,seed,1)))); tip=.09*noise.fractal(Vector((u*7+seed,2,v*2)),1,2,4)*(abs(v-.5)*2)**8
        r=R*(1-curl*abs(u-.5)**1.6)+o+.02*noise.fractal(Vector((math.cos(a)*3+seed,v*5,math.sin(a)*3)),1,2,4)+.02*abs(u-.5)*4*noise.noise(Vector((v*7,seed,u*2)))
        return (math.sin(a)*r,(v-.5)*L+tip+e*(abs(u-.5)*2)**6*.4,math.cos(a)*r-R)
    m.grid(lambda u,v:(sf(u,v,0),(u*arc*R*1.1,v*L*1.1+seed),(1,1,1)),nu,nv,'birch',flip=False)
    m.grid(lambda u,v:(sf(u,v,-th),(u*arc*R*1.4,v*L*1.2),mix((.80,.54,.34),(.95,.74,.52),.5+.5*noise.noise(Vector((u*6,v*3,seed))))),nu,nv,'wood',flip=True)
    for fn in (lambda t:(t,0),lambda t:(t,1),lambda t:(0,t),lambda t:(1,t)):
        m.grid(lambda u,v:(sf(*fn(u),-th*v),(u*2,v*.1),(.62,.42,.28)),nu if fn(.3)[0]==.3 else nv,1,'wood')
    return m
OB['casca']=bark(1.35,.34,2.5,.35,2.0); OB['casca_rolo']=bark(1.05,.15,5.4,.75,7.0,.014); OB['casca_lasca']=bark(.6,.30,1.0,.1,5.0,.03)
OB['lenho']=chip(1.2,.22,.14,4,(.95,.78,.58),(.80,.60,.40),.06); OB['lenho_fino']=chip(.8,.11,.06,9,(.98,.82,.62),(.82,.62,.42),.07,(12,26))
# ---------- patchouli ----------
o=Mesh(); st=walk((0,-.6,0),(.05,1,.1),1.05,16,.05,5); tube(o,st,.022,.012,8,'stem',(.28,.16,.12),(.30,.34,.16))
for k,(i,s) in enumerate([(3,.62),(7,.62),(11,.50),(15,.34)]):
    for q in (0,1):
        az=k*math.pi/2+q*math.pi+U(-.2,.2); b=Vector(st[i]); M=Matrix.Translation(b)@Matrix.Rotation(az,4,'Y')@Matrix.Rotation(1.05-.16*k+U(-.1,.1),4,'X'); o.add(leaf(s*U(.9,1.08),s*.36,U(0,50)),M@Matrix.Translation((0,.05,0)))
OB['patchouli']=o; p=Mesh(); p.add(leaf(.8,.28,12),Matrix.Translation((0,-.4,0))); OB['folha_patchouli']=p
OB['almiscar']=ico(6,lambda c:(c*.5*(1+.10*noise.noise(c*1.4)+.04*noise.noise(c*3+Vector((4,0,0)))),(1,1,1)),'musk')
OB['gota']=ico(4,lambda c:(c*.5,(1,1,1)),'water')
obs=[m.build(k) for k,m in OB.items()]
def scan(id_,name,size,n):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{ROOT}/assets-src/polyhaven/{id_}/{id_}.gltf'); ms=[o for o in bpy.data.objects if o not in before and o.type=='MESH']; print(id_,[(x.name,len(x.data.polygons),[round(d,3) for d in x.dimensions]) for x in ms])
    g=max(ms,key=lambda o:len(o.data.polygons)) if id_!='food_lime_01' else ms[0]; g.name=name; me=g.data; me.transform(g.matrix_world); g.parent=None; g.matrix_world=Matrix(); c=sum((v.co for v in me.vertices),Vector())/len(me.vertices); me.transform(Matrix.Translation(-c)); s=size/max(g.dimensions); me.transform(Matrix.Scale(s,4)); me.materials[0].name=name
    if len(me.polygons)>n: d=g.modifiers.new('d','DECIMATE'); d.ratio=n/len(me.polygons); apply(g)
    while g.data.color_attributes: g.data.color_attributes.remove(g.data.color_attributes[0])
    ca=g.data.color_attributes.new('Color','FLOAT_COLOR','POINT'); [setattr(x,'color',(1,1,1,1)) for x in ca.data]
    for x in ms:
        if x!=g: bpy.data.objects.remove(x)
    return g
obs+=[scan('lemon','limao',1.15,7000),scan('food_lime_01','bergamota',1.0,7000)]
def ao(names,*a): 
    for n in names: bake_ao([bpy.data.objects[n]],*a)
ao(('jasmim','jasmim_ramo'),.28,20,.8,.4,True); ao(('patchouli','groselha'),.25,16,.9,.35,True); ao(('abacaxi',),.22,14,.9,.25,True); ao(('pimenta_cacho','casca','casca_rolo','lenho'),.3,16,.9,.3)
export(ROOT+'/assets-src/botanicals.glb',obs); bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets-src/botanicals.blend')
