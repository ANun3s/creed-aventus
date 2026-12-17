"""Creed Aventus 100 ml: corpo, capa, placa, emblema em relevo, tampa e bomba, cada um em objeto próprio.
O perfil vem de src/data/bottle-profile.json, o mesmo ficheiro que o shader de vidro lê."""
import sys,os,math,json,bisect
sys.path.insert(0,os.path.dirname(__file__)); from common import *
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..')); P=json.load(open(ROOT+'/src/data/bottle-profile.json',encoding='utf8'))
reset(); S,C,T=P['scale'],P['center'],math.tau
def U(x,y,z): return (x/S,(y-C)/S,z/S)
def at(t,y):
    k=[r[0] for r in t]; i=max(1,min(len(t)-1,bisect.bisect_left(k,y))); a,b=t[i-1],t[i]; f=0 if b[0]==a[0] else min(1,max(0,(y-a[0])/(b[0]-a[0])))
    return [a[j]+(b[j]-a[j])*f for j in (1,2,3)]
def sec(ang,a,b,w,off=0):
    c,s=math.cos(ang),math.sin(ang); l=(c**4+s**4)**.25; r=1/(l*(1-w)+w); return (a+off)*c*r,(b+off)*s*r
def zf(x,y,off=0):
    a,b,w=at(P['outer'],y); a+=off;b+=off; return b*max(0,1-(abs(x)/a)**4)**.25
# ---------- vidro ----------
def dense(t,step=9):
    out=[]
    for p,q in zip(t,t[1:]):
        n=max(1,math.ceil((q[0]-p[0])/ (step if q[0]-p[0]<60 else 40)))
        out+=[p[0]+(q[0]-p[0])*i/n for i in range(n)]
    return out+[t[-1][0]]
g=Mesh(); ys=dense(P['outer']); N=176
g.grid(lambda u,v:(U(*(lambda p,y:(p[0],y,p[1]))(sec(-u*T,*at(P['outer'],ys[round(v*(len(ys)-1))])),ys[round(v*(len(ys)-1))])),(u,v),(1,1,1)),N,len(ys)-1,'glass')
for y,fl in ((ys[0],1),(ys[-1],0)):
    a,b,w=at(P['outer'],y); ring=[g.vert(U(*(lambda p:(p[0],y,p[1]))(sec(-i/N*T,a,b,w)))) for i in range(N)]; c=g.vert(U(0,y,0))
    for i in range(N): g.face((c,ring[(i+1)%N],ring[i]) if fl else (c,ring[i],ring[(i+1)%N]),'glass')
# ---------- capa preta ----------
W=P['wrap']; w=Mesh(); per=[0]; NW=240
A,B,_=at(P['outer'],300); pts=[sec(i/NW*T,A,B,0) for i in range(NW+1)]
for p,q in zip(pts,pts[1:]): per.append(per[-1]+math.dist(p,q))
def top(x,z): return W['y1']+(W['peak']-W['y1'])*max(0,1-abs(x)/W['half']) if z>0 else W['y1']
ROW=[(0,-1.5),(.004,1.6),(.012,2.6)]+[(i/30,2.6) for i in range(1,30)]+[(.990,2.6),(.997,1.6),(1,-1.5)]
def wr(u,v):
    i=round(u*NW); r,off=ROW[round(v*(len(ROW)-1))]; a0,b0,_=at(P['outer'],300); x,z=sec(i/NW*T,a0,b0,0); y=W['y0']+(top(x,z)-W['y0'])*r; a,b,_=at(P['outer'],y); x,z=sec(i/NW*T,a,b,0,off)
    return U(x,y,z),(per[i]/300,y/300),(1,1,1)
