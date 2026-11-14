# Z-Anatomy(CC BY-SA 4.0, BodyParts3D 기반) 근육계·골격계 FBX → 앱용 스킨 메시(body.raw.glb) + 표(body.meta.json)
# 실행: blender -b --python tools/model/build_body.py -- <raw 폴더> <출력 폴더> [밀도 배율]
# 하는 일: 겉에서 보이는 근육·뼈만 고름 → 면 수 줄임 → 근육 갈래마다 구역 번호(UV) → 관절 위치 계산 → 스킨 가중치 → GLB
import bpy, sys, re, json, os
import numpy as np
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
RAW, OUT = argv[0], argv[1]
DENSITY = float(argv[2]) if len(argv) > 2 else 1.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(RAW, 'MuscularSystem100.fbx'))
musc = set(o.name for o in bpy.data.objects)
bpy.ops.import_scene.fbx(filepath=os.path.join(RAW, 'SkeletalSystem100.fbx'))


def ancestors(o):
    out = []
    p = o.parent
    while p:
        out.append(p.name)
        p = p.parent
    return ' > '.join(out)


DROP_M = re.compile(
    r'bursa|fascia(?!e latae)|sheath|septum|Cross Section|retinaculum|aryten|cricothyroid|pharyn|palato|glossus|Stylo|tarsus|'
    r'Diaphragm|Innermost intercostal|Internal intercostal|Transversus|Coccygeus|coccygeus|Pubo-analis|anal sphincter|Tendinous arch|'
    r'Levatores|Rotatores|Interspinales|intertransversarii|Multifidus colli|Multifidus thoracis|Longus c|capitis muscle|'
    r'Platysma|Common tendinous ring|Trochlea|palpebrae|Superior oblique muscle|Inferior oblique muscle|'
    r'(Inferior|Superior|Medial|Lateral) rectus muscle|pterygoid|Iliopectineal arch|Semispinalis|Spinalis colli|Thyrohyoid|Sternothyroid|'
    r'Geniohyoid|transverse met|Serratus posterior', re.I)
DROP_B = re.compile(
    r'Arytenoid|Corniculate|Cricoid|Thyroid|Hyoid|Incus|Malleus|Stapes|Sinus|Ethmoid|Vomer|Palatine|Lacrimal|concha|Sphenoid|'
    r'nasal septal|alar cartilage|Sesamoid', re.I)
SUPERFICIAL = re.compile(
    r'pectoralis major|deltoid|biceps brachii|triceps|trapezius|Latissimus|Rectus abdominis|External abdominal|Serratus anterior|'
    r'Gluteus maximus|Gluteus medius|Rectus femoris|Vastus lateralis|Vastus medialis|biceps femoris|Semitendinosus|Semimembranosus|'
    r'gastrocnemius|Soleus|Tibialis anterior|Brachioradialis|Brachialis|Sartorius|Gracilis|Adductor (longus|magnus)|Sternocleido|'
    r'Infraspinatus|Teres|Rhomboid|Iliotibial|Tensor fasciae|Extensor carpi|Flexor carpi|Extensor digitorum|Palmaris|pronator teres|'
    r'Fibularis longus|Calcaneal|Linea alba|Frontalis|Orbicularis|masseter|Zygomaticus|Temporalis', re.I)
BONE_FINE = re.compile(r'Mandible|Frontal|Maxilla|Zygomatic|Nasal bone|Parietal|Occipital|Temporal bone|Patella|sternum|Xiphoid|phalanx|metacarpal|metatarsal|Clavicle', re.I)

kept = []  # (obj, kind)
for o in list(bpy.data.objects):
    if o.type != 'MESH' or len(o.data.polygons) == 0:
        continue
    mats = [m.name for m in o.data.materials if m]
    n = o.name
    if n in musc:
        if DROP_M.search(n) or not any(m.split('.')[0] not in ('Bursa', 'Fascia', 'Articular capsule') for m in mats):
            continue
        kept.append((o, 'muscle'))
    else:
        if re.search(r'\.(e|o)\d?(l|r)$|\.(i|j)$', n) or not any(re.match(r'Bone|Cartilage|Teeth', m) for m in mats) or DROP_B.search(n):
            continue
        kept.append((o, 'teeth' if any(m.startswith('Teeth') for m in mats) else 'bone'))

