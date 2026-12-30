# Step 2 of 2. Melts the muscles that take_parts.py took out of Z-Anatomy into one skin for the app.
#
#   Blender --background --python model/make_body.py -- parts.npz
#
# Every point of the skin remembers which muscle it belongs to. The skin is then shaped for a man and a woman,
# and each of those three ways: usual, heavy and thin. The app blends between them from someone's height and weight.
#
# Makes public/body-male.bin and public/body-female.bin for the app, and model/lin-body.blend to open in Blender.
# The shapes come from Z-Anatomy (CC BY-SA 4.0) and BodyParts3D (CC BY 4.0). See LICENSE.md.
import os, struct, sys, time
import bpy, bmesh
import numpy as np
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

HERE = os.path.dirname(os.path.abspath(__file__))
MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'] # same order as src/engine/exercises.ts
NONE = len(MUSCLES) # muscles that aren't trained on their own: neck, forearms, shins...
PALE = NONE + 1 # tendon, bone, head, hands and feet
VOXEL = 0.0025 # metres
POINTS = 26000 # per half body. The app mirrors the other half
START = time.time()

# Words in the names of the muscles of each group. The first match counts.
GROUPS = [
    ('chest', ['pectoralis major']),
    ('shoulders', ['deltoid muscle']),
    ('back', ['trapezius muscle', 'Latissimus', 'Infraspinatus', 'Supraspinatus', 'Teres major', 'Teres minor', 'Rhomboid', 'Iliocostalis lumborum', 'Iliocostalis thoracis', 'Longissimus thoracis', 'Spinalis thoracis', 'Multifidus lumborum', 'Serratus posterior']),
    ('biceps', ['biceps brachii', 'Brachialis muscle', 'Coracobrachialis']),
    ('triceps', ['triceps brachii']),
    ('quads', ['Rectus femoris', 'Vastus', 'Sartorius']),
    ('hamstrings', ['biceps femoris', 'Semimembranosus muscle', 'Semitendinosus']),
    ('glutes', ['Gluteus']),
    ('calves', ['gastrocnemius', 'Soleus']),
    ('core', ['Rectus abdominis', 'External abdominal oblique', 'Internal abdominal oblique', 'Transversus abdominis', 'Serratus anterior', 'Pyramidalis']),
]
# The single muscles inside each group, in the same order as PARTS in src/engine/exercises.ts.
# Z-Anatomy calls the upper part of the trapezius "Ascending" and the lower part "Descending".
SINGLE = [
    ('chest', ['Clavicular head of pectoralis']), ('chest', ['Sternocostal head of pectoralis']), ('chest', ['Abdominal part of pectoralis']),
    ('back', ['Latissimus', 'Teres major']),
    ('back', ['Transverse part of trapezius', 'Descending part of trapezius', 'Rhomboid', 'Infraspinatus', 'Supraspinatus', 'Teres minor', 'Serratus posterior superior']),
    ('back', ['Ascending part of trapezius']),
    ('back', ['Iliocostalis', 'Longissimus', 'Spinalis', 'Multifidus', 'Serratus posterior inferior']),
    ('shoulders', ['Clavicular part of deltoid']), ('shoulders', ['Acromial part of deltoid']), ('shoulders', ['spinal part of deltoid']),
    ('biceps', ['Long head of biceps brachii']), ('biceps', ['Short head of biceps brachii', 'Coracobrachialis']), ('biceps', ['Brachialis muscle']),
    ('triceps', ['Long head of triceps']), ('triceps', ['Lateral head of triceps', 'Medial head of triceps']),
    ('quads', ['Rectus femoris']), ('quads', ['Vastus']),
    ('hamstrings', []), ('hamstrings', []), # upper and lower half, cut at HALF_THIGH
    ('glutes', ['Gluteus maximus']), ('glutes', ['Gluteus medius', 'Gluteus minimus']),
    ('calves', ['gastrocnemius']), ('calves', ['Soleus']),
    ('core', ['Rectus abdominis', 'Pyramidalis']), ('core', ['abdominal oblique']),
    ('core', []), # the deep core lies under the others, so no point of the skin belongs to it
]
UPPER_HAMSTRINGS, LOWER_BACK = 17, 6
HALF_THIGH = 0.6 # metres above the floor
NO_SINGLE = 255 # in a group, but not one of the above, like the sartorius
OTHERS = ['Adductor', 'Pectineus', 'Gracilis', 'Tensor fasciae', 'Tibialis', 'Fibularis', 'Extensor', 'Flexor', 'extensor', 'flexor', 'Brachioradialis', 'Pronator teres', 'pronator teres',
          'Palmaris longus', 'Anconeus', 'Abductor pollicis longus', 'Sternocleidomastoid', 'Splenius', 'Levator scapulae', 'Scalenus', 'Sternohyoid', 'Omohyoid', 'Semispinalis',
          'Plantaris', 'Popliteus', 'Psoas', 'Iliacus', 'Obturator', 'Quadratus femoris', 'gemellus', 'Piriformis', 'Subscapularis', 'intercostal', 'Digastric', 'digastric', 'Mylohyoid', 'Subclavius', 'Pectoralis minor']
