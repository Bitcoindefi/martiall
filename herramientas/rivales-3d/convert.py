# Pasa un personaje de Tripo (rig "unreal") al esqueleto del coach de Martiall.
# uso: python3 convert.py <tripo.glb sin meshopt> <coach.gltf> <carpeta de salida>
import bpy, sys, os
from mathutils import Matrix, Vector
src, coach, out = sys.argv[-3:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=coach)
CA = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); CA.name = 'CoachArm'
for o in [o for o in bpy.data.objects if o is not CA]: bpy.data.objects.remove(o, do_unlink=True)
bpy.ops.import_scene.gltf(filepath=src)
TA = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and o is not CA)
TMs = [o for o in bpy.data.objects if o.type == 'MESH' and o.find_armature() is TA]
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o not in TMs]: bpy.data.objects.remove(o, do_unlink=True)
vl = bpy.context.view_layer
def upd(): vl.update()
cw = lambda n: CA.matrix_world @ CA.data.bones[n].head_local
# a. mirar hacia -Y (el frente del coach), izquierda en +X, y cadera a la altura del coach
TA.rotation_mode = 'XYZ'; TA.rotation_euler = (0, 0, -1.5707963267948966); upd()
tw = lambda n: TA.matrix_world @ TA.pose.bones[n].head
k = cw('pelvis').z / tw('pelvis').z; TA.scale = (k, k, k); upd()
p = tw('pelvis'); TA.location = (-p.x, -(p.y - cw('pelvis').y), 0); upd()
# el guante es rígido desde antes de posar: del borde de la manga al puño va entero a la mano, y su centro marca hacia dónde apunta
CUFF0 = float(os.environ.get('CUFF', '0.70')); GDIR = {}
for s in ('_l', '_r'):
    e = tw('lowerarm' + s); h = tw('hand' + s); ax = (h - e); L = ax.length; ax.normalize(); acc = Vector(); cnt = 0
    for o in TMs:
        gi = {g.name: g.index for g in o.vertex_groups}; armg = {i for n, i in gi.items() if n.endswith(s) and any(k in n for k in ('lowerarm', 'hand', 'thumb', 'index', 'middle', 'ring', 'pinky'))}
        for v in o.data.vertices:
            if sum(g.weight for g in v.groups if g.group in armg) < 0.6: continue
            r = o.matrix_world @ v.co - e; t = r.dot(ax) / L
            if t > CUFF0 and (r - ax * r.dot(ax)).length < 0.25 * L / 0.25:
                for g in list(v.groups): o.vertex_groups[g.group].remove([v.index])
                o.vertex_groups['hand' + s].add([v.index], 1.0, 'REPLACE')
                if t > 1.0: acc += o.matrix_world @ v.co; cnt += 1
    GDIR[s] = (acc / cnt - h).normalized() if cnt else None; print('guante', s, cnt)
upd()
# b. brazos y piernas en la dirección de reposo del coach
CH = [('upperarm', 'lowerarm'), ('lowerarm', 'hand'), ('hand', 'middle_01'), ('thigh', 'calf'), ('calf', 'foot'), ('foot', 'ball')]
for a, b in CH:
    for s in ('_l', '_r'):
        pb = TA.pose.bones[a + s]; h = tw(a + s); d0 = (tw(b + s) - h).normalized()
        d1 = (cw(b + s) - cw(a + s)).normalized()
        if a == 'hand' and GDIR[s]: d0 = GDIR[s]
        q = d0.rotation_difference(d1).to_matrix().to_4x4()
        W = Matrix.Translation(h) @ q @ Matrix.Translation(-h) @ (TA.matrix_world @ pb.matrix)
        pb.matrix = TA.matrix_world.inverted() @ W; upd()
# la mano gira sobre su eje hasta que el pulgar queda donde lo tiene el coach
for s in ('_l', '_r'):
    pb = TA.pose.bones['hand' + s]; h = tw('hand' + s); ax = (cw('middle_01' + s) - cw('hand' + s)).normalized()
    pr = lambda v: (v - ax * v.dot(ax)).normalized()
    a = pr(tw('thumb_01' + s) - h); b = pr(cw('thumb_01' + s) - cw('hand' + s)); ang = a.angle(b) * (1 if a.cross(b).dot(ax) > 0 else -1)
    print('giro mano', s, round(ang * 57.3))
    W = Matrix.Translation(h) @ Matrix.Rotation(ang, 4, ax) @ Matrix.Translation(-h) @ (TA.matrix_world @ pb.matrix)
    pb.matrix = TA.matrix_world.inverted() @ W; upd()
P = {b.name: tw(b.name).copy() for b in TA.pose.bones}
# c. la malla queda horneada en esa pose
dg = bpy.context.evaluated_depsgraph_get(); dg.update()
for o in TMs:
    ev = o.evaluated_get(dg); co = [ev.matrix_world @ v.co for v in ev.data.vertices]
    for m in list(o.modifiers): o.modifiers.remove(m)
    o.parent = None; o.matrix_world = Matrix.Identity(4)
    for v, c in zip(o.data.vertices, co): v.co = c