info = {}
for o, kind in kept:
    info[o.name] = {'kind': kind, 'anc': ancestors(o)}
for o, kind in kept:
    mw = o.matrix_world.copy()
    o.parent = None
    o.data = o.data.copy()
    o.data.transform(mw)
    o.matrix_world = Matrix.Identity(4)
for o in list(bpy.data.objects):
    if o.name not in info:
        bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.update()


def base_of(n):
    b = re.sub(r'\.(l|r)$', '', n)
    return b.replace('(', '').replace(')', '').strip()


def slug(b):
    return re.sub(r'[^a-z0-9]+', '_', b.lower()).strip('_')


def verts_np(o):
    a = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3).astype(np.float64)


# ───────── 관절 위치 (Blender 좌표: Z 위, 사람은 -Y 를 봄, +X 가 왼쪽) ─────────
def V(name):
    return verts_np(bpy.data.objects[name])


def slab(v, axis, lo=None, hi=None):
    m = np.ones(len(v), bool)
    if lo is not None:
        m &= v[:, axis] >= lo
    if hi is not None:
        m &= v[:, axis] <= hi
    return v[m]


J = {}
lsign = 1.0 if V('Femur.l')[:, 0].mean() > 0 else -1.0
print('LEFT_X_SIGN', lsign, 'TOE_Y', float(V('Distal phalanx of first finger of foot.l')[:, 1].mean()), 'HEEL_Y', float(V('Calcaneus.l')[:, 1].mean()))
SIDES = (('L', '.l', lsign), ('R', '.r', -lsign))
for S, suf, sg in SIDES:
    fem = V('Femur' + suf)
    zmax = fem[:, 2].max()
    top = slab(fem, 2, lo=zmax - 0.05)
    med = top[(top[:, 0] * sg) < np.median(top[:, 0] * sg)]
    J['hip' + S] = med.mean(0)
    tib = V('Tibia' + suf)
    tz = tib[:, 2].max()
    k = slab(tib, 2, lo=tz - 0.012).mean(0)
    k[2] = tz + 0.018
    J['knee' + S] = k
    tal = V('Talus' + suf)
    a = tal.mean(0)
    a[2] = tal[:, 2].max() - 0.012
    J['ankle' + S] = a
    heads = []
    for nm in ('First', 'Second', 'Third', 'Fourth', 'Fifth'):
        m = V(f'{nm} metatarsal bone{suf}')
        y0 = m[:, 1].min()
        heads.append(slab(m, 1, hi=y0 + 0.012).mean(0))
    J['toe' + S] = np.mean(heads, 0)
    hum = V('Humerus' + suf)
    hz = hum[:, 2].max()
    top = slab(hum, 2, lo=hz - 0.042)
    med = top[(top[:, 0] * sg) < np.median(top[:, 0] * sg)]
    J['shoulder' + S] = med.mean(0)
    J['elbow' + S] = slab(hum, 2, hi=hum[:, 2].min() + 0.016).mean(0)
    J['wrist' + S] = np.mean([V('Lunate bone' + suf).mean(0), V('Scaphoid bone' + suf).mean(0), V('Capitate bone' + suf).mean(0)], 0)
    mc, pp, tips = [], [], []
    for nm in ('Second', 'Third', 'Fourth', 'Fifth'):
        m = V(f'{nm} metacarpal bone{suf}')
        far = np.linalg.norm(m - J['wrist' + S], axis=1)
        mc.append(m[far > far.max() - 0.012].mean(0))
        p = V(f'Proximal phalanx of {nm.lower()} finger of hand{suf}')
        d = np.linalg.norm(p - J['wrist' + S], axis=1)
        pp.append(p[d > d.max() - 0.009].mean(0))
        t = V(f'Distal phalanx of {nm.lower()} finger of hand{suf}')
        d = np.linalg.norm(t - J['wrist' + S], axis=1)
        tips.append(t[d.argmax()])
    J['mcp' + S] = np.mean(mc, 0)
    J['mcpA' + S] = mc[0]
    J['mcpB' + S] = mc[3]
    J['pip' + S] = np.mean(pp, 0)
    J['tip' + S] = np.mean(tips, 0)
    cl = V('Clavicle' + suf)
    ax = np.abs(cl[:, 0])
    J['sc' + S] = cl[ax < ax.min() + 0.015].mean(0)
    J['acromion' + S] = cl[ax > ax.max() - 0.015].mean(0)
    cal = V('Calcaneus' + suf)
    J['heel' + S] = np.array([cal[:, 0].mean(), cal[:, 1].max(), cal[:, 2].min()])
    bt = V('Distal phalanx of first finger of foot' + suf)
    J['toetip' + S] = np.array([bt[:, 0].mean(), bt[:, 1].min(), bt[:, 2].min()])
    pat = V('Patella' + suf)
    J['patella' + S] = pat.mean(0)
    J['olecranon' + S] = slab(V('Ulna' + suf), 2, lo=V('Ulna' + suf)[:, 2].max() - 0.01).mean(0)