TENDONS = ['Linea alba', 'Posterior layer of thoracolumbar', 'Iliotibial tract', 'Calcaneal tendon', 'Tendon of', 'Inguinal ligament', 'Extensor retinaculum', 'Flexor retinaculum', 'extensor retinaculum']
NOT = ['bursa', 'Bursa', 'sheath', 'septum', 'foot', 'hand', 'brevis of', 'hallucis brevis', 'digitorum brevis', 'Extensor digitorum brevis', 'fascia of', 'capitis muscle major']
BONES = ['Clavicle', 'Scapula', 'sternum', 'rib.l', 'ostal cartilage', 'Humerus', 'Ulna', 'Radius', 'Femur', 'Patella', 'Tibia', 'Fibula', 'Hip bone', 'Sacrum', 'vertebra', 'Vertebra', 'Atlas', 'Axis',
         'Calcaneus', 'Talus', 'Frontal bone', 'Parietal bone', 'Occipital bone', 'Temporal bone', 'Mandible', 'Zygomatic bone', 'Maxilla', 'Sphenoid', 'Hyoid', 'cartilage']
HEAD = ['Frontal region', 'Parietal region', 'Occipital region', 'Temporal region', 'Mastoid', 'Orbital region', 'Infra-orbital', 'Nasal region', 'Oral region', 'Mental region', 'Buccal', 'Zygomatic region', 'Parotideo', 'Submental', 'Submandibular', 'Auricular region']
HANDS = ['digits of hand', 'Dorsum of hand', 'Palm.', 'region of wrist', 'digits of foot', 'Dorsum of foot', 'Heel', 'Sole', 'Metatarsal region', 'arch of foot', 'border of foot', 'Hallucial', 'malleolus', 'region of ankle', 'retromalleolar']

def sort(kind, name):
    """What this part is: a muscle number, NONE, PALE, or nothing when the skin doesn't need it"""
    has = lambda words: any(w in name for w in words)
    if kind == 'skin':
        return PALE if has(HEAD + HANDS) else None
    if kind == 'bone':
        return PALE if has(BONES) else None
    if has(NOT):
        return None
    for group, words in GROUPS:
        if has(words):
            return MUSCLES.index(group)
    return PALE if has(TENDONS) else NONE if has(OTHERS) else None


def say(*a):
    print('LIN %5.1f s' % (time.time() - START), *a, flush=True)


# ---- 1. one closed skin around everything ----
def dots(v, t, gap):
    """Points all over the triangles, never further apart than `gap`"""
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    long = np.sqrt(np.maximum(np.maximum(((a - b) ** 2).sum(1), ((b - c) ** 2).sum(1)), ((c - a) ** 2).sum(1)))
    n = np.maximum(1, np.ceil(long / gap)).astype(int)
    out = [v]
    for k in np.unique(n):
        w = np.array([(i / k, j / k) for i in range(k + 1) for j in range(k + 1 - i)])
        at = n == k
        out.append((a[at][:, None] + w[None, :, :1] * (b - a)[at][:, None] + w[None, :, 1:] * (c - a)[at][:, None]).reshape(-1, 3))
    return np.concatenate(out)

def near(a, r):
    """Everything within r cells"""
    for i in range(r):
        b = a.copy()
        for ax in range(3):
            s = [slice(None)] * 3; e = [slice(None)] * 3
            s[ax], e[ax] = slice(1, None), slice(None, -1)
            src = b if i % 2 else a # alternates between diamond and cube steps, close enough to a ball
            up, down = src[tuple(s)].copy(), src[tuple(e)].copy()
            b[tuple(e)] |= up
            b[tuple(s)] |= down
        a = b
    return a

