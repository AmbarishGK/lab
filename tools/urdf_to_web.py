"""Turn a URDF robot (STL, COLLADA or GLB meshes) into a URDF + raw GLB meshes for the viewer.

Used for the Unitree models from unitreerobotics/unitree_ros, which come as URDF, not MJCF, and for
the mobile robots (the short URDF files in tools/amr/, see build-amr-robots.sh).
It writes the same kind of files as mjcf_to_urdf.py:

  <out>/<name>.urdf          links, joints, axes and limits (no collision, no inertia)
  <out>/meshes/<link>.glb    one mesh file per link: all visual meshes of that link,
                             in the link frame, one primitive per color

Colors: when a visual mesh is .stl and a .dae file with the same name sits next to it, the .dae is
used instead, because it keeps the colors of each part (the .stl has one color per link).
The .dae is read with a small built-in reader (node transforms, units, triangles and polylists).
Its size is checked against the .stl; if they do not match, the .stl is used.
Pure black parts are made dark gray so their shape is still visible.
A <box>, <cylinder> or <sphere> in the URDF is turned into triangles too.

Run tools/compress-glb.mjs on <out>/meshes afterwards to weld, simplify and compress.

Usage:
  python3 urdf_to_web.py ROBOT.urdf OUT_DIR NAME [--source TEXT] [--no-dae] [--package-dir DIR] [--mesh-base DIR]
                      [--mount-rpy R P Y] [--drop-link LINK ...] [--recolor "R G B A=R G B A" ...]
                      [--fix-joint JOINT ...] [--mimic JOINT=LEADER ...]

Mesh paths are read relative to the URDF's folder. A `package://NAME/` prefix is dropped first.
With --package-dir, `package://NAME/rest` is read as DIR/rest instead (for repos whose URDF
sits in a subfolder, or whose package name is the mesh folder). With --mesh-base, plain relative
paths are read from DIR instead of the URDF's folder. With --mount-rpy, a fixed `mount` link is added
above the root link and turned by these angles (radians), so a hand can face the default camera.
With --drop-link, the named links and the joints that hold them are left out. With --recolor, a
mesh color from the URDF is swapped for another one. With --fix-joint, the named joints are written
as fixed joints. With --drop-piece, a loose scrap in a mesh is left out. With --mimic JOINT=LEADER, JOINT copies LEADER.
"""
import argparse
import json
import math
import os
import re
import struct
import xml.etree.ElementTree as ET

import numpy as np

from mjcf_to_urdf import fmt, matrix_from_rpy, write_glb

# Parts darker than this (pure black in the source) are drawn in this dark gray, so their shape shows.
BLACK = (0.13, 0.13, 0.14)


def read_stl(path):
    """Return the triangles of an STL file (ASCII or binary) as an (n, 3, 3) array."""
    data = open(path, 'rb').read()
    if data[:5].lower() == b'solid' and b'facet' in data[:400]:
        v = np.array(re.findall(rb'vertex\s+(\S+)\s+(\S+)\s+(\S+)', data), float)
        return v.reshape(-1, 3, 3)
    n = struct.unpack('<I', data[80:84])[0]
    rec = np.frombuffer(data[84:84 + n * 50], dtype=np.dtype([('n', '<3f4'), ('v', '<9f4'), ('a', '<u2')]))
    return rec['v'].reshape(-1, 3, 3).astype(float)