def vc(n):
    return V(n).mean(0)


mid = lambda a, b: (a + b) / 2
J['pelvis'] = mid(J['hipL'], J['hipR']) + np.array([0, 0.01, 0.03])
J['spine1'] = mid(vc('Vertebra L4'), vc('Vertebra L5'))
J['spine2'] = mid(vc('Vertebra T12'), vc('Vertebra L1'))
J['chest'] = mid(vc('Vertebra T7'), vc('Vertebra T8'))
J['neck'] = mid(vc('Vertebra C7'), vc('Vertebra T1'))
J['head'] = vc('Atlas (C1)') + np.array([0, -0.01, 0.01])
for k in ('pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head'):
    J[k][0] = 0.0
allv = np.concatenate([verts_np(o) for o, _ in kept])
J['top'] = np.array([0, 0, allv[:, 2].max()])
J['floor'] = np.array([0, 0, allv[:, 2].min()])
print('JOINTS', {k: [round(float(x), 3) for x in v] for k, v in J.items()})

# ───────── 겉면 기준점(기구가 닿는 자리·바닥 닿는 자리). 값: (뼈 이름, 좌표) ─────────
PROBES = {}


def box(xr, zr):
    m = (allv[:, 0] >= xr[0]) & (allv[:, 0] <= xr[1]) & (allv[:, 2] >= zr[0]) & (allv[:, 2] <= zr[1])
    return allv[m]


def put(name, bone, xr, zr, back, z=None):
    b = box(xr, zr)
    y = b[:, 1].max() if back else b[:, 1].min()
    PROBES[name] = (bone, np.array([(xr[0] + xr[1]) / 2, y, (zr[0] + zr[1]) / 2 if z is None else z]))


cz, pz, nz, hz_ = J['chest'][2], J['pelvis'][2], J['neck'][2], J['head'][2]
put('chestFront', 'chest', (-0.03, 0.03), (cz - 0.03, cz + 0.03), False)
put('belly', 'spine1', (-0.03, 0.03), (J['spine1'][2] - 0.03, J['spine1'][2] + 0.03), False)
put('backLow', 'pelvis', (-0.08, 0.08), (pz - 0.06, pz + 0.04), True)
put('headBack', 'head', (-0.05, 0.05), (hz_ + 0.05, hz_ + 0.12), True)
for S, suf, sg in SIDES:
    r = lambda a, b: tuple(sorted((a * sg, b * sg)))
    put('backUpper' + S, 'chest', r(0.05, 0.13), (cz - 0.02, cz + 0.12), True)
    put('glute' + S, 'pelvis', r(0.03, 0.13), (pz - 0.12, pz - 0.02), True)
    put('trap' + S, 'chest', r(0.03, 0.08), (nz - 0.045, nz - 0.005), True)
    put('rack' + S, 'clav' + S, r(0.09, 0.15), (J['shoulder' + S][2] - 0.035, J['shoulder' + S][2] + 0.005), False)
    put('crease' + S, 'pelvis', r(0.04, 0.12), (J['hip' + S][2] + 0.0, J['hip' + S][2] + 0.04), False)
    hb = V('Hip bone' + suf)
    PROBES['seat' + S] = ('pelvis', hb[hb[:, 2].argmin()])
    w_, m_, p_ = J['wrist' + S], J['mcp' + S], J['pip' + S]
    c = (w_ + m_) / 2
    near = allv[np.linalg.norm(allv[:, [0, 2]] - c[[0, 2]], axis=1) < 0.02]
    PROBES['palm' + S] = ('hand' + S, np.array([c[0], near[:, 1].min(), c[2]]))
    g = m_ + (p_ - m_) * 0.15
    near = allv[np.linalg.norm(allv[:, [0, 2]] - g[[0, 2]], axis=1) < 0.015]
    PROBES['grip' + S] = ('hand' + S, np.array([g[0], near[:, 1].min() - 0.013, g[2]]))
    PROBES['kneeFront' + S] = ('kneeH' + S, np.array([J['patella' + S][0], V('Patella' + suf)[:, 1].min(), J['patella' + S][2]]))
    PROBES['shoulderTip' + S] = ('clav' + S, np.array([allv[:, 0].max() * 0 + (box(r(0.1, 0.3), (J['shoulder' + S][2] - 0.03, J['shoulder' + S][2] + 0.03))[:, 0] * sg).max() * sg, J['shoulder' + S][1], J['shoulder' + S][2]]))
    PROBES['troch' + S] = ('thigh' + S, np.array([(box(r(0.05, 0.2), (J['hip' + S][2] - 0.06, J['hip' + S][2]))[:, 0] * sg).max() * sg, J['hip' + S][1], J['hip' + S][2] - 0.03]))