def outside(wall):
    """Pours in from the corners: everything that can be reached without crossing the wall"""
    out = np.zeros_like(wall)
    out[:, 0] = out[:, -1] = out[:, :, -1] = out[-1] = True
    out &= ~wall
    count = 0
    while out.sum() != count:
        count = out.sum()
        for ax in range(3):
            for flip in (False, True):
                w, o = np.moveaxis(wall, ax, 0), np.moveaxis(out, ax, 0)
                if flip: w, o = w[::-1], o[::-1]
                flow = np.zeros(w.shape[1:], bool)
                for i in range(len(w)):
                    flow = (flow | o[i]) & ~w[i]
                    o[i] = flow
    return out

def blur(a, sigma):
    r = int(3 * sigma) + 1
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    for ax in range(3):
        b = np.moveaxis(a, ax, 0)
        pad = np.concatenate([b[:1]] * r + [b] + [b[-1:]] * r)
        a = np.moveaxis(sum(w * pad[i:i + len(b)] for i, w in enumerate(k)), 0, ax).astype('f4')
    return a

def mesh_from(v, low):
    """Surface nets: turns a block of numbers into a mesh where they cross zero"""
    n = v.shape
    inside = v < 0
    corners = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    cut = lambda a, c: a[c[0]:n[0] - 1 + c[0], c[1]:n[1] - 1 + c[1], c[2]:n[2] - 1 + c[2]]
    count = sum(cut(inside, c).astype('i1') for c in corners)
    active = (count > 0) & (count < 8)
    cells = np.argwhere(active)
    at = lambda a, c: a[cells[:, 0] + c[0], cells[:, 1] + c[1], cells[:, 2] + c[2]]
    total, hits = np.zeros((len(cells), 3)), np.zeros(len(cells))
    for a in corners:
        for ax in range(3):
            if a[ax]: continue
            b = tuple(1 if i == ax else c for i, c in enumerate(a))
            va, vb = at(v, a), at(v, b)
            cross = (va < 0) != (vb < 0)
            t = np.where(cross, va / np.where(cross, va - vb, 1), 0)
            for i in range(3):
                total[:, i] += np.where(cross, a[i] + (t if i == ax else 0), 0)
            hits += cross
    ids = np.full(active.shape, -1)
    ids[active] = np.arange(len(cells))
    verts = np.array(low) + VOXEL * (cells + total / hits[:, None])
    faces = []
    for ax in range(3):
        u, w = (ax + 1) % 3, (ax + 2) % 3
        sl = lambda o: tuple(slice(o, n[ax] - 1 + o) if i == ax else slice(1, n[i] - 1) for i in range(3))
        a, b = inside[sl(0)], inside[sl(1)]
        for flip, where in ((False, a & ~b), (True, ~a & b)):
            c = np.argwhere(where)
            c[:, u] += 1; c[:, w] += 1
            def corner(du, dw):
                q = c.copy(); q[:, u] -= du; q[:, w] -= dw
                return ids[q[:, 0], q[:, 1], q[:, 2]]
            quad = np.stack([corner(1, 1), corner(0, 1), corner(0, 0), corner(1, 0)], 1)
            faces.append(quad[:, ::-1] if flip else quad)
    faces = np.concatenate(faces)
    return verts, faces[(faces >= 0).all(1)]

def ease(x, edges, rounds, by=0.5):
    """Evens a value out over the skin"""
    count = np.bincount(edges.ravel(), minlength=len(x)).astype(float).reshape(-1, *([1] * (x.ndim - 1)))
    for _ in range(rounds):
        s = np.zeros_like(x, float)
        for a, b in ((edges[:, 0], edges[:, 1]), (edges[:, 1], edges[:, 0])):
            if x.ndim == 1: s += np.bincount(a, x[b], len(x))
            else:
                for i in range(x.shape[1]): s[:, i] += np.bincount(a, x[b, i], len(x))
        x = (1 - by) * x + by * s / np.maximum(count, 1)
    return x

def normals(v, t):
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    n = np.stack([sum(np.bincount(t[:, k], f[:, i], len(v)) for k in range(3)) for i in range(3)], 1)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)