w.grid(wr,NW,len(ROW)-1,'wrap',flip=True)
# ---------- placa ----------
L=P['label']; l=Mesh(); nx,ny=48,10
E=[(0,-.5),(.004,3.6),(.012,4.4)]
def edge(t): return min(t,1-t)
def lb(u,v):
    def m(t,n):
        i=round(t*n); e=[0,.0035,.011]
        if i<3: return e[i],(1,3.8,4.8)[i]
        if i>n-3: return 1-e[n-i],(1,3.8,4.8)[n-i]
        return .011+(i-2)/(n-4)*.978,4.8
    a,ha=m(u,nx); b,hb=m(v,ny); x=(a*2-1)*L['x']; y=L['y0']+b*(L['y1']-L['y0']); return U(x,y,zf(x,y,min(ha,hb))),(a,b),(1,1,1)
l.grid(lb,nx,ny,'label')
# ---------- CREED em relevo: eixos traçados sobre a fotografia (zoom 3x) ----------
def Z(X,Y): return (170+X/3-399,1378-(670+Y/3))
def spline(p,n=9):
    q=[p[0]]+p+[p[-1]]; o=[]
    for i in range(1,len(q)-2):
        for k in range(n):
            t=k/n; o.append(tuple(.5*(2*q[i][j]+(q[i+1][j]-q[i-1][j])*t+(2*q[i-1][j]-5*q[i][j]+4*q[i+1][j]-q[i+2][j])*t*t+(3*q[i][j]-q[i-1][j]-3*q[i+1][j]+q[i+2][j])*t**3) for j in (0,1)))
    return o+[p[-1]]