# ───────── 분류 ─────────
def cls_of(n, kind, anc):
    b = base_of(n)
    if kind != 'muscle':
        if re.search(r'Femur|Tibia|Fibula|Patella|Calcaneus|Talus|Cuboid|cuneiform|Navicular|metatarsal|of foot', b):
            return 'legbone'
        if re.search(r'Humerus|Radius|Ulna|Capitate|Hamate|Lunate|Pisiform|Scaphoid|Trapezium|Trapezoid|Triquetrum|metacarpal|of hand', b):
            return 'armbone'
        if re.search(r'Clavicle|Scapula', b):
            return 'girdlebone'
        if re.search(r'Hip bone|Sacrum|Coccyx', b):
            return 'pelvisbone'
        if re.search(r'rib|Vertebra|sternum|Xiphoid|Atlas|Axis|Costal', b):
            return 'axial'
        return 'head'
    if re.search(r'pectoralis major|Latissimus', b):
        return 'torsoarm'
    if re.search(r'trapezius|Rhomboid|Levator scapulae|Subclavius', b):
        return 'girdlemix'
    if re.search(r'Serratus anterior|Pectoralis minor|Omohyoid', b):
        return 'axial'
    if re.search(r'Supraspinatus|Infraspinatus|Teres|Subscapularis', b):
        return 'girdle'
    if 'upper limb' in anc:
        return 'arm'
    if 'lower limb' in anc or re.search(r'Psoas|Iliacus|Piriformis|Obturator|gemellus|Quadratus femoris|Inguinal', b):
        return 'leg'
    if re.search(r'of head|Cranial|Facial|Masticatory|Epicranius', anc):
        return 'head'
    return 'axial'


# ───────── 면 수 줄이기 ─────────
def area_of(me):
    a = np.empty(len(me.polygons), dtype=np.float32)
    me.polygons.foreach_get('area', a)
    return float(a.sum())


tot0 = tot1 = 0
for o, kind in kept:
    me = o.data
    b = base_of(o.name)
    ar = area_of(me)
    if kind == 'muscle':
        dens = 52000 if SUPERFICIAL.search(b) else 20000
        if re.search(r'Iliotibial|Epicranial|Temporoparietalis|External intercostal', b):
            dens = 9000
    elif kind == 'teeth':
        dens = 30000
    else:
        dens = 26000 if BONE_FINE.search(b) else 7000
    lt = np.empty(len(me.polygons), dtype=np.int32)
    me.polygons.foreach_get('loop_total', lt)
    tri = int((lt - 2).sum())
    tot0 += tri
    target = max(40 if kind != 'muscle' else 90, int(ar * dens * DENSITY))
    if tri > target:
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = target / tri
        m.use_collapse_triangulate = True
    else:
        o.modifiers.new('t', 'TRIANGULATE')
dg = bpy.context.evaluated_depsgraph_get()
news = [(o, bpy.data.meshes.new_from_object(o.evaluated_get(dg))) for o, _ in kept]
for o, new in news:
    o.modifiers.clear()
    o.data = new
    tot1 += len(new.polygons)
print('FACES', tot0, '->', tot1)

# ───────── 구역 번호 ─────────
regions = {}