def step(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# The tendon sheet of the side muscles covers the abs, so it is cut away in front of them
SIDE_SHEETS = ('External abdominal oblique', 'Internal abdominal oblique', 'Transversus abdominis')
def beside(abs_, v, t):
    rows = np.arange(0.8, 1.35, 0.01)
    wide = np.array([abs_[np.abs(abs_[:, 2] - a) < 0.012, 0].max(initial=0) for a in rows])
    mid = v[t].mean(1)
    return (mid[:, 1] > 0) | (mid[:, 0] > np.interp(mid[:, 2], rows, wide) - 0.004)


def make_skin(path):
    data = np.load(path)
    parts, names = [], [] # (kind, what, verts, triangles, pale)
    for key in data.files:
        if key.endswith('|v'):
            kind, name, _ = key.split('|')
            what = sort(kind, name)
            if what is not None:
                names.append(name)
                parts.append((kind, what, data[key], data[f'{kind}|{name}|t'], data[f'{kind}|{name}|pale']))
    abs_ = np.concatenate([q[2] for q, n in zip(parts, names) if 'Rectus abdominis' in n])
    for i, name in enumerate(names):
        if any(w in name for w in SIDE_SHEETS):
            kind, what, v, t, pale = parts[i]
            keep = beside(abs_, v, t)
            parts[i] = (kind, what, v, t[keep], pale[keep])
    say(len(parts), 'parts')

    low = np.array([-0.03, -0.165, -0.0125])
    size = np.ceil((np.array([0.36, 0.165, 1.765]) - low) / VOXEL).astype(int)
    wall = np.zeros(size, bool)
    p = np.concatenate([dots(v, t, VOXEL * 0.8) for _, _, v, t, _ in parts])
    mirror = p[p[:, 0] < 0.04] * [-1, 1, 1] # so it also closes across the middle
    i = np.floor((np.concatenate([p, mirror]) - low) / VOXEL).astype(int)
    i = i[((i >= 0) & (i < size)).all(1)]
    wall[i[:, 0], i[:, 1], i[:, 2]] = True
    say('grid', wall.shape)
    # Gaps up to about a centimetre are closed. On the hands and between the toes only the smallest, so the fingers stay apart.
    out = outside(near(wall, 2))
    solid = ~near(out, 2)
    # Everything well under the surface is filled, so there are no caves inside the body
    # Not between the legs or beside the arms, where the gap is real.
    wide = near(outside(near(wall, 6)), 6)
    x, z = low[0] + VOXEL * np.arange(size[0]), low[2] + VOXEL * np.arange(size[2])
    inside = (x[:, None] < 0.125) & (z > 0.845)[None, :]
    solid |= ~near(wide, 4) & inside[:, None, :]
    solid |= ~near(wide, 2) & ((x[:, None] < 0.05) & (z > 1.4)[None, :])[:, None, :] # the throat
    top = np.searchsorted(z, 1.47)
    skull = wall[:, :, top:].copy()
    skull[:, :, 0] = True # closed at the neck
    skull = ~near(outside(near(skull, 14)), 14)
    say('poured')
    field = 0.5 - blur(solid.astype('f4'), 1.0)
    head = field.copy()
    head[:, :, top:] = 0.5 - blur(skull.astype('f4'), 5.0) # a plain head, without a face
    w = step(z, 1.5, 1.535)[None, None, :]
    field = field * (1 - w) + head * w
    field = np.maximum(field, (0.0035 - z)[None, None, :] / VOXEL) # flat under the feet
    v, quads = mesh_from(field, low + VOXEL / 2)
    say('mesh', len(v))

    # Back onto the real muscles, which are sharper than the grid
    verts = np.concatenate([q[2] for q in parts])
    start = np.cumsum([0] + [len(q[2]) for q in parts])
    tris = np.concatenate([q[3] + s for q, s in zip(parts, start)])
    part = np.concatenate([np.full(len(q[3]), k) for k, q in enumerate(parts)])
    pale = np.concatenate([q[4] for q in parts])
    tree = BVHTree.FromPolygons(verts.tolist(), tris.tolist(), all_triangles=True)
    hit = [tree.find_nearest(q, 0.012) for q in v.tolist()]
    say('matched')
    face = np.array([h[2] if h[2] is not None else -1 for h in hit])
    to = np.array([h[0][:] if h[0] is not None else q for h, q in zip(hit, v)])
    far = np.linalg.norm(to - v, axis=1)
    sharp = (1 - step(far, 0.002, 0.004)) * (1 - step(v[:, 2], 1.5, 1.535)) * (face >= 0)
    v = v + (to - v) * (0.9 * sharp)[:, None]

    what = np.array([q[1] for q in parts])
    # The lines run between muscles. Skin and bones are one plain area each.
    line = np.array([k if q[0] == 'muscle' and q[1] < PALE else -2 - ['skin', 'bone', 'muscle'].index(q[0]) for k, q in enumerate(parts)])
    owner = np.where(face >= 0, line[part[face]], -9)
    kind = np.where(face >= 0, np.where(pale[face] & (what[part[face]] < PALE), PALE, what[part[face]]), PALE)
    return v, quads, owner, kind


# ---- 2. thinner mesh for phones ----
def thin_out(v, quads, owner, kind):
    tri = np.concatenate([quads[:, [0, 1, 2]], quads[:, [0, 2, 3]]])
    edges = np.unique(np.sort(np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]]), 1), axis=0)
    v = ease(v, edges, 1, 0.35)

    # Small islands take over what is around them
    def vote(x):
        for _ in range(6):
            best, most = x.copy(), np.ones(len(x))
            for value in np.unique(x):
                n = sum(np.bincount(edges[:, a], x[edges[:, b]] == value, len(x)) for a, b in ((0, 1), (1, 0)))
                n = n + (x == value) * 1.5
                best, most = np.where(n > most, value, best), np.maximum(n, most)
            x = best
        return x
    owner, kind = vote(owner), vote(kind)
    # Even borders: every group is softened over the skin, and the strongest one wins
    best, most = kind.copy(), np.zeros(len(v))
    for k in np.unique(kind):
        f = ease((kind == k).astype(float), edges, 14)
        best, most = np.where(f > most, k, best), np.maximum(f, most)
    kind = best

    # How far each point is from the next muscle: 0 on the line, 1 from 9 mm on. Lines inside one group are fainter.
    def away(on, reach):
        tree = KDTree(len(on))
        for i in on: tree.insert(v[i], int(i))
        tree.balance()
        return np.clip(np.array([tree.find(q)[2] for q in v.tolist()]) / reach, 0, 1)
    a, b = edges[:, 0], edges[:, 1]
    side = lambda x, apart: np.unique(np.where(x[a] > x[b], a, b)[apart]) # one row of points, so the line is thin
    on = side(kind, kind[a] != kind[b])
    inner = side(owner, (owner[a] != owner[b]) & (kind[a] == kind[b]) & (kind[a] < PALE))
    # The lines themselves are pulled straight
    for row in (inner, on):
        is_on = np.zeros(len(v), bool); is_on[row] = True
        both = edges[is_on[a] & is_on[b]]
        count = np.maximum(np.bincount(both.ravel(), minlength=len(v)), 1)[:, None]
        for _ in range(4):
            mean = np.stack([np.bincount(both[:, 0], v[both[:, 1], i], len(v)) + np.bincount(both[:, 1], v[both[:, 0], i], len(v)) for i in range(3)], 1) / count
            v = np.where((is_on & (count[:, 0] > 1))[:, None], 0.5 * v + 0.5 * mean, v)
    depth = np.minimum(away(on, 0.009), 0.42 + 0.58 * away(inner, 0.006))
    say('lines')

    me = bpy.data.meshes.new('skin')
    me.from_pydata(v.tolist(), [], tri.tolist())
    ob = bpy.data.objects.new('skin', me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(1, 0, 0), clear_inner=True)
    # Loose bits inside the body
    left, pieces = set(bm.verts), []
    while left:
        todo, piece = [left.pop()], []
        while todo:
            q = todo.pop(); piece.append(q)
            for e in q.link_edges:
                o = e.other_vert(q)
                if o in left: left.discard(o); todo.append(o)
        pieces.append(piece)
    pieces.sort(key=len)
    bmesh.ops.delete(bm, geom=[q for piece in pieces[:-1] for q in piece], context='VERTS')
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()

    full = KDTree(len(v))
    for i, q in enumerate(v.tolist()): full.insert(q, i)
    full.balance()
    here = np.array([full.find(w.co)[1] for w in me.vertices])
    # Keep more points along the lines, on the hands and in the middle
    line = np.zeros(len(v)); line[inner] = 0.5; line[on] = 0.9
    keep = np.maximum(line[here], 0.72 * (depth[here] < 0.5))
    height = np.array([w.co.z for w in me.vertices]); out_x = np.array([w.co.x for w in me.vertices])
    fine = (height < 0.1) | ((height < 0.88) & (out_x > 0.215)) | (height > 1.5) # feet, hands and head
    keep = np.maximum(keep, 0.4 * fine)
    seam = np.array([abs(w.co.x) < 1e-4 for w in me.vertices])
    keep[seam] = 1
    groupie = ob.vertex_groups.new(name='keep')
    for level in np.unique(np.round(keep, 1)):
        groupie.add(np.flatnonzero(np.round(keep, 1) == level).tolist(), float(level), 'REPLACE')
    bpy.context.view_layer.objects.active = ob; ob.select_set(True)
    m = ob.modifiers.new('thin out', 'DECIMATE')
    m.ratio = POINTS / len(me.vertices); m.vertex_group = 'keep'; m.invert_vertex_group = True; m.vertex_group_factor = 1.0; m.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=m.name)
    out = np.array([w.co for w in me.vertices]); t = np.array([q.vertices[:] for q in me.polygons])
    here = np.array([full.find(q)[1] for q in out.tolist()])
    say('thinned to', len(out))
    return out, t, kind[here], depth[here]


