"""Turn a MuJoCo (MJCF) robot model into a URDF + raw GLB meshes for the viewer.

The site viewer reads URDF (urdf-loader). The models from MuJoCo Menagerie and Open Duck Mini are MJCF,
so this script loads the MJCF with the `mujoco` Python package and writes:

  <out>/<name>.urdf          links, joints, axes and limits
  <out>/meshes/<link>.glb    one mesh file per link: all visual geoms of that link,
                             in the link frame, one primitive per color

MuJoCo compiles the model first, so mesh scale, defaults and classes are already applied.
Only visual geoms are used: mesh geoms in groups 0 to 2, the groups MuJoCo shows by default. A body without its own joint is
merged into its parent link, the way MuJoCo treats a welded body. Free joints are dropped:
every robot here has a fixed base.

Run tools/compress-glb.mjs on <out>/meshes afterwards to weld, simplify and compress.

Usage:
  pip install mujoco
  python3 mjcf_to_urdf.py MODEL.xml OUT_DIR NAME [--mount-rpy R P Y] [--mimic CHILD=PARENT[:MULT[:OFFSET]] ...]
                          [--joint-order JOINT ...] [--fix-joint JOINT ...] [--weld-joint JOINT ...]
                          [--keep-prefix]

--mimic makes CHILD follow PARENT: child = MULT * parent + OFFSET (default 1 and 0). Use it for
a gripper whose second finger mirrors the first, or a linkage that MuJoCo closes with an equality.
--fix-joint keeps a joint at 0 (for example a spring that only moves under load).
--hide-body leaves out the meshes of a body (for example a push rod on a ball joint, which a URDF
cannot move). Use tools/fit_mimic.py to find MULT and OFFSET for a linkage.
--weld-joint drops a joint and joins its body to the parent link (for a small part on joints with no
range, like a rubber fingertip). --keep-prefix keeps a name prefix such as "left/" (written "left_"),
for a model with two copies of the same arm. When the model has more than one robot body on the
world (two arms on a table), a "mount" link holds them all.
"""
import argparse
import json
import math
import os
import struct

import mujoco
import numpy as np

HINGE, SLIDE = int(mujoco.mjtJoint.mjJNT_HINGE), int(mujoco.mjtJoint.mjJNT_SLIDE)
GEOM_MESH = int(mujoco.mjtGeom.mjGEOM_MESH)


def rpy_from_matrix(r):
    """URDF rpy (fixed X, then Y, then Z): R = Rz(yaw) Ry(pitch) Rx(roll)."""
    cp = math.hypot(r[0, 0], r[1, 0])
    pitch = math.atan2(-r[2, 0], cp)
    if cp > 1e-9:
        roll = math.atan2(r[2, 1], r[2, 2])
        yaw = math.atan2(r[1, 0], r[0, 0])
    else:  # gimbal lock: put everything into yaw
        roll = 0.0
        yaw = math.atan2(-r[0, 1], r[1, 1])
    return roll, pitch, yaw


def matrix_from_rpy(roll, pitch, yaw):
    cr, sr = math.cos(roll), math.sin(roll)
    cp, sp = math.cos(pitch), math.sin(pitch)
    cy, sy = math.cos(yaw), math.sin(yaw)
    rx = np.array([[1, 0, 0], [0, cr, -sr], [0, sr, cr]])
    ry = np.array([[cp, 0, sp], [0, 1, 0], [-sp, 0, cp]])
    rz = np.array([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]])
    return rz @ ry @ rx


def texture_tint(m, mat):
    """The average color of a material's texture (MuJoCo multiplies it with the material color).
    The web viewer draws one flat color per part, so a texture becomes its average color."""
    ids = np.atleast_1d(m.mat_texid[mat])
    # Newer MuJoCo keeps one texture per role (color, normal map, ...); only the color one tints.
    t = int(ids[int(mujoco.mjtTextureRole.mjTEXROLE_RGB)]) if len(ids) > 1 else int(ids[0])
    if t < 0 or int(m.tex_type[t]) != int(mujoco.mjtTexture.mjTEXTURE_2D):
        return np.ones(4)
    n = m.tex_width[t] * m.tex_height[t] * m.tex_nchannel[t]
    px = m.tex_data[m.tex_adr[t]:m.tex_adr[t] + n].reshape(-1, m.tex_nchannel[t])
    rgb = px[:, :3].mean(axis=0) / 255.0
    return np.array([*rgb, 1.0])