def region_id(key, side, kind, name):
    k = (key, side)
    if k not in regions:
        regions[k] = {'i': len(regions), 'key': key, 'side': side, 'kind': kind, 'name': name}
    return regions[k]['i']


TEX_W = 512
objs = []
for o, kind in kept:
    b = base_of(o.name)
    v = verts_np(o)
    cx = float(v[:, 0].mean()) * lsign
    side = 'L' if o.name.endswith('.l') else 'R' if o.name.endswith('.r') else ('C' if abs(cx) < 0.02 else ('L' if cx > 0 else 'R'))
    if kind == 'muscle':
        rid = region_id(slug(b), side, 'muscle', b)
    elif kind == 'teeth':
        rid = region_id('teeth', 'C', 'teeth', 'Teeth')
    else:
        rid = region_id('bone', 'C', 'bone', 'Bone')
    me = o.data
    while len(me.uv_layers) > 1:
        me.uv_layers.remove(me.uv_layers[-1])
    uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name='UVMap')
    matn = [m.name if m else '' for m in me.materials] or ['']
    if kind == 'bone':
        hard = [bool(re.match(r'Cartilage', x)) for x in matn]
    else:
        hard = [bool(re.match(r'Tendon|Ligament|Cartilage|Teeth-roots|Suture', x)) for x in matn]
    npoly = len(me.polygons)
    mi = np.empty(npoly, dtype=np.int32)
    me.polygons.foreach_get('material_index', mi)
    lt = np.empty(npoly, dtype=np.int32)
    me.polygons.foreach_get('loop_total', lt)
    flag = np.array(hard)[np.clip(mi, 0, len(hard) - 1)]
    vv = np.repeat(np.where(flag, 0.75, 0.25), lt)
    uvs = np.empty(len(me.loops) * 2, dtype=np.float32)
    uvs[0::2] = (rid + 0.5) / TEX_W
    uvs[1::2] = vv
    uv.data.foreach_set('uv', uvs)
    me.materials.clear()
    me.polygons.foreach_set('use_smooth', [True] * npoly)
    objs.append((o, kind, cls_of(o.name, kind, info[o.name]['anc']), side))
print('REGIONS', len(regions))

# ───────── 뼈대와 가중치 ─────────
BONES = ['pelvis', 'spine1', 'spine2', 'chest', 'neck', 'head']
for S in 'LR':
    BONES += [x + S for x in ('clav', 'shoulderH', 'uarmA', 'uarmM', 'uarmB', 'elbowH', 'farmA', 'farmB', 'farmC', 'farmD', 'hand', 'fing1', 'fing2',
                              'hipH', 'thigh', 'kneeH', 'shin', 'foot', 'toes')]
BI = {b: i for i, b in enumerate(BONES)}
HEAD = {'clav': 'sc', 'shoulderH': 'shoulder', 'uarmA': 'shoulder', 'uarmM': 'shoulder', 'uarmB': 'shoulder', 'elbowH': 'elbow', 'farmA': 'elbow', 'farmB': 'elbow',
        'farmC': 'elbow', 'farmD': 'elbow', 'hand': 'wrist', 'fing1': 'mcp', 'fing2': 'pip', 'hipH': 'hip', 'thigh': 'hip', 'kneeH': 'knee', 'shin': 'knee', 'foot': 'ankle', 'toes': 'toe'}


def head_of(b):
    return J[HEAD[b[:-1]] + b[-1]] if b[:-1] in HEAD else J[b]


def sstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hat3(s, w):
    """관절 구간 [-w, w]: (몸쪽, 반쪽 뼈, 먼쪽) 가중치"""
    t = np.clip(s / w, -1, 1)
    prox = np.clip(-t, 0, 1)
    dist = np.clip(t, 0, 1)
    prox = prox * prox * (3 - 2 * prox)
    dist = dist * dist * (3 - 2 * dist)
    return prox, 1 - prox - dist, dist


ZJ = [(J['spine1'][2], 0.05), (J['spine2'][2], 0.05), (J['chest'][2], 0.055), (J['neck'][2], 0.035), (J['head'][2], 0.028)]


def axial(v):
    W = np.zeros((len(v), len(BONES)))
    rem = np.ones(len(v))
    for i, (z, w) in enumerate(ZJ):
        t = sstep(z - w, z + w, v[:, 2])
        W[:, i] = rem * (1 - t)
        rem = rem * t
    W[:, 5] = rem
    return W