def singles(path, v, edges, kind):
    """Which single muscle each point belongs to"""
    data = np.load(path)
    parts = [(key.split('|')[1], data[key], data[key[:-1] + 't']) for key in data.files if key.startswith('muscle|') and key.endswith('|v')]
    abs_ = np.concatenate([v for name, v, _ in parts if 'Rectus abdominis' in name])
    parts = [(name, v, t[beside(abs_, v, t)] if any(w in name for w in SIDE_SHEETS) else t) for name, v, t in parts]
    def closest(meshes, points):
        """The nearest mesh and how far away it is"""
        start = np.cumsum([0] + [len(q[1]) for q in meshes])
        tris = np.concatenate([q[2] + s for q, s in zip(meshes, start)])
        of = np.concatenate([np.full(len(q[2]), k) for k, q in enumerate(meshes)])
        tree = BVHTree.FromPolygons(np.concatenate([q[1] for q in meshes]).tolist(), tris.tolist(), all_triangles=True)
        hits = [tree.find_nearest(p) for p in points.tolist()]
        return of[[h[2] for h in hits]], np.array([h[3] for h in hits])
    number = lambda group, name: next((i for i, (g, words) in enumerate(SINGLE) if g == group and any(w in name for w in words)), NO_SINGLE)
    out = np.full(len(v), NO_SINGLE)
    for g, group in enumerate(MUSCLES):
        at = np.flatnonzero(kind == g)
        if group == 'hamstrings':
            out[at] = UPPER_HAMSTRINGS + (v[at, 2] < HALF_THIGH)
            continue
        meshes = [q for q in parts if sort('muscle', q[0]) == g]
        what = np.array([number(group, q[0]) for q in meshes])
        out[at] = what[closest(meshes, v[at])[0]]
        # Even borders, the same way as between the groups
        near = edges[(kind[edges] == g).all(1)]
        soft = [(k, ease((out == k).astype(float), near, 4)[at]) for k in np.unique(out[at])]
        out[at] = np.array([k for k, _ in soft])[np.argmax([f for _, f in soft], 0)]
    # The lower back lies under a sheet of tendon and the edge of the lats: two columns beside the spine, narrower towards the top
    wide = np.interp(v[:, 2], [0.93, 0.97, 1.03, 1.12, 1.24], [0.006, 0.034, 0.05, 0.042, 0.0])
    out[((kind == PALE) | (kind == MUSCLES.index('back'))) & (v[:, 1] > 0.02) & (v[:, 2] > 0.93) & (v[:, 0] < wide)] = LOWER_BACK
    say('single muscles', {i: int((out == i).sum()) for i in [*range(len(SINGLE)), NO_SINGLE]})
    return out