def fmt(v):
    s = f'{v:.6f}'.rstrip('0').rstrip('.')
    return '0' if s in ('-0', '') else s


def srgb_to_linear(c):
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def write_glb(path, prims):
    """prims: list of (positions float32 (n,3), indices uint32 (m,), rgba). Minimal glTF 2.0 binary."""
    bin_chunks, views, accessors, materials, primitives = [], [], [], [], []
    offset = 0

    def add_view(data, target):
        nonlocal offset
        raw = data.tobytes()
        pad = (-len(raw)) % 4
        bin_chunks.append(raw + b'\0' * pad)
        views.append({'buffer': 0, 'byteOffset': offset, 'byteLength': len(raw), 'target': target})
        offset += len(raw) + pad
        return len(views) - 1

    for pos, idx, rgba in prims:
        pv = add_view(pos.astype('<f4'), 34962)
        accessors.append({'bufferView': pv, 'componentType': 5126, 'count': len(pos), 'type': 'VEC3',
                          'min': pos.min(0).tolist(), 'max': pos.max(0).tolist()})
        pa = len(accessors) - 1
        iv = add_view(idx.astype('<u4'), 34963)
        accessors.append({'bufferView': iv, 'componentType': 5125, 'count': len(idx), 'type': 'SCALAR'})
        ia = len(accessors) - 1
        # glTF colors are linear; MJCF rgba values are treated as sRGB, like URDF colors in the viewer.
        materials.append({'pbrMetallicRoughness': {
            'baseColorFactor': [srgb_to_linear(float(c)) for c in rgba[:3]] + [float(rgba[3])],
            'metallicFactor': 0.05, 'roughnessFactor': 0.55}})
        primitives.append({'attributes': {'POSITION': pa}, 'indices': ia, 'material': len(materials) - 1})

    gltf = {'asset': {'version': '2.0', 'generator': 'lab/tools/mjcf_to_urdf.py'},
            'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
            'meshes': [{'primitives': primitives}], 'materials': materials,
            'buffers': [{'byteLength': offset}], 'bufferViews': views, 'accessors': accessors}
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((-len(js)) % 4)
    binary = b''.join(bin_chunks)
    total = 12 + 8 + len(js) + 8 + len(binary)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js)
        f.write(struct.pack('<II', len(binary), 0x004E4942) + binary)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('model')
    ap.add_argument('out')
    ap.add_argument('name')
    ap.add_argument('--mount-rpy', nargs=3, type=float, default=None,
                    help='turn the whole model by these angles (radians, URDF rpy, applied in the world frame)')
    ap.add_argument('--mimic', nargs='*', default=[], help='CHILD=PARENT[:MULT[:OFFSET]] joint pairs')
    ap.add_argument('--hide-body', nargs='*', default=[],
                    help='bodies whose meshes are left out (for example a push rod that a URDF cannot move)')
    ap.add_argument('--fix-joint', nargs='*', default=[], help='joints to keep at 0 (written as fixed joints)')
    ap.add_argument('--weld-joint', nargs='*', default=[],
                    help='joints to drop: their body is joined to its parent link at joint value 0 '
                         '(for a body with more than one small joint, such as a rubber fingertip)')
    ap.add_argument('--keep-prefix', action='store_true',
                    help='keep a name\'s namespace, writing "left/joint" as "left_joint" '
                         '(for models with two copies of the same arm)')
    ap.add_argument('--source', default='', help='text for the header comment')
    ap.add_argument('--joint-order', nargs='*', default=[],
                    help='joints to write first, in this order (the viewer numbers sliders in file order)')
    a = ap.parse_args()

    m = mujoco.MjModel.from_xml_path(a.model)
    d = mujoco.MjData(m)
    d.qpos[:] = m.qpos0
    # Build the links at joint value 0, so a URDF joint value is the same number as in MuJoCo.
    # (A joint with a `ref` in the MJCF is drawn at its ref angle in the file, not at 0.)
    for j in range(m.njnt):
        if int(m.jnt_type[j]) in (HINGE, SLIDE):
            d.qpos[m.jnt_qposadr[j]] = 0
    mujoco.mj_kinematics(m, d)
    # Some models put a namespace in front of names ("wx250s/base_link"). URDF names are also file
    # names here, so keep only the part after the last "/", and check that names stay unique.
    if a.keep_prefix:
        name = lambda kind, i: (mujoco.mj_id2name(m, kind, i) or '').replace('/', '_')
    else:
        name = lambda kind, i: (mujoco.mj_id2name(m, kind, i) or '').rsplit('/', 1)[-1]
    BODY, JOINT, KEY = (int(mujoco.mjtObj.mjOBJ_BODY), int(mujoco.mjtObj.mjOBJ_JOINT),
                        int(mujoco.mjtObj.mjOBJ_KEY))
    bodies = {name(BODY, i) for i in range(m.nbody)}
    assert not set(a.hide_body) - bodies, f'unknown body in --hide-body: {sorted(set(a.hide_body) - bodies)}'
    for kind, count in ((BODY, m.nbody), (JOINT, m.njnt)):
        names = [name(kind, i) for i in range(count) if mujoco.mj_id2name(m, kind, i)]
        assert len(names) == len(set(names)), 'two bodies or joints get the same name without their prefix'

    # ---------- links ----------
    welded = set(a.weld_joint)
    unknown = welded - {name(JOINT, j) for j in range(m.njnt)}
    assert not unknown, f'unknown joint in --weld-joint: {sorted(unknown)}'
    owner, joint_of = {}, {}
    roots = []
    for b in range(1, m.nbody):
        js = [j for j in range(m.body_jntadr[b], m.body_jntadr[b] + m.body_jntnum[b])
              if int(m.jnt_type[j]) in (HINGE, SLIDE) and name(JOINT, j) not in welded]
        assert len(js) <= 1, f'body {name(BODY, b)} has {len(js)} joints'
        if m.body_parentid[b] == 0 and m.body_geomnum[b] == 0 and not js and \
                not any(m.body_parentid[c] == b for c in range(1, m.nbody)):
            continue  # an empty marker body on the world (Apollo's "world_link"), not part of the robot
        if m.body_parentid[b] == 0:
            # The root link has no joint above it in the URDF, so a joint here would be lost.
            assert not js, f'root body {name(BODY, b)} has a hinge or slide joint'
            owner[b] = b
            roots.append(b)
        elif js:
            owner[b] = b
            joint_of[b] = js[0]
        else:
            owner[b] = owner[m.body_parentid[b]]
    assert roots, 'no root body'
    links = [b for b in range(1, m.nbody) if owner.get(b) == b]

    frame = {}
    for b in links:
        p = d.xanchor[joint_of[b]].copy() if b in joint_of else d.xpos[b].copy()
        frame[b] = (p, d.xmat[b].reshape(3, 3).copy())

    # ---------- meshes ----------
    os.makedirs(os.path.join(a.out, 'meshes'), exist_ok=True)
    per_link = {b: {} for b in links}
    tri_total = 0
    for g in range(m.ngeom):
        # Visual geoms: meshes in the groups MuJoCo shows by default (0, 1, 2).
        # Collision shapes sit in group 3 in these models.
        if int(m.geom_type[g]) != GEOM_MESH or m.geom_group[g] > 2:
            continue
        mid = m.geom_dataid[g]
        va, vn = m.mesh_vertadr[mid], m.mesh_vertnum[mid]
        fa, fn = m.mesh_faceadr[mid], m.mesh_facenum[mid]
        verts = m.mesh_vert[va:va + vn].astype(np.float64)
        faces = m.mesh_face[fa:fa + fn].astype(np.uint32)
        R = d.geom_xmat[g].reshape(3, 3)
        world = verts @ R.T + d.geom_xpos[g]
        if m.geom_bodyid[g] == 0:
            continue  # mesh on the world body (scene), not part of the robot
        if name(BODY, m.geom_bodyid[g]) in a.hide_body:
            continue
        L = owner[m.geom_bodyid[g]]
        lp, lr = frame[L]
        local = (world - lp) @ lr
        # MuJoCo uses the geom's own rgba when it is set (not the default grey), else the material's.
        own = not np.allclose(m.geom_rgba[g], (0.5, 0.5, 0.5, 1))
        rgba = m.mat_rgba[m.geom_matid[g]] if m.geom_matid[g] >= 0 and not own else m.geom_rgba[g]
        if m.geom_matid[g] >= 0 and not own:
            rgba = rgba * texture_tint(m, m.geom_matid[g])
        if rgba[3] <= 0:
            continue
        key = tuple(np.round(rgba, 4))
        bucket = per_link[L].setdefault(key, ([], [], 0))
        bucket[0].append(local)
        bucket[1].append(faces + bucket[2])
        per_link[L][key] = (bucket[0], bucket[1], bucket[2] + len(local))
        tri_total += fn

    has_mesh = set()
    for b in links:
        if not per_link[b]:
            continue
        prims = [(np.concatenate(v[0]).astype(np.float32), np.concatenate(v[1]).ravel(), np.array(k))
                 for k, v in per_link[b].items()]
        write_glb(os.path.join(a.out, 'meshes', f'{name(BODY, b)}.glb'), prims)
        has_mesh.add(b)

    # ---------- URDF ----------
    mimic = {}
    for pair in a.mimic:
        child, rest = pair.split('=')
        parts = rest.split(':')
        mimic[child] = (parts[0], float(parts[1]) if len(parts) > 1 else 1.0, float(parts[2]) if len(parts) > 2 else 0.0)
    fixed = set(a.fix_joint)
    known = {name(JOINT, j) for j in range(m.njnt)}
    unknown = [n for n in list(mimic) + [v[0] for v in mimic.values()] + list(fixed) if n not in known]
    assert not unknown, f'unknown joint in --mimic or --fix-joint: {unknown}'
    jid = {name(JOINT, j): j for j in range(m.njnt)}

    def joint_range(j):
        if m.jnt_limited[j]:
            return tuple(float(v) for v in m.jnt_range[j])
        # A URDF slider needs limits. One full turn for a hinge; a slide joint must have a range.
        assert int(m.jnt_type[j]) == HINGE, f'slide joint {name(JOINT, j)} has no range'
        return -math.pi, math.pi

    both = [n for n in list(mimic) + [v[0] for v in mimic.values()] if n in fixed]
    assert not both, f'a joint cannot be fixed and also lead or follow a mimic: {both}'
    out = ['<?xml version="1.0"?>',
           f'<!-- Generated by tools/mjcf_to_urdf.py from {a.source or os.path.basename(a.model)}. -->',
           '<!-- Joint names, axes and limits are taken unchanged from the MJCF. -->',
           f'<robot name="{a.name}">']
    # The URDF root link sits at the origin with no rotation. Keep the MJCF root body's
    # orientation (and the optional extra turn) with a fixed "mount" link above it.
    # A model with more than one root body (ALOHA's two arms) gets a "mount" link that holds each of
    # them where it sits in the MJCF.
    turn = matrix_from_rpy(*(a.mount_rpy or (0, 0, 0)))
    if len(roots) == 1:
        root_rot = turn @ frame[roots[0]][1]
        mount = not np.allclose(root_rot, np.eye(3), atol=1e-9)
        placed = [(roots[0], np.zeros(3), root_rot)]
    else:
        mount = True
        placed = [(r, turn @ frame[r][0], turn @ frame[r][1]) for r in roots]
    if mount:
        out.append('  <link name="mount"/>')
    for b in links:
        n = name(BODY, b)
        if b in has_mesh:
            out += [f'  <link name="{n}">', '    <visual>', '      <origin xyz="0 0 0" rpy="0 0 0"/>',
                    f'      <geometry><mesh filename="meshes/{n}.glb"/></geometry>', '    </visual>', '  </link>']
        else:
            out.append(f'  <link name="{n}"/>')
    if mount:
        for i, (r, xyz, rot) in enumerate(placed):
            jn = 'mount_joint' if len(placed) == 1 else f'mount_joint_{name(BODY, r)}'
            out += [f'  <joint name="{jn}" type="fixed">', '    <parent link="mount"/>',
                    f'    <child link="{name(BODY, r)}"/>',
                    '    <origin xyz="{}" rpy="{}"/>'.format(' '.join(fmt(v) for v in xyz),
                                                         ' '.join(fmt(v) for v in rpy_from_matrix(rot))),
                    '  </joint>']
    first = {n: i for i, n in enumerate(a.joint_order)}
    assert all(mujoco.mj_name2id(m, JOINT, n) >= 0 for n in first), 'unknown joint in --joint-order'
    ordered = sorted((b for b in links if b in joint_of), key=lambda b: first.get(name(JOINT, joint_of[b]), len(first)))
    for b in ordered:
        j = joint_of[b]
        P = owner[m.body_parentid[b]]
        pp, pr = frame[P]
        cp, cr = frame[b]
        xyz = pr.T @ (cp - pp)
        rpy = rpy_from_matrix(pr.T @ cr)
        assert np.allclose(matrix_from_rpy(*rpy), pr.T @ cr, atol=1e-6)
        axis = cr.T @ d.xaxis[j]
        axis /= np.linalg.norm(axis)
        jt = 'revolute' if int(m.jnt_type[j]) == HINGE else 'prismatic'
        lo, hi = joint_range(j)
        jn = name(JOINT, j)
        if jn in mimic:
            # A follower goes wherever its leader puts it. The viewer clamps every joint to its limits,
            # so widen the follower's limits to cover the leader's whole range: a fitted linkage can
            # reach a little past the follower's own range at the ends.
            leader, mult, off = mimic[jn]
            ends = [mult * v + off for v in joint_range(jid[leader])]
            lo, hi = min(lo, *ends), max(hi, *ends)
        if jn in fixed:
            out += [f'  <joint name="{jn}" type="fixed">', f'    <parent link="{name(BODY, P)}"/>',
                    f'    <child link="{name(BODY, b)}"/>',
                    '    <origin xyz="{}" rpy="{}"/>'.format(' '.join(fmt(v) for v in xyz), ' '.join(fmt(v) for v in rpy)),
                    '  </joint>']
            continue
        out += [f'  <joint name="{jn}" type="{jt}">', f'    <parent link="{name(BODY, P)}"/>',
                f'    <child link="{name(BODY, b)}"/>',
                '    <origin xyz="{}" rpy="{}"/>'.format(' '.join(fmt(v) for v in xyz), ' '.join(fmt(v) for v in rpy)),
                '    <axis xyz="{}"/>'.format(' '.join(fmt(v) for v in axis)),
                f'    <limit lower="{fmt(lo)}" upper="{fmt(hi)}" effort="0" velocity="0"/>']
        if jn in mimic:
            leader, mult, off = mimic[jn]
            out.append(f'    <mimic joint="{leader}" multiplier="{fmt(mult)}" offset="{fmt(off)}"/>')
        out.append('  </joint>')
    out.append('</robot>')
    with open(os.path.join(a.out, f'{a.name}.urdf'), 'w') as f:
        f.write('\n'.join(out) + '\n')

    njoints = len(joint_of) - len(mimic) - len(fixed)
    print(f'{a.name}: {len(links)} links, {njoints} movable joints, {len(has_mesh)} mesh files, {tri_total} triangles')
    # Keyframes, for presets: joint name -> value
    for k in range(m.nkey):
        vals = {name(JOINT, j): round(float(m.key_qpos[k][m.jnt_qposadr[j]]), 5)
                for j in range(m.njnt) if int(m.jnt_type[j]) in (HINGE, SLIDE) and name(JOINT, j) not in welded}
        print('  key', name(KEY, k), json.dumps(vals))


if __name__ == '__main__':
    main()