def unit(a):
    return a / np.linalg.norm(a)


def weights_for(v, cls, S, name):
    n = len(v)
    W = np.zeros((n, len(BONES)))
    b = base_of(name)
    if cls == 'head':
        W[:, BI['head']] = 1
        return W
    if cls == 'axial':
        return axial(v)
    if cls == 'pelvisbone':
        W[:, BI['pelvis']] = 1
        return W
    if cls == 'girdlebone':
        W[:, BI['clav' + S]] = 1
        return W
    if cls in ('leg', 'legbone'):
        hip, knee, ankle, toe = J['hip' + S], J['knee' + S], J['ankle' + S], J['toe' + S]
        if cls == 'legbone':
            if re.search(r'Femur', b):
                W[:, BI['thigh' + S]] = 1
            elif re.search(r'Tibia|Fibula', b):
                W[:, BI['shin' + S]] = 1
            elif re.search(r'Patella', b):
                W[:, BI['kneeH' + S]] = 1
            elif re.search(r'phalanx', b):
                W[:, BI['toes' + S]] = 1
            else:
                W[:, BI['foot' + S]] = 1
            return W
        p, hh, d = hat3(hip[2] - v[:, 2] - 0.01, 0.085)
        if re.search(r'Psoas|Iliacus', b):
            p, hh, d = hat3(hip[2] - v[:, 2] - 0.03, 0.07)
        kp, kh, kd = hat3(knee[2] - v[:, 2], 0.06)
        a = sstep(-0.03, 0.03, ankle[2] - v[:, 2])
        t = sstep(-0.012, 0.012, toe[1] - v[:, 1]) * sstep(0.0, 0.02, ankle[2] - v[:, 2])
        W[:, BI['hipH' + S]] = hh
        W[:, BI['thigh' + S]] = d * kp
        W[:, BI['kneeH' + S]] = d * kh
        W[:, BI['shin' + S]] = d * kd * (1 - a)
        W[:, BI['foot' + S]] = d * kd * a * (1 - t)
        W[:, BI['toes' + S]] = d * kd * a * t
        W += axial(v) * p[:, None]
        return W
    # 팔
    sh, el, wr, mcp, pip = J['shoulder' + S], J['elbow' + S], J['wrist' + S], J['mcp' + S], J['pip' + S]
    U = unit(el - sh)
    F = unit(wr - el)
    H = unit(mcp - wr)
    Lu = np.linalg.norm(el - sh)
    Lf = np.linalg.norm(wr - el)
    if cls == 'armbone':
        if re.search(r'Humerus', b):
            W[:, BI['uarmB' + S]] = 1
            return W
        if re.search(r'Radius|Ulna', b):
            q = np.clip(((v - el) @ F) / Lf, 0, 1) * 3
            for i, nm in enumerate(('farmA', 'farmB', 'farmC', 'farmD')):
                W[:, BI[nm + S]] = np.clip(1 - np.abs(q - i), 0, 1)
            return W
        if re.search(r'phalanx', b) and not re.search(r'first finger', b):
            W[:, BI[('fing1' if 'Proximal' in b else 'fing2') + S]] = 1
            return W
        W[:, BI['hand' + S]] = 1
        return W
    if cls == 'girdlemix':
        g = sstep(0.045, 0.15, np.abs(v[:, 0]))
        W[:, BI['clav' + S]] = g
        W += axial(v) * (1 - g)[:, None]
        return W
    rel = v - sh
    s_sh = rel @ U
    dax = np.linalg.norm(rel - np.outer(np.clip(s_sh, 0, Lu), U), axis=1)
    sp, shh, sd = hat3(s_sh - 0.005, 0.06)
    if cls in ('torsoarm', 'girdle'):
        r = sstep(0.085, 0.05, dax)
        sd = sd * r
        shh = shh * r
        sp = 1 - sd - shh
    s_el = (v - el) @ F
    ep, eh, ed = hat3(s_el, 0.05)
    w_ = sstep(-0.022, 0.022, (v - wr) @ H)
    thumb = bool(re.search(r'pollicis|first finger', b))
    Hm = unit(pip - mcp)
    m1 = np.zeros(n) if thumb else sstep(-0.008, 0.01, (v - mcp) @ Hm) * w_
    m2 = np.zeros(n) if thumb else sstep(-0.008, 0.008, (v - pip) @ unit(J['tip' + S] - pip)) * m1
    qu = np.clip(s_sh / Lu, 0, 1) * 2
    up = sd * ep
    W[:, BI['shoulderH' + S]] = shh
    for i, nm in enumerate(('uarmA', 'uarmM', 'uarmB')):
        W[:, BI[nm + S]] = up * np.clip(1 - np.abs(qu - i), 0, 1)
    W[:, BI['elbowH' + S]] = sd * eh
    fore = sd * ed * (1 - w_)
    qf = np.clip(s_el / Lf, 0, 1) * 3
    for i, nm in enumerate(('farmA', 'farmB', 'farmC', 'farmD')):
        W[:, BI[nm + S]] = fore * np.clip(1 - np.abs(qf - i), 0, 1)
    hd = sd * ed * w_
    W[:, BI['hand' + S]] = hd * (1 - m1)
    W[:, BI['fing1' + S]] = hd * m1 * (1 - m2)
    W[:, BI['fing2' + S]] = hd * m2
    if cls == 'torsoarm':
        W += axial(v) * sp[:, None]
    else:
        W[:, BI['clav' + S]] += sp
    return W