# ---- 3. a man and a woman, usual, heavy and thin ----
SHOULDER, ELBOW, WRIST = (np.array(p) for p in ((0.176, 0.024, 1.394), (0.222, 0.035, 1.1), (0.262, -0.015, 0.86)))

def along(p, a, b):
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return a + t[:, None] * (b - a)

def arm_of(v, edges):
    """1 on the arm, 0 on the body, soft around the shoulder"""
    q = np.where((v[:, 2] > ELBOW[2])[:, None], along(v, SHOULDER, ELBOW), along(v, ELBOW, WRIST + (WRIST - ELBOW) * 0.9))
    reach = np.linalg.norm((v - q)[:, :2], axis=1)
    edge = 0.152 + 0.035 * step(1.36 - v[:, 2], 0, 0.26) + 0.03 * step(1.1 - v[:, 2], 0, 0.3)
    arm = (v[:, 0] > edge) & (reach < 0.1) & (v[:, 2] > 0.6) & (v[:, 2] < 1.47)
    return ease(arm.astype(float), edges, 14)

def bump(v, at, r):
    return np.exp(-(((v - np.array(at)) / np.array(r)) ** 2).sum(1))

def woman(v, arm, t):
    z = v[:, 2]
    side = 1 - 0.1 * step(z, 1.12, 1.36) * (1 - step(z, 1.46, 1.52)) - 0.1 * np.exp(-((z - 1.1) / 0.075) ** 2) + 0.07 * np.exp(-((z - 0.88) / 0.1) ** 2)
    deep = 1 - 0.09 * step(z, 1.02, 1.3) * (1 - step(z, 1.46, 1.52)) - 0.05 * np.exp(-((z - 1.1) / 0.08) ** 2)
    out = v * np.stack([side, deep, np.ones_like(z)], 1)
    # Arms keep their length and come in with the shoulders
    q = np.where((z > ELBOW[2])[:, None], along(v, SHOULDER, ELBOW), along(v, ELBOW, WRIST))
    slim = q + (v - q) * [0.85, 0.85, 1] + [-0.0185, 0, 0]
    out = out + (slim - out) * arm[:, None]
    legs = (1 - step(z, 0.5, 0.8))
    middle = np.stack([np.where(z > 0.43, 0.084 + (z - 0.43) * 0.02, 0.078), np.where(z > 0.43, 0.012, 0.035), z], 1)
    out = out + ((middle + (out - middle) * [0.94, 0.94, 1]) - out) * (legs * (z > 0.09))[:, None]
    n = normals(out, t)
    front = np.clip(-n[:, 1], 0, 1)
    out[:, 1] -= 0.026 * bump(v, (0.078, -0.09, 1.255), (0.05, 0.1, 0.046)) * front # chest
    out += n * (0.007 * bump(v, (0.09, 0.07, 0.86), (0.08, 0.08, 0.09)))[:, None] # hips
    return out

