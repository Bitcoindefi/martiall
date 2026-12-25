# Normaliza un escenario de Tripo: piso en y=0, centro del piso en el origen, ancho pedido en metros.
# uso: python3 stage.py <glb> <salida.glb> <ancho en metros> <giro en grados sobre el eje vertical>
import bpy, sys
from mathutils import Vector
src, out, W, ROT = sys.argv[-4], sys.argv[-3], float(sys.argv[-2]), float(sys.argv[-1])
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
ms = [o for o in bpy.data.objects if o.type == 'MESH' and o.data.materials]
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o not in ms]: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = ms[0]
for o in ms: o.select_set(True)
if len(ms) > 1: bpy.ops.object.join()
o = ms[0]; bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
from mathutils import Matrix
Rm = Matrix.Rotation(ROT * 3.141592653589793 / 180, 3, 'Z')
for v in o.data.vertices: v.co = Rm @ v.co
co = [v.co.copy() for v in o.data.vertices]; mn = Vector([min(c[i] for c in co) for i in range(3)]); mx = Vector([max(c[i] for c in co) for i in range(3)])
k = W / max(mx.x - mn.x, mx.y - mn.y); print('dims', [round(x, 3) for x in (mx - mn)], 'k', round(k, 3))
import numpy as np
z = np.array([c.z for c in co]); h, e = np.histogram(z, bins=60); fl = e[int(np.argmax(h[:20]))+1]   # altura del piso: donde hay más vértices en el tercio de abajo
c = (mn + mx) / 2
for v in o.data.vertices: v.co = Vector(((v.co.x - c.x) * k, (v.co.y - c.y) * k, (v.co.z - fl) * k))
o.name = 'Escenario'; o.data.name = 'Escenario'
for p in o.data.polygons: p.use_smooth = False
print('piso', round(float(fl), 3), 'verts', len(co), 'caras', len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=False, export_image_format='JPEG', export_jpeg_quality=72, export_tangents=False)