arm = bpy.data.armatures.new('rig')
rig = bpy.data.objects.new('rig', arm)
bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for bname in BONES:
    eb = arm.edit_bones.new(bname)
    h = head_of(bname)
    eb.head = Vector(h.tolist())
    eb.tail = Vector((h + np.array([0, 0, 0.04])).tolist())
bpy.ops.object.mode_set(mode='OBJECT')

report = []
for o, kind, cls, side in objs:
    v = verts_np(o)
    S = side if side in 'LR' else 'L'
    W = weights_for(v, cls, S, o.name)
    idx = np.argsort(-W, axis=1)[:, :4]
    top = np.take_along_axis(W, idx, axis=1)
    top[top < 0.02] = 0
    s = top.sum(1, keepdims=True)
    s[s == 0] = 1
    top = top / s
    groups = {}
    for c in range(4):
        for bi in np.unique(idx[:, c]):
            sel = np.nonzero((idx[:, c] == bi) & (top[:, c] > 0))[0]
            if len(sel) == 0:
                continue
            g = groups.get(bi)
            if g is None:
                g = o.vertex_groups.new(name=BONES[bi])
                groups[bi] = g
            for vi, w in zip(sel.tolist(), top[sel, c].tolist()):
                g.add([vi], w, 'REPLACE')
    report.append((o.name, kind, cls, side, len(o.data.polygons)))

bpy.ops.object.select_all(action='DESELECT')
for o, *_ in objs:
    o.select_set(True)
bpy.context.view_layer.objects.active = objs[0][0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active
body.name = 'body'
body.data.name = 'body'
m = body.modifiers.new('rig', 'ARMATURE')
m.object = rig
body.parent = rig
print('BODY', len(body.data.vertices), len(body.data.polygons))

os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'body.raw.glb'), export_format='GLB', export_skins=True, export_animations=False,
                          export_materials='NONE', export_texcoords=True, export_normals=True, export_yup=True, export_apply=False,
                          export_all_influences=False, export_def_bones=False)
conv = lambda p: [round(float(p[0] * lsign), 5), round(float(p[2]), 5), round(float(-p[1]), 5)]  # glTF: Y 위, +Z 앞, +X 왼쪽
json.dump({
    'texWidth': TEX_W,
    'bones': BONES,
    'joints': {k: conv(v) for k, v in J.items()},
    'probes': {k: {'bone': b, 'p': conv(v)} for k, (b, v) in PROBES.items()},
    'regions': sorted(regions.values(), key=lambda r: r['i']),
    'license': 'Z-Anatomy (CC BY-SA 4.0), BodyParts3D (c) The Database Center for Life Science',
}, open(os.path.join(OUT, 'body.meta.json'), 'w', encoding='utf-8'), ensure_ascii=False)
with open(os.path.join(OUT, 'report.tsv'), 'w', encoding='utf-8') as fh:
    for r in report:
        fh.write('\t'.join(map(str, r)) + '\n')
print('DONE')