def shapes(v, t, kind, arm, edges):
    """How far each point moves for the heaviest and the thinnest body"""
    z = v[:, 2]
    n = ease(normals(v, t), edges, 6)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    flat = ease(v, edges, 40, 0.6) - v # without the muscle lines
    hand = np.clip((0.9 - z) / 0.05, 0, 1) * arm
    foot = np.clip((0.1 - z) / 0.05, 0, 1)
    head = step(z, 1.5, 1.6)
    body = 0.022 + 0.03 * np.exp(-((z - 1.02) / 0.13) ** 2) + 0.014 * np.exp(-((z - 0.86) / 0.12) ** 2) + 0.01 * np.exp(-((z - 1.27) / 0.07) ** 2)
    leg = 0.012 + 0.024 * step(z, 0.42, 0.75)
    fat = np.where(z > 0.82, body, leg + (body - leg) * step(z, 0.7, 0.82))
    fat = fat * (1 - arm) + (0.013 + 0.008 * step(z, 1.05, 1.3)) * arm
    fat = fat * (1 - head) + 0.009 * head
    fat = ease(fat * (1 - 0.8 * np.maximum(hand, foot)), edges, 25)
    heavy = flat * (0.85 * (1 - np.maximum(hand, foot)) * (1 - 0.7 * head))[:, None] + n * fat[:, None]
    belly = bump(v, (0, -0.1, 1.03), (0.13, 0.12, 0.13)) * (1 - arm)
    heavy[:, 1] -= 0.075 * belly
    heavy[:, 2] -= 0.014 * belly
    heavy[:, 0] += 0.014 * bump(v, (0.14, 0, 1.04), (0.06, 0.16, 0.16)) * (1 - arm)
    # Arms and legs move out, so they don't sink into a wider body
    heavy[:, 0] += arm * (0.03 + 0.032 * step(1.4 - z, 0, 0.3))
    heavy[:, 0] += (1 - arm) * (1 - step(z, 0.72, 0.92)) * step(v[:, 0], 0, 0.05) * 0.026
    slim = np.where(kind < NONE, 0.0095, 0.0065) * (1 - 0.7 * np.maximum(np.maximum(hand, foot), head))
    light = -n * ease(slim, edges, 10)[:, None]
    middle = v[:, 0] < 1e-3
    out = []
    for x, rounds in ((heavy, 8), (light, 3)):
        x = ease(x, edges, rounds)
        x[middle, 0] = 0
        x[:, 0] = np.maximum(x[:, 0], -v[:, 0] * 0.98) # never past the middle
        x[:, 2] = np.maximum(x[:, 2], -v[:, 2])
        out.append(x)
    return out