def _axis_angle(axis, deg):
    """4x4 rotation matrix for `deg` degrees around `axis` (the COLLADA <rotate> element)."""
    x, y, z = np.asarray(axis, float) / np.linalg.norm(axis)
    a = math.radians(deg)
    c, s = math.cos(a), math.sin(a)
    m = np.eye(4)
    m[:3, :3] = [[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                 [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                 [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]]
    return m


def read_dae(path):
    """Return a list of (triangles (n,3,3), rgba) from a COLLADA file, in meters."""
    root = ET.parse(path).getroot()
    ns = root.tag[:root.tag.index('}') + 1]  # the XML namespace, e.g. '{http://www.collada.org/...}'
    unit = root.find(f'{ns}asset/{ns}unit')
    scale = float(unit.get('meter')) if unit is not None and unit.get('meter') else 1.0
    # Colors: effect id -> diffuse RGBA, then material id -> that color.
    effects = {}
    for e in root.iter(f'{ns}effect'):
        c = e.find(f'.//{ns}diffuse/{ns}color')
        effects[e.get('id')] = [float(x) for x in c.text.split()] if c is not None else [0.7, 0.7, 0.7, 1]
    materials = {m.get('id'): effects.get(m.find(f'{ns}instance_effect').get('url')[1:], [0.7, 0.7, 0.7, 1])
                 for m in root.iter(f'{ns}material')}
    geoms = {g.get('id'): g for g in root.iter(f'{ns}geometry')}
    out = []

    # A node's own transform: its translate, rotate, scale and matrix elements, in order.

    def node_matrix(node):
        m = np.eye(4)
        for c in node:
            tag = c.tag[len(ns):]
            v = [float(x) for x in (c.text or '').split()]
            if tag == 'translate':
                t = np.eye(4)
                t[:3, 3] = v
                m = m @ t
            elif tag == 'rotate':
                m = m @ _axis_angle(v[:3], v[3])
            elif tag == 'scale':
                m = m @ np.diag(v + [1])
            elif tag == 'matrix':
                m = m @ np.array(v).reshape(4, 4)
        return m

    # Go down the scene tree, carrying the transform, and collect the triangles of every mesh.
    def walk(node, parent):
        m = parent @ node_matrix(node)
        for ig in node.findall(f'{ns}instance_geometry'):
            bound = {im.get('symbol'): materials.get(im.get('target')[1:], [0.7, 0.7, 0.7, 1])
                     for im in ig.iter(f'{ns}instance_material')}
            mesh = geoms[ig.get('url')[1:]].find(f'{ns}mesh')
            sources = {}
            for s in mesh.findall(f'{ns}source'):
                stride = int(s.find(f'.//{ns}accessor').get('stride'))
                sources[s.get('id')] = np.array((s.find(f'{ns}float_array').text or '').split(), float).reshape(-1, stride)
            pos_src = mesh.find(f'{ns}vertices/{ns}input[@semantic="POSITION"]').get('source')[1:]
            # Each <triangles> or <polylist> holds indices into the position list.
            for prim in mesh:
                kind = prim.tag[len(ns):]
                if kind not in ('triangles', 'polylist'):
                    continue
                if kind == 'polylist':
                    vc = prim.find(f'{ns}vcount')
                    if vc is not None and set(vc.text.split()) - {'3'}:
                        raise ValueError(f'{path}: polygons with more than 3 corners')
                inputs = prim.findall(f'{ns}input')
                stride = max(int(i.get('offset')) for i in inputs) + 1
                off = next(int(i.get('offset')) for i in inputs if i.get('semantic') == 'VERTEX')
                idx = np.array(prim.find(f'{ns}p').text.split(), int).reshape(-1, stride)[:, off]
                p = sources[pos_src][idx][:, :3]
                p = (np.c_[p, np.ones(len(p))] @ m.T)[:, :3] * scale
                out.append((p.reshape(-1, 3, 3), bound.get(prim.get('material'), [0.7, 0.7, 0.7, 1])))
        for child in node.findall(f'{ns}node'):
            walk(child, m)

    for node in root.find(f'.//{ns}visual_scene').findall(f'{ns}node'):
        walk(node, np.eye(4))
    return out


def read_glb(path):
    """Return a list of (triangles (n,3,3), rgba) from a plain GLB file: no compression, no textures, no animation."""
    data = open(path, 'rb').read()
    n = struct.unpack('<I', data[12:16])[0]
    doc, blob = json.loads(data[20:20 + n]), data[28 + n:]
    kinds = {5121: '<u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}

    def numbers(index, per):
        acc = doc['accessors'][index]
        view = doc['bufferViews'][acc['bufferView']]
        if view.get('byteStride', per * 4) != per * 4:
            raise ValueError(f'{path}: mixed vertex data is not supported')
        start = view.get('byteOffset', 0) + acc.get('byteOffset', 0)
        return np.frombuffer(blob, kinds[acc['componentType']], acc['count'] * per, start).reshape(-1, per)

    out = []

    def walk(index, parent):
        node = doc['nodes'][index]
        if 'matrix' in node:
            m = parent @ np.array(node['matrix'], float).reshape(4, 4).T  # a glTF matrix is listed by column
        elif 'rotation' in node or 'scale' in node:
            raise ValueError(f'{path}: turned or scaled nodes are not supported')
        else:
            m = parent.copy()
            m[:3, 3] += parent[:3, :3] @ np.array(node.get('translation', [0, 0, 0]), float)
        for prim in doc['meshes'][node['mesh']]['primitives'] if 'mesh' in node else []:
            p = numbers(prim['attributes']['POSITION'], 3).astype(float)[numbers(prim['indices'], 1)[:, 0]]
            color = doc['materials'][prim['material']]['pbrMetallicRoughness']['baseColorFactor']
            # glTF colors are linear, URDF colors are not (write_glb turns them back).
            rgba = [linear_to_srgb(c) for c in color[:3]] + [color[3]]
            out.append(((p @ m[:3, :3].T + m[:3, 3]).reshape(-1, 3, 3), rgba))
        for child in node.get('children', []):
            walk(child, m)

    for root in doc['scenes'][doc.get('scene', 0)]['nodes']:
        walk(root, np.eye(4))
    return out


def linear_to_srgb(c):
    """The other way round from srgb_to_linear."""
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def shape_triangles(shape):
    """Triangles (n,3,3) of a URDF <box>, <cylinder> (along z) or <sphere>, around its middle."""
    if shape.tag == 'box':
        x, y, z = (float(v) / 2 for v in shape.get('size').split())
        rings = [[(x, y, -z), (-x, y, -z), (-x, -y, -z), (x, -y, -z)], [(x, y, z), (-x, y, z), (-x, -y, z), (x, -y, z)]]
    else:
        r, sides = float(shape.get('radius')), 48 if shape.tag == 'cylinder' else 24
        if shape.tag == 'cylinder':
            h = float(shape.get('length')) / 2
            levels = [(r, -h), (r, h)]
        else:  # a sphere: rings from the bottom to the top
            levels = [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(-math.pi / 2, math.pi / 2, 13)]
        rings = [[(c * math.cos(2 * math.pi * k / sides), c * math.sin(2 * math.pi * k / sides), h) for k in range(sides)]
                 for c, h in levels]
    out, n = [], len(rings[0])
    for low, high in zip(rings, rings[1:]):
        for k in range(n):
            a, b, c, d = low[k], low[(k + 1) % n], high[(k + 1) % n], high[k]
            out += [(a, b, c), (a, c, d)]
    for ring, up in ((rings[0], False), (rings[-1], True)):  # close the bottom and the top
        out += [(ring[0], ring[k], ring[k + 1]) if up else (ring[0], ring[k + 1], ring[k]) for k in range(1, n - 1)]
    return np.array(out, float)


def mesh_parts(path, rgba, use_dae):
    """Triangles and colors for one visual mesh file."""
    stem, ext = os.path.splitext(path)
    if ext.lower() == '.glb':
        return read_glb(path), 'glb'
    dae = stem + '.dae'
    if ext.lower() == '.dae' or (use_dae and os.path.exists(dae)):
        parts = read_dae(dae)
        if ext.lower() == '.dae':
            return parts, 'dae'
        stl = read_stl(path).reshape(-1, 3)
        pts = np.concatenate([t for t, _ in parts]).reshape(-1, 3)
        if np.abs(stl.min(0) - pts.min(0)).max() < 0.012 and np.abs(stl.max(0) - pts.max(0)).max() < 0.012:
            return parts, 'dae'
        print(f'  {os.path.basename(dae)}: size does not match the .stl, using the .stl')
    return [(read_stl(path), rgba)], 'stl'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('urdf')
    ap.add_argument('out')
    ap.add_argument('name')
    ap.add_argument('--source', default='')
    ap.add_argument('--no-dae', action='store_true', help='always use the .stl files')
    ap.add_argument('--package-dir', default=None, help='folder that package:// paths point into')
    ap.add_argument('--mesh-base', default=None, help='folder that plain relative mesh paths start from')
    ap.add_argument('--mount-rpy', nargs=3, type=float, default=None, help='turn the model with a fixed mount link')
    ap.add_argument('--drop-link', nargs='+', default=[], help='leave out these links (and the joints that hold them)')
    ap.add_argument('--recolor', nargs='+', default=[], metavar='FROM=TO',
                    help='change a mesh color, e.g. "1 0 0 1=0.3 0.3 0.3 1"')
    ap.add_argument('--drop-piece', nargs='+', default=[], metavar='LINK=X,Y,Z,R',
                    help='leave out the triangles of LINK that are within R meters of this point (in the link frame)')
    ap.add_argument('--fix-joint', nargs='+', default=[], help='make these joints fixed (held at 0)')
    ap.add_argument('--mimic', nargs='+', default=[], metavar='JOINT=LEADER',
                    help='make JOINT copy LEADER (multiplier 1), e.g. for the second finger of a gripper')
    ap.add_argument('--limit', nargs='+', default=[], metavar='JOINT=LOW,HIGH',
                    help='other joint limits (radians), for a file that gives none or gives numbers that are not real')
    a = ap.parse_args()

    # ---------- read the source URDF and the options ----------
    base = a.mesh_base or os.path.dirname(os.path.abspath(a.urdf))
    robot = ET.parse(a.urdf).getroot()
    colors = {}  # named <material> colors defined at the top of the URDF
    for mat in robot.findall('material'):
        c = mat.find('color')
        if c is not None:
            colors[mat.get('name')] = [float(x) for x in c.get('rgba').split()]
    recolor = {}  # --recolor: source RGBA (rounded) -> new RGBA
    for pair in a.recolor:
        src, dst = pair.split('=')
        recolor[tuple(round(float(x), 4) for x in src.split())] = [float(x) for x in dst.split()]
    pieces = {}  # --drop-piece: link -> [(point, radius)]
    for text in a.drop_piece:
        lname, numbers = text.split('=')
        *point, radius = (float(x) for x in numbers.split(','))
        pieces.setdefault(lname, []).append((point, radius))
    drop = set(a.drop_link)
    fix = set(a.fix_joint)
    mimic = dict(pair.split('=') for pair in a.mimic)
    limits = {name: [float(x) for x in pair.split(',')] for name, pair in (text.split('=') for text in a.limit)}
    os.makedirs(os.path.join(a.out, 'meshes'), exist_ok=True)

    # ---------- links: one GLB mesh file per link ----------
    lines = ['<?xml version="1.0"?>',
             f'<!-- Made by lab/tools/urdf_to_web.py from {a.source or os.path.basename(a.urdf)}. -->',
             f'<robot name="{a.name}">']
    n_tri = n_files = 0
    used = {'dae': 0, 'stl': 0, 'glb': 0, 'shape': 0}
    for link in robot.findall('link'):
        lname = link.get('name')
        if lname in drop:
            continue
        prims = []  # (points, rgba) of every visual mesh of this link, in the link frame
        for vis in link.findall('visual'):
            shape = vis.find('geometry')[0]
            # The color: from the visual's own <material>, or a named material, then --recolor.
            m = vis.find('material')
            rgba = [0.7, 0.7, 0.7, 1]
            if m is not None:
                c = m.find('color')
                rgba = [float(x) for x in c.get('rgba').split()] if c is not None else colors.get(m.get('name'), rgba)
            rgba = recolor.get(tuple(round(x, 4) for x in rgba), rgba)
            # Move the mesh into the link frame with the visual's <origin>.
            o = vis.find('origin')
            xyz = [float(x) for x in (o.get('xyz', '0 0 0') if o is not None else '0 0 0').split()]
            rpy = [float(x) for x in (o.get('rpy', '0 0 0') if o is not None else '0 0 0').split()]
            r = matrix_from_rpy(*rpy)
            if shape.tag == 'mesh':
                # Where the mesh file is on disk (see --package-dir and --mesh-base).
                fn = shape.get('filename')
                pkg = fn.startswith('package://')
                fn = re.sub(r'^package://[^/]+/', '', fn)
                path = os.path.join(a.package_dir if pkg and a.package_dir else base, fn)
                parts, kind = mesh_parts(path, rgba, not a.no_dae)
                scale = [float(x) for x in shape.get('scale', '1 1 1').split()]
            else:
                parts, kind, scale = [(shape_triangles(shape), rgba)], 'shape', [1, 1, 1]
            used[kind] += 1
            for tris, col in parts:
                p = tris.reshape(-1, 3) * scale @ r.T + xyz
                for point, radius in pieces.get(lname, []):
                    inside = np.linalg.norm(p - point, axis=1).reshape(-1, 3) < radius
                    p = p[~np.repeat(inside.all(axis=1), 3)]
                prims.append((p, list(col)))
        lines.append(f'  <link name="{lname}">')
        if prims:
            # One GLB primitive per color, so each part keeps its color.
            by_color = {}
            for p, col in prims:
                col = [*BLACK, col[3]] if max(col[:3]) < 0.06 else col
                by_color.setdefault(tuple(round(c, 4) for c in col), []).append(p)
            out = []
            for col, ps in by_color.items():
                pos = np.concatenate(ps).astype(np.float32)
                out.append((pos, np.arange(len(pos), dtype=np.uint32), col))
                n_tri += len(pos) // 3
            write_glb(os.path.join(a.out, 'meshes', f'{lname}.glb'), out)
            n_files += 1
            lines.append(f'    <visual><geometry><mesh filename="meshes/{lname}.glb"/></geometry></visual>')
        lines.append('  </link>')

    # ---------- optional mount link (--mount-rpy) ----------
    if a.mount_rpy:
        children = {j.find('child').get('link') for j in robot.findall('joint')}
        root_link = next(l.get('name') for l in robot.findall('link') if l.get('name') not in children)
        lines += ['  <link name="mount"/>', '  <joint name="mount_joint" type="fixed">',
                  '    <origin xyz="0 0 0" rpy="{}"/>'.format(' '.join(fmt(v) for v in a.mount_rpy)),
                  '    <parent link="mount"/>', f'    <child link="{root_link}"/>', '  </joint>']
    # ---------- joints: origin, parent, child, axis, limits, mimic ----------
    # Effort and velocity are written as 0: the viewer does not use them.
    n_move = 0
    for j in robot.findall('joint'):
        jt = 'fixed' if j.get('name') in fix else j.get('type')
        if jt == 'floating' or j.find('child').get('link') in drop:
            continue
        lines.append(f'  <joint name="{j.get("name")}" type="{jt}">')
        o = j.find('origin')
        if o is not None:
            xyz = ' '.join(fmt(float(x)) for x in o.get('xyz', '0 0 0').split())
            rpy = ' '.join(fmt(float(x)) for x in o.get('rpy', '0 0 0').split())
            lines.append(f'    <origin xyz="{xyz}" rpy="{rpy}"/>')
        lines.append(f'    <parent link="{j.find("parent").get("link")}"/>')
        lines.append(f'    <child link="{j.find("child").get("link")}"/>')
        if jt != 'fixed':
            n_move += 1
            ax = j.find('axis')
            axis = ' '.join(fmt(float(x)) for x in (ax.get('xyz') if ax is not None else '1 0 0').split())
            lines.append(f'    <axis xyz="{axis}"/>')
            lim = j.find('limit')
            if lim is not None and jt != 'continuous':
                low, high = limits.get(j.get('name'), [float(lim.get('lower')), float(lim.get('upper'))])
                lines.append(f'    <limit lower="{fmt(low)}" upper="{fmt(high)}" '
                             f'effort="0" velocity="0"/>')
            mim = j.find('mimic')
            if j.get('name') in mimic:
                lines.append(f'    <mimic joint="{mimic[j.get("name")]}" multiplier="1" offset="0"/>')
            elif mim is not None:
                lines.append(f'    <mimic joint="{mim.get("joint")}" multiplier="{mim.get("multiplier", "1")}" '
                             f'offset="{mim.get("offset", "0")}"/>')
        lines.append('  </joint>')
    # ---------- write the new URDF ----------
    lines.append('</robot>')
    with open(os.path.join(a.out, f'{a.name}.urdf'), 'w') as f:
        f.write('\n'.join(lines) + '\n')
    print(f'{a.name}: {len(robot.findall("link")) - len(drop)} links, {n_move} movable joints, {n_files} mesh files, '
          f'{n_tri} triangles (from {", ".join(f"{n} .{k}" if k != "shape" else f"{n} plain shapes" for k, n in used.items() if n)})')


if __name__ == '__main__':
    main()
