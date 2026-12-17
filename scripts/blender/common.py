"""Utilitários de modelagem procedural. Coordenadas lógicas: x direita, y cima, z frente (glTF)."""
import bpy, math, random, zlib
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def mat(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_backface_culling = False
        # cor única por material: impede que o otimizador os funda por serem idênticos
        m.use_nodes = True
        b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        h = zlib.crc32(name.encode()); b.inputs['Base Color'].default_value = ((h & 255)/255, (h >> 8 & 255)/255, (h >> 16 & 255)/255, 1)
    return m

class Mesh:
    """Acumulador simples de vértices/faces/uv/cor com vários materiais."""
    def __init__(s): s.v=[]; s.f=[]; s.uv=[]; s.c=[]; s.m=[]; s.mats=[]
    def mi(s,name):
        if name not in s.mats: s.mats.append(name)
        return s.mats.index(name)
    def vert(s,p,uv=(0,0),c=(1,1,1)):
        s.v.append(tuple(p)); s.uv.append(uv); s.c.append(c); return len(s.v)-1
    def face(s,idx,m): s.f.append(tuple(idx)); s.m.append(s.mi(m))
    def grid(s,fn,nu,nv,m,wrap=False,flip=False):
        """fn(i/nu, j/nv) -> (p, uv, c)"""
        ids=[[s.vert(*fn(i/nu,j/nv)) for i in range(nu+1)] for j in range(nv+1)]
        for j in range(nv):
            for i in range(nu):
                q=(ids[j][i],ids[j][i+1],ids[j+1][i+1],ids[j+1][i])
                s.face(q[::-1] if flip else q,m)
        return ids
    def add(s,o,M=None,tint=None):
        b=len(s.v)
        for p,u,c in zip(o.v,o.uv,o.c):
            s.vert((M@Vector(p)) if M else p,u,tuple(a*t for a,t in zip(c,tint)) if tint else c)
        for f,mi in zip(o.f,o.m): s.face([b+i for i in f],o.mats[mi])
    def build(s,name,smooth=True,weld=True):
        me=bpy.data.meshes.new(name)
        me.from_pydata([(x,-z,y) for x,y,z in s.v],[],s.f)
        for n in s.mats: me.materials.append(mat(n))
        me.polygons.foreach_set('material_index',s.m)
        uvl=me.uv_layers.new(name='UVMap'); col=me.color_attributes.new('Color','FLOAT_COLOR','POINT')
        for l in me.loops: uvl.data[l.index].uv=s.uv[l.vertex_index]
        for i,c in enumerate(s.c): col.data[i].color=(*c,1)
        me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons))
        me.validate(); me.update()
        ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
        if weld:
            md=ob.modifiers.new('w','WELD'); md.merge_threshold=1e-5; apply(ob)
        return ob

def apply(ob):
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
    ob.modifiers.clear(); ob.data=me

def bake_ao(obs,dist=.6,rays=40,strength=1.0,floor=.18,two_sided=False,only=None):
    """Oclusão ambiente por ray casting, multiplicada na cor de vértice."""
    rnd=random.Random(3); dirs=[]
    for i in range(rays):
        z=1-(i+.5)/rays; r=math.sqrt(1-z*z); a=i*2.399963; dirs.append(Vector((r*math.cos(a),r*math.sin(a),z)))
    V=[];F=[]
    for o in obs:
        b=len(V); V+= [o.matrix_world@v.co for v in o.data.vertices]; F+=[[b+i for i in p.vertices] for p in o.data.polygons]
    bvh=BVHTree.FromPolygons(V,F)
    for o in (only or obs):
        col=o.data.color_attributes['Color']; nm=o.matrix_world.to_3x3()
        for v in o.data.vertices:
            def occ(n):
                q=Vector((0,0,1)).rotation_difference(n); p=o.matrix_world@v.co+n*.004; h=0
                for d in dirs:
                    w=q@d; t=bvh.ray_cast(p,w,dist)
                    if t[0] is not None: h+=(1-(t[3]/dist))*d.z*2
                return h/rays
            n=(nm@v.normal).normalized()
            if n.length==0: continue
            a=min(occ(n),occ(-n)) if not two_sided else (occ(n)+occ(-n))*.5
            k=max(floor,1-a*strength); c=col.data[v.index].color; col.data[v.index].color=(c[0]*k,c[1]*k,c[2]*k,1)

def fbm(p,oct=4): return noise.fractal(Vector(p),1.0,2.0,oct)

def export(path,obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    kw=dict(filepath=path,export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_animations=False,export_materials='EXPORT',export_tangents=False)
    props=bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    if 'export_vertex_color' in props: kw['export_vertex_color']='ACTIVE'
    if 'export_all_vertex_colors' in props: kw['export_all_vertex_colors']=False
    bpy.ops.export_scene.gltf(**kw)
    for o in obs: print('OBJ',o.name,len(o.data.vertices),sum(len(p.vertices)-2 for p in o.data.polygons),[round(x,3) for x in o.dimensions])