def in_blender(name, v, t, heavy, light, kind, depth):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], t.tolist())
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    ob.shape_key_add(name='Usual')
    for key, x in (('Heavy', heavy), ('Thin', light)):
        ob.shape_key_add(name=key).data.foreach_set('co', (v + x).ravel())
    paint = me.color_attributes.new('muscle', 'FLOAT_COLOR', 'POINT')
    paint.data.foreach_set('color', np.column_stack([kind / PALE, depth, kind < NONE, np.ones(len(v))]).ravel().astype(float))
    ob.modifiers.new('other half', 'MIRROR').use_clip = True
    ob.location.x = 1.1 * (name == 'female')


def main(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    kept = path + '.skin.npz' # the slow part, kept next to the parts so the shapes can be tuned quickly
    if '--again' in sys.argv and os.path.exists(kept):
        v, t, kind, depth = (np.load(kept)[k] for k in ('v', 't', 'kind', 'depth'))
    else:
        v, t, kind, depth = thin_out(*make_skin(path))
        np.savez(kept, v=v, t=t, kind=kind, depth=depth)
    v = v.copy()
    v[np.abs(v[:, 0]) < 1e-3, 0] = 0
    edges = np.unique(np.sort(np.concatenate([t[:, [0, 1]], t[:, [1, 2]], t[:, [2, 0]]]), 1), axis=0)
    arm = arm_of(v, edges)
    single = singles(path, v, edges, kind)
    small = lambda a: np.round(a * 10000).astype('<i2').tobytes()
    for name, points in (('male', v), ('female', woman(v, arm, t))):
        points[v[:, 0] == 0, 0] = 0
        heavy, light = shapes(points, t, kind, arm, edges)
        # Counts, then points, heavy, thin (tenths of a millimetre), muscle, depth, triangles, single muscle
        data = struct.pack('<II', len(v), len(t)) + small(points) + small(heavy) + small(light) + kind.astype('u1').tobytes() + np.round(depth * 255).astype('u1').tobytes() + t.astype('<u2').tobytes() + single.astype('u1').tobytes()
        data += b'\0' * (len(data) % 2)
        with open(os.path.join(HERE, '..', 'public', f'body-{name}.bin'), 'wb') as file:
            file.write(data)
        in_blender(name, points, t, heavy, light, kind, depth)
        say(f'{name}: {len(v)} points, {len(t)} triangles, {len(data) // 1024} KB; per muscle', {m: int((kind == i).sum()) for i, m in enumerate(MUSCLES + ['none', 'pale'])})

main(sys.argv[sys.argv.index('--') + 1])
skin = bpy.data.objects.get('skin')
if skin:
    bpy.data.objects.remove(skin)
bpy.context.preferences.filepaths.save_version = 0
# Blender remembers the last folder you opened. That holds your name, so it is cleared before saving
for screen in bpy.data.screens:
    for space in (s for area in screen.areas for s in area.spaces if s.type == 'FILE_BROWSER' and s.params):
        space.params.directory = b'/' + b' ' * 200 # long enough to write over the old text
        space.params.directory = b'/'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'lin-body.blend'), compress=True)