def seg(a,b,n=14): return [(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
def stroke(m,path,hw=5.9,h=8.5,taper=0,cap=True):
    pts=[Z(*p) for p in path]; Ls=[0]
    for a,b in zip(pts,pts[1:]): Ls.append(Ls[-1]+math.dist(a,b))
    tot=Ls[-1]; rows=[]; prev=None
    ext=[(-hw*.9,.05),(-hw*.75,.6),(-hw*.4,.92)] if cap else []
    def put(p,d,k,kh):
        nx_,ny_=-d[1],d[0]; row=[]
        for j in range(11):
            a=math.pi*j/10; c=math.cos(a); s=math.sin(a)**.8; x=p[0]+nx_*c*hw*k; y=p[1]+ny_*c*hw*k; row.append(m.vert(U(x,y,zf(x,y,-1+s*h*kh)),(0,0)))
        return row
    for i,p in enumerate(pts):
        a=pts[max(0,i-1)]; b=pts[min(len(pts)-1,i+1)]; ln=math.dist(a,b) or 1; d=((b[0]-a[0])/ln,(b[1]-a[1])/ln)
        if i==0 and cap:
            for e,k in ext: rows.append(put((p[0]+d[0]*e,p[1]+d[1]*e),d,k,k))
        rest=tot-Ls[i]; k=1 if not taper or rest>taper else .12+.88*(rest/taper)**.8
        # a ponta afina para cima, como no emblema
        q=p if k==1 else (p[0],p[1]+hw*(1-k)*.55)
        rows.append(put(q,d,k,.35+.65*k))
        if i==len(pts)-1 and cap and not taper:
            for e,k in ext[::-1]: rows.append(put((p[0]-d[0]*e,p[1]-d[1]*e),d,k,k))
    for a,b in zip(rows,rows[1:]):
        for j in range(10): m.face((a[j],b[j],b[j+1],a[j+1]),'logo')
lo=Mesh()
stroke(lo,spline([(236,97),(205,83),(160,79),(120,94),(96,128),(88,165),(97,206),(128,240),(182,262)])+seg((200,267),(1250,548),46),taper=48)
stroke(lo,seg((1097,236),(1097,76),8)+[(1098,72)]+spline([(1110,70),(1180,70),(1236,80),(1275,108),(1291,150),(1284,196),(1252,234),(1198,260)])+seg((1180,266),(130,548),46),taper=48)
for p in ([(350,240),(350,76)],[(610,232),(610,76)],[(845,230),(845,76)],[(610,80),(768,80)],[(610,152),(754,152)],[(610,228),(768,228)],[(845,79),(1006,79)],[(845,149),(994,149)],[(845,226),(1006,226)],[(452,164),(506,238)]): stroke(lo,seg(*p,8))
stroke(lo,seg((350,79),(465,79),5)+spline([(472,79),(498,88),(508,120),(498,152),(472,162)])+seg((462,163),(350,163),5))
# ---------- tampa octogonal ----------
def octo(f,hw,d,r,n=6):
    """contorno com cantos arredondados; devolve pontos (x,z)"""
    k=d*.44; V=[(f,d),(-f,d),(-hw,k),(-hw,-k),(-f,-d),(f,-d),(hw,-k),(hw,k)]; out=[]
    for i,v in enumerate(V):
        a,b=V[i-1],V[(i+1)%8]; va=Vector((a[0]-v[0],a[1]-v[1])).normalized(); vb=Vector((b[0]-v[0],b[1]-v[1])).normalized()
        p,q=Vector(v)+va*r,Vector(v)+vb*r
        for j in range(n+1): t=j/n; out.append((p*(1-t)**2+Vector(v)*2*t*(1-t)+q*t*t)[:])
    return out
cap=Mesh(); Y0,Y1=941.5,1231
def tp(x,dy=0): return Y1-.00262*x*x+dy
def outline(t,s=1,r=3.2): return [(x*s,z*s) for x,z in octo(62+22*t,106+26*t,74+18*t,r)]
rows=[]
def ring(pts,yf,m=None): rows.append([cap.vert(U(x,yf(x),z),(x/300+.5,z/300+.5)) for x,z in pts])
def wall(t,s,yy): ring(outline(t,s),yy)
IN=[(1,.80),(.8,.80),(.4,.82),(0,.84)]
for t,s in IN: ring(outline(t*.9,s),lambda x,t=t:Y0+t*235)
ring(outline(0,.985),lambda x:Y0); ring(outline(0,.996),lambda x:Y0+.8); ring(outline(.004,1),lambda x:Y0+2.5)
for t in (.02,.2,.4,.6,.8,.96,.982): ring(outline(t),lambda x,t=t:Y0+(tp(x)-Y0)*t)
ring(outline(.99),lambda x:tp(x,-3.2)); ring(outline(.994,.996),lambda x:tp(x,-1.4)); ring(outline(.994,.986),lambda x:tp(x,-.3)); ring(outline(.994,.97),lambda x:tp(x))
nwall=len(rows)
for s in (.9,.8,.68,.54,.38,.2): ring(outline(.994,s),lambda x:tp(x))
n=len(rows[0])
for j,(a,b) in enumerate(zip(rows,rows[1:])):
    for i in range(n): cap.face((a[i],b[i],b[(i+1)%n],a[(i+1)%n]),'cap_top' if j>=nwall-1 else 'cap')
c=cap.vert(U(0,tp(0),0),(.5,.5)); [cap.face((c,rows[-1][(i+1)%n],rows[-1][i]),'cap_top') for i in range(n)]
c=cap.vert(U(0,Y0+235,0),(.5,.5)); [cap.face((c,rows[0][i],rows[0][(i+1)%n]),'cap') for i in range(n)]
# ---------- bomba ----------
def lathe(m,prof,mt,n=72,cx=0,ax='y',o=(0,0,0)):
    rs=[]
    for r,h in prof:
        row=[]
        for i in range(n+1):
            a=i/n*T; x,z=math.cos(a)*r,math.sin(a)*r; p=(x+o[0],h+o[1],z+o[2]) if ax=='y' else (x+o[0],z+o[1],h+o[2]); row.append(m.vert(U(*p),(i/n,h/100)))
        rs.append(row)
    for a,b in zip(rs,rs[1:]):
        for i in range(n): m.face((a[i],b[i],b[i+1],a[i+1]) if ax=='y' else (a[i+1],b[i+1],b[i],a[i]),mt)
co=Mesh(); lathe(co,[(0,941),(60,941),(66,941.5),(68,943),(68,948),(66.5,950),(64,951),(64,978),(63,983),(60,986),(55,987),(34,987),(31,985),(30,980),(30,960),(0,960)],'steel')
pu=Mesh(); lathe(pu,[(0,141),(6,141),(6.5,142),(6.5,770),(12,774),(14,790),(24,796),(26,800),(26,880),(31,884),(31,941),(0,941)],'plastic',40)
bt=Mesh(); lathe(bt,[(0,962),(27,962),(28,964),(28,1000),(41,1001.5),(42.5,1003),(43,1005),(43,1078),(42.2,1082),(40,1085),(36,1086.5),(30,1086),(18,1084),(0,1083)],'steel_soft',88)
nz=Mesh(); z=41.6; lathe(nz,[(13,0),(13,2.2),(12,3),(9.5,3),(8.8,2.2),(8.2,.8),(4.2,.6),(3.6,1.6),(2.4,1.8),(1.7,1.2),(1.5,-5),(0,-5)],'nozzle',48,ax='z',o=(0,1056,z))
obs=[m.build(n) for m,n in ((g,'glass'),(w,'wrap'),(l,'label'),(lo,'logo'),(cap,'cap'),(co,'collar'),(pu,'pump'),(bt,'button'),(nz,'nozzle'))]
import bmesh
for o in obs:
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bm.to_mesh(o.data); bm.free()
for o in obs:
    if o.name in('cap','label','wrap','button','collar'):
        md=o.modifiers.new('n','WEIGHTED_NORMAL'); md.keep_sharp=False; md.weight=100; md.mode='FACE_AREA'; apply(o)
# orientação para fora nas superfícies abertas
for n_ in('wrap','label','logo'):
    o=bpy.data.objects[n_]; s=sum((p.normal.y*p.center.y+(0 if n_!='wrap' else p.normal.x*p.center.x))*p.area for p in o.data.polygons)
    if s<0: o.data.flip_normals(); print('flip',n_)
export(ROOT+'/assets-src/bottle.glb',obs); bpy.ops.wm.save_as_mainfile(filepath=ROOT+'/assets-src/bottle.blend')
# ---------- pré-visualização rápida ----------
if '--preview' in sys.argv:
    sc=bpy.context.scene; cols={'glass':(.75,.8,.78,1),'wrap':(.02,.02,.02,1),'label':(.8,.8,.8,1),'logo':(.01,.01,.01,1),'cap':(.015,.015,.015,1),'cap_top':(.015,.015,.015,1),'steel':(.7,.7,.72,1),'steel_soft':(.6,.6,.62,1),'nozzle':(.2,.2,.2,1),'plastic':(.9,.9,.9,1)}
    for m in bpy.data.materials:
        b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None); b.inputs['Base Color'].default_value=cols.get(m.name,(1,0,0,1)); b.inputs['Roughness'].default_value=.25; b.inputs['Metallic'].default_value=1 if 'steel' in m.name else 0
    w_=bpy.data.worlds.new('w'); sc.world=w_; w_.use_nodes=True; next(x for x in w_.node_tree.nodes if x.type=='BACKGROUND').inputs[0].default_value=(.8,.8,.8,1)
    for loc,e,s in(((-4,-5,3),300,2),((4,-3,3),150,2)):
        L_=bpy.data.lights.new('a','AREA'); L_.energy=e; L_.size=s; o=bpy.data.objects.new('a',L_); o.location=loc; sc.collection.objects.link(o); o.rotation_euler=(Vector((0,0,0))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('c'); cam.lens=70; co_=bpy.data.objects.new('c',cam); sc.collection.objects.link(co_); sc.camera=co_
    sc.render.resolution_x,sc.render.resolution_y=520,760; sc.render.engine='CYCLES'; sc.cycles.samples=24
    out=sys.argv[sys.argv.index('--preview')+1]
    for i,(p,hide,t) in enumerate([((0,-12.5,.7),0,0),((7.6,-9.6,3.4),0,0),((4,-6,3.2),1,1.4)]):
        bpy.data.objects['cap'].hide_render=bool(hide); co_.location=p; co_.rotation_euler=(Vector((0,0,t))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=f'{out}/pv{i}.png'; bpy.ops.render.render(write_still=True)
