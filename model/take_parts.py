# Step 1 of 2. Takes the muscles, bones and skin areas Lin needs out of the Z-Anatomy file, so step 2 is quick.
#
#   Blender --background --disable-autoexec Startup.blend --python model/take_parts.py -- parts.npz
#
# Startup.blend is inside Z-Anatomy.zip: https://github.com/Z-Anatomy/Models-of-human-anatomy
import bpy, sys
import numpy as np

TOP = {'1: Skeletal system': 'bone', '4: Muscular system': 'muscle', '9: Regions of human body': 'skin'}
PALE = ('Tendon', 'Ligament', 'Fascia', 'Aponeurosis') # names of the materials that aren't muscle

out = {}
for o in bpy.data.objects:
    kind = next((k for c, k in TOP.items() if any(u.name == c for u in o.users_collection)), None)
    if o.type != 'MESH' or not kind or not len(o.data.polygons):
        continue
    # ".l" is the left side. Things in the middle have no ending; the other endings are labels and the right side.
    if '.' in o.name[-4:] and not o.name.endswith('.l'):
        continue
    me = o.data
    me.calc_loop_triangles()
    v = np.empty(len(me.vertices) * 3, 'f4')
    me.vertices.foreach_get('co', v)
    m = np.array(o.matrix_world)
    v = v.reshape(-1, 3) @ m[:3, :3].T + m[:3, 3]
    t = np.empty(len(me.loop_triangles) * 3, 'i4')
    me.loop_triangles.foreach_get('vertices', t)
    slot = np.empty(len(me.loop_triangles), 'i4')
    me.loop_triangles.foreach_get('material_index', slot)
    pale = np.array([bool(s and any(p in s.name for p in PALE)) for s in me.materials] or [False])
    t = t.reshape(-1, 3)
    key = f'{kind}|{o.name}|'
    out[key + 'v'] = v.astype('f4')
    out[key + 't'] = t[:, ::-1] if np.linalg.det(m[:3, :3]) < 0 else t
    out[key + 'pale'] = pale[np.minimum(slot, len(pale) - 1)]
np.savez(sys.argv[-1], **out)
print('LIN parts:', len(out) // 3)
