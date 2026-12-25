# Deja en el gltf exportado las rotaciones de reposo exactas del coach, conservando la posición de cada articulación.
# uso: python3 fixrest.py <carpeta con coach.gltf exportado> <coach.gltf original>
import json, sys, struct, os
import numpy as np
d, ref = sys.argv[-2:]
g = json.load(open(os.path.join(d, 'coach.gltf'))); R = {n['name']: n for n in json.load(open(ref))['nodes'] if 'name' in n}
N = g['nodes']; par = {}
for i, n in enumerate(N):
    for c in n.get('children', []): par[c] = i
def qm(q):
    x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def loc(n):
    M = np.eye(4); M[:3, :3] = qm(n.get('rotation', [0, 0, 0, 1])) * np.array(n.get('scale', [1, 1, 1])); M[:3, 3] = n.get('translation', [0, 0, 0]); return M
def world(i, c={}):
    if i not in c: c[i] = (world(par[i], c) if i in par else np.eye(4)) @ loc(N[i])
    return c[i]
joints = sorted({j for s in g['skins'] for j in s['joints']})
P = {j: world(j)[:3, 3].copy() for j in joints}
order = sorted(joints, key=lambda j: len([1 for _ in iter(lambda x=[j]: x.__setitem__(0, par.get(x[0])) or x[0], None)]))
W = {}
for j in order:
    n = N[j]; r = R[n['name']]; assert 'scale' not in r or max(abs(s - 1) for s in r['scale']) < 1e-4, n['name']
    p = par.get(j); PW = W[p] if p in W else (world(p) if p is not None else np.eye(4))
    n['rotation'] = r.get('rotation', [0, 0, 0, 1]); n.pop('scale', None)
    t = np.linalg.inv(PW) @ np.append(P[j], 1); n['translation'] = [float(x) for x in t[:3]]
    M = np.eye(4); M[:3, :3] = qm(n['rotation']); M[:3, 3] = t[:3]; W[j] = PW @ M
bins = {}
for s in g['skins']:
    a = g['accessors'][s['inverseBindMatrices']]; bv = g['bufferViews'][a['bufferView']]; uri = g['buffers'][bv['buffer']]['uri']
    if uri not in bins: bins[uri] = bytearray(open(os.path.join(d, uri), 'rb').read())
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    for k, j in enumerate(s['joints']):
        ib = np.linalg.inv(W[j]).astype('<f4'); bins[uri][off + 64 * k: off + 64 * k + 64] = ib.T.tobytes()
for u, b in bins.items(): open(os.path.join(d, u), 'wb').write(b)
json.dump(g, open(os.path.join(d, 'coach.gltf'), 'w'), separators=(',', ':'))
print('ok', len(joints), 'huesos')