bpy.context.view_layer.objects.active = TMs[0]
for o in bpy.data.objects: o.select_set(o in TMs)
if len(TMs) > 1: bpy.ops.object.join()
M = TMs[0]; M.name = 'Body'; M.data.name = 'Body'
try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
except Exception as e: print('normals', e)
for pl in M.data.polygons: pl.use_smooth = True
# suelo en z = 0
zmin = min(v.co.z for v in M.data.vertices)
for v in M.data.vertices: v.co.z -= zmin
for n in P: P[n].z -= zmin
# d. esqueleto del coach con las medidas del personaje y las orientaciones del coach
SP = {'spine_01': 'spine_01', 'spine_02': 'spine_02', 'spine_03': 'spine_04'}
vl.objects.active = CA; bpy.ops.object.mode_set(mode='EDIT'); E = CA.data.edit_bones
old = {b.name: b.head.copy() for b in E}
for b in E: b.use_connect = False
kh = {}
for s in ('_l', '_r'):
    kh[s] = (P['middle_01' + s] - P['hand' + s]).length / (old['middle_01' + s] - old['hand' + s]).length
for b in E:
    n = b.name; s = n[-2:]
    if n == 'root': continue
    if any(n.startswith(f) for f in ('thumb', 'index', 'middle', 'ring', 'pinky')): new = P['hand' + s] + (old[n] - old['hand' + s]) * kh[s]
    elif n.startswith('ball_leaf'): new = P['ball' + s] + (old[n] - old['ball' + s])
    else: new = P[SP.get(n, n)]
    b.translate(new - b.head)
bpy.ops.object.mode_set(mode='OBJECT')
# e. pesos: de los huesos de Tripo a los del coach
def target(n):
    s = n[-2:] if n[-2:] in ('_l', '_r') else ''
    if n in ('spine_01',): return 'spine_01'
    if n in ('spine_02', 'spine_03'): return 'spine_02'
    if n in ('spine_04', 'spine_05'): return 'spine_03'
    if n.startswith('neck'): return 'neck_01'
    if 'twist' in n: return n.split('_twist')[0] + s
    if any(n.startswith(f) for f in ('thumb', 'index', 'middle', 'ring', 'pinky')): return 'hand' + s
    if n in CA.data.bones: return n
    return None
W = []
for v in M.data.vertices:
    d = {}
    for g in v.groups:
        t = target(M.vertex_groups[g.group].name)
        if t and g.weight > 0: d[t] = d.get(t, 0) + g.weight
    if not d: d = {'pelvis': 1.0}
    top = sorted(d.items(), key=lambda x: -x[1])[:4]; tot = sum(w for _, w in top); W.append([(n, w / tot) for n, w in top])
# el guante es rígido: todo lo que queda del puño hasta el borde de la manga va entero a la mano
CUFF = float(os.environ.get('CUFF', '0.70'))
for s in ('_l', '_r'):
    e = P['lowerarm' + s]; h = P['hand' + s]; ax = (h - e); L = ax.length; ax.normalize(); arm = {'lowerarm' + s, 'hand' + s}
    for i, v in enumerate(M.data.vertices):
        if sum(w for n, w in W[i] if n in arm) < 0.6: continue
        r = v.co - e; t = r.dot(ax) / L
        if t > CUFF and (r - ax * r.dot(ax)).length < 0.22: W[i] = [('hand' + s, 1.0)]
M.vertex_groups.clear()
G = {b.name: M.vertex_groups.new(name=b.name) for b in CA.data.bones}
for i, d in enumerate(W):
    for n, w in d: G[n].add([i], w, 'REPLACE')
M.parent = CA; md = M.modifiers.new('Armature', 'ARMATURE'); md.object = CA
for mat in M.data.materials:
    mat.name = 'Rival'
# piezas que createCoach espera encontrar: quedan vacías (un triángulo sin área)
for n in ('Hands', 'Wrap_l', 'HandWrap_l', 'Wrap_r', 'HandWrap_r'):
    me = bpy.data.meshes.new(n); me.from_pydata([(0, 0, 1), (0, 0, 1), (0, 0, 1)], [], [(0, 1, 2)]); o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o)
    g = o.vertex_groups.new(name='spine_03'); g.add([0, 1, 2], 1.0, 'REPLACE'); o.parent = CA; m2 = o.modifiers.new('Armature', 'ARMATURE'); m2.object = CA
    for b in CA.data.bones: 
        if b.name != 'spine_03': o.vertex_groups.new(name=b.name)
bpy.data.objects.remove(TA, do_unlink=True)
CA.name = 'Armature'
os.makedirs(out, exist_ok=True)
for o in bpy.data.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'coach.gltf'), export_format='GLTF_SEPARATE', export_animations=False, export_skins=True, export_all_influences=False, export_image_format='JPEG', export_jpeg_quality=85, export_yup=True, export_tangents=False)
print('OK verts', len(M.data.vertices), 'faces', len(M.data.polygons), 'k', round(k, 3), 'alto', round(max(v.co.z for v in M.data.vertices), 3))
