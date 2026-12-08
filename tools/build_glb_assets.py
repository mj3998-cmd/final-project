#!/usr/bin/env python3
"""
glTF 2.0 (.glb) 3D Asset Builder for Shin Nohara's Alarm:
- BedFrame, BedLegs, Mattress, PillowLeft, PillowRight, BedBlanket
- Detailed Action Kamen Blue/Orange Alarm Clock with recessed white bezel,
  skeleton orange hands, sword-tail second hand, and V-notch crest button
- Interactive Oak Nightstand with independent Upper Drawer (Morning Note only)
  and Lower Drawer (folded handkerchief, comic book, toy star/blocks)
- Shiro (시로) cute white dog modeled after user's reference
- Misae Nohara (Shin-chan's mom) modeled after user's reference
"""

import json
import math
import os
import struct

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "assets", "models")


def v_sub(a, b):
    return (a[0] - b[0], a[1] - b[1], a[2] - b[2])


def v_cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def v_norm(a):
    l = math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
    if l < 1e-12:
        return (0.0, 1.0, 0.0)
    return (a[0] / l, a[1] / l, a[2] / l)


def compute_smooth_normals(positions, indices):
    normals = [[0.0, 0.0, 0.0] for _ in range(len(positions))]
    for i in range(0, len(indices), 3):
        i0, i1, i2 = indices[i], indices[i + 1], indices[i + 2]
        p0, p1, p2 = positions[i0], positions[i1], positions[i2]
        fn = v_cross(v_sub(p1, p0), v_sub(p2, p0))
        for idx in (i0, i1, i2):
            normals[idx][0] += fn[0]
            normals[idx][1] += fn[1]
            normals[idx][2] += fn[2]
    return [v_norm((n[0], n[1], n[2])) for n in normals]


class MeshBuilder:
    def __init__(self, name, material_name):
        self.name = name
        self.material_name = material_name
        self.positions = []
        self.normals = []
        self.uvs = []
        self.indices = []

    def add_mesh_data(self, positions, uvs, indices, normals=None):
        base = len(self.positions)
        if normals is None:
            normals = compute_smooth_normals(positions, indices)
        self.positions.extend(positions)
        self.normals.extend(normals)
        self.uvs.extend(uvs)
        self.indices.extend([base + i for i in indices])

    def add_grid(self, cols, rows, pos_fn, uv_fn=None, flip=False):
        grid_pos = []
        grid_uv = []
        for r in range(rows):
            v = r / (rows - 1) if rows > 1 else 0.0
            for c in range(cols):
                u = c / (cols - 1) if cols > 1 else 0.0
                grid_pos.append(pos_fn(u, v))
                grid_uv.append(uv_fn(u, v) if uv_fn else (u, v))

        grid_idx = []
        for r in range(rows - 1):
            for c in range(cols - 1):
                a = r * cols + c
                b = a + 1
                d = a + cols
                e = d + 1
                if not flip:
                    grid_idx.extend([a, d, b, b, d, e])
                else:
                    grid_idx.extend([a, b, d, b, e, d])
        self.add_mesh_data(grid_pos, grid_uv, grid_idx)

    def add_cube_rounded_box(self, cx, cy, cz, sx, sy, sz, radius=0.03, segs=10, uv_scale=1.0, deform_fn=None):
        r = min(radius, sx * 0.48, sy * 0.48, sz * 0.48)
        ix = max(0.0001, sx * 0.5 - r)
        iy = max(0.0001, sy * 0.5 - r)
        iz = max(0.0001, sz * 0.5 - r)
        n = max(4, segs)
        faces = [
            ((0, 0, 1), (1, 0, 0), (0, 1, 0)),
            ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),
            ((1, 0, 0), (0, 0, -1), (0, 1, 0)),
            ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),
            ((0, 1, 0), (1, 0, 0), (0, 0, -1)),
            ((0, -1, 0), (1, 0, 0), (0, 0, 1)),
        ]
        vert_map = {}
        positions = []
        uvs = []
        indices = []
        hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5

        for f_n, f_u, f_v in faces:
            face_grid = []
            for j in range(n + 1):
                vv = (j / n) * 2.0 - 1.0
                for i in range(n + 1):
                    uu = (i / n) * 2.0 - 1.0
                    px = (f_n[0] + f_u[0] * uu + f_v[0] * vv) * hx
                    py = (f_n[1] + f_u[1] * uu + f_v[1] * vv) * hy
                    pz = (f_n[2] + f_u[2] * uu + f_v[2] * vv) * hz

                    ax = max(-ix, min(ix, px))
                    ay = max(-iy, min(iy, py))
                    az = max(-iz, min(iz, pz))
                    dx, dy, dz = px - ax, py - ay, pz - az
                    dl = math.sqrt(dx * dx + dy * dy + dz * dz)
                    if dl > 1e-8:
                        fx = ax + (dx / dl) * r
                        fy = ay + (dy / dl) * r
                        fz = az + (dz / dl) * r
                    else:
                        fx, fy, fz = px, py, pz

                    if deform_fn is not None:
                        fx, fy, fz = deform_fn(fx, fy, fz, hx, hy, hz)

                    key = (round(fx, 5), round(fy, 5), round(fz, 5))
                    idx = len(positions)
                    positions.append((cx + fx, cy + fy, cz + fz))
                    uvs.append(((uu * 0.5 + 0.5) * uv_scale, (vv * 0.5 + 0.5) * uv_scale))
                    vert_map.setdefault(key, []).append(idx)
                    face_grid.append(idx)

            for j in range(n):
                for i in range(n):
                    a = face_grid[j * (n + 1) + i]
                    b = face_grid[j * (n + 1) + i + 1]
                    d = face_grid[(j + 1) * (n + 1) + i]
                    e = face_grid[(j + 1) * (n + 1) + i + 1]
                    indices.extend([a, b, d, b, e, d])

        raw_normals = compute_smooth_normals(positions, indices)
        welded_normals = list(raw_normals)
        for idxs in vert_map.values():
            if len(idxs) > 1:
                avg = v_norm((
                    sum(raw_normals[k][0] for k in idxs),
                    sum(raw_normals[k][1] for k in idxs),
                    sum(raw_normals[k][2] for k in idxs),
                ))
                for k in idxs:
                    welded_normals[k] = avg

        self.add_mesh_data(positions, uvs, indices, normals=welded_normals)

    def add_lathe(self, profile_pts, radial_segs=36, cx=0.0, cy=0.0, cz=0.0, uv_scale=1.0):
        def pos_fn(u, v):
            ang = u * math.tau
            idx_f = v * (len(profile_pts) - 1)
            i0 = min(len(profile_pts) - 2, int(idx_f))
            t = idx_f - i0
            r = profile_pts[i0][0] * (1 - t) + profile_pts[i0 + 1][0] * t
            y = profile_pts[i0][1] * (1 - t) + profile_pts[i0 + 1][1] * t
            return (cx + r * math.cos(ang), cy + y, cz + r * math.sin(ang))

        self.add_grid(radial_segs + 1, len(profile_pts), pos_fn, uv_fn=lambda u, v: (u * uv_scale, v * uv_scale), flip=False)

    def add_ellipsoid(self, cx, cy, cz, rx, ry, rz, segs_u=24, segs_v=18, deform_fn=None):
        def pos_fn(u, v):
            phi = u * math.tau
            theta = v * math.pi
            sx = math.sin(theta) * math.sin(phi)
            sy = -math.cos(theta)
            sz = math.sin(theta) * math.cos(phi)
            fx, fy, fz = sx * rx, sy * ry, sz * rz
            if deform_fn is not None:
                fx, fy, fz = deform_fn(fx, fy, fz, rx, ry, rz)
            return (cx + fx, cy + fy, cz + fz)

        self.add_grid(segs_u + 1, segs_v + 1, pos_fn, uv_fn=lambda u, v: (u, v), flip=False)

    def add_face_patch(self, cx, cy, cz, rx, ry, rz, az_max=0.92, el_max=0.82, segs_u=22, segs_v=20, deform_fn=None):
        """Contoured frontal patch hugging the front of a sculpted ellipsoid head cleanly (zero seam or clipping)."""
        def pos_fn(u, v):
            az = (u * 2.0 - 1.0) * az_max
            el = (v * 2.0 - 1.0) * el_max
            sx = math.cos(el) * math.sin(az)
            sy = math.sin(el)
            sz = math.cos(el) * math.cos(az)
            fx, fy, fz = sx * (rx + 0.0025), sy * (ry + 0.0025), sz * (rz + 0.0025)
            if deform_fn is not None:
                fx, fy, fz = deform_fn(fx, fy, fz, rx + 0.0025, ry + 0.0025, rz + 0.0025)
            return (cx + fx, cy + fy, cz + fz)

        self.add_grid(segs_u + 1, segs_v + 1, pos_fn, uv_fn=lambda u, v: (u, v), flip=True)

    def add_capsule(self, x0, y0, z0, x1, y1, z1, r0, r1, radial_segs=18, ring_segs=8):
        """Smooth spherical-capped tapered limb between two 3D points."""
        dx, dy, dz = x1 - x0, y1 - y0, z1 - z0
        length = math.sqrt(dx * dx + dy * dy + dz * dz)
        if length < 1e-6:
            return
        ux, uy, uz = dx / length, dy / length, dz / length
        ref = (0.0, 0.0, 1.0) if abs(uz) < 0.9 else (1.0, 0.0, 0.0)
        tx, ty, tz = v_norm(v_cross(ref, (ux, uy, uz)))
        bx, by, bz = v_cross((ux, uy, uz), (tx, ty, tz))

        def pos_fn(u, v):
            ang = u * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            if v < 0.2:
                k = (v / 0.2) * (math.pi * 0.5)
                axial = -r0 * math.cos(k)
                rad = r0 * math.sin(k)
            elif v > 0.8:
                k = ((v - 0.8) / 0.2) * (math.pi * 0.5)
                axial = length + r1 * math.sin(k)
                rad = r1 * math.cos(k)
            else:
                tv = (v - 0.2) / 0.6
                axial = tv * length
                rad = r0 * (1.0 - tv) + r1 * tv
            px = x0 + ux * axial + (tx * ca + bx * sa) * rad
            py = y0 + uy * axial + (ty * ca + by * sa) * rad
            pz = z0 + uz * axial + (tz * ca + bz * sa) * rad
            return (px, py, pz)

        self.add_grid(radial_segs + 1, ring_segs + 10, pos_fn, uv_fn=lambda u, v: (u, v), flip=False)


def export_glb(meshes, out_path):
    bin_chunks = bytearray()
    buffer_views = []
    accessors = []
    gltf_meshes = []
    nodes = []
    materials = []
    mat_index = {}

    def pad4(buf):
        while len(buf) % 4 != 0:
            buf.append(0)

    def add_accessor(data_bytes, comp_type, count, acc_type, target, min_vals=None, max_vals=None):
        pad4(bin_chunks)
        offset = len(bin_chunks)
        bin_chunks.extend(data_bytes)
        bv_idx = len(buffer_views)
        buffer_views.append({
            "buffer": 0,
            "byteOffset": offset,
            "byteLength": len(data_bytes),
            "target": target,
        })
        acc = {"bufferView": bv_idx, "componentType": comp_type, "count": count, "type": acc_type}
        if min_vals is not None:
            acc["min"] = min_vals
            acc["max"] = max_vals
        acc_idx = len(accessors)
        accessors.append(acc)
        return acc_idx

    for m in meshes:
        if m.material_name not in mat_index:
            mat_index[m.material_name] = len(materials)
            materials.append({"name": m.material_name})

        pos_bytes = bytearray()
        min_p = [1e9, 1e9, 1e9]
        max_p = [-1e9, -1e9, -1e9]
        for p in m.positions:
            pos_bytes.extend(struct.pack("<3f", p[0], p[1], p[2]))
            for k in range(3):
                min_p[k] = min(min_p[k], p[k])
                max_p[k] = max(max_p[k], p[k])

        norm_bytes = bytearray()
        for n in m.normals:
            norm_bytes.extend(struct.pack("<3f", n[0], n[1], n[2]))

        uv_bytes = bytearray()
        for uv in m.uvs:
            uv_bytes.extend(struct.pack("<2f", uv[0], uv[1]))

        idx_bytes = bytearray()
        for idx in m.indices:
            idx_bytes.extend(struct.pack("<I", idx))

        pos_acc = add_accessor(pos_bytes, 5126, len(m.positions), "VEC3", 34962, min_p, max_p)
        norm_acc = add_accessor(norm_bytes, 5126, len(m.normals), "VEC3", 34962)
        uv_acc = add_accessor(uv_bytes, 5126, len(m.uvs), "VEC2", 34962)
        idx_acc = add_accessor(idx_bytes, 5125, len(m.indices), "SCALAR", 34963)

        mesh_idx = len(gltf_meshes)
        gltf_meshes.append({
            "name": m.name,
            "primitives": [{
                "attributes": {"POSITION": pos_acc, "NORMAL": norm_acc, "TEXCOORD_0": uv_acc},
                "indices": idx_acc,
                "material": mat_index[m.material_name],
            }],
        })
        nodes.append({"name": m.name, "mesh": mesh_idx})

    pad4(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "Shin Nohara's Alarm GLB Builder"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": gltf_meshes,
        "materials": materials,
        "buffers": [{"byteLength": len(bin_chunks)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }

    json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    while len(json_bytes) % 4 != 0:
        json_bytes += b" "

    total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_chunks)
    header = struct.pack("<3I", 0x46546C67, 2, total_len)
    chunk0 = struct.pack("<2I", len(json_bytes), 0x4E4F534A) + json_bytes
    chunk1 = struct.pack("<2I", len(bin_chunks), 0x004E4942) + bin_chunks

    with open(out_path, "wb") as f:
        f.write(header + chunk0 + chunk1)
    tri_count = sum(len(m.indices) // 3 for m in meshes)
    print(f"Exported {os.path.basename(out_path)}: {len(meshes)} meshes, {tri_count} tris, {total_len // 1024} KB")


# ---------------------------------------------------------------------------
# 1. Bed Frame (Raised ~14cm legs for Shiro nook), Headboard & Mattress
# ---------------------------------------------------------------------------

def build_bed_glb():
    frame = MeshBuilder("BedFrame", "cream_boucle")
    frame.add_cube_rounded_box(0.0, 0.252, 0.02, 1.84, 0.225, 2.24, radius=0.048, segs=12, uv_scale=2.0)
    frame.add_cube_rounded_box(0.0, 0.545, -1.08, 1.88, 0.81, 0.095, radius=0.036, segs=10, uv_scale=2.0)

    def cushion_deform(fx, fy, fz, hx, hy, hz):
        if fz > 0:
            crown = max(0.0, 1.0 - (fx / hx) ** 2) * max(0.0, 1.0 - (fy / hy) ** 2)
            fz += 0.026 * crown
        fz -= (fy / max(hy, 1e-6)) * 0.022
        return (fx, fy, fz)

    frame.add_cube_rounded_box(-0.445, 0.725, -0.955, 0.87, 0.75, 0.145, radius=0.056, segs=12, uv_scale=1.6, deform_fn=cushion_deform)
    frame.add_cube_rounded_box(0.445, 0.725, -0.955, 0.87, 0.75, 0.145, radius=0.056, segs=12, uv_scale=1.6, deform_fn=cushion_deform)

    legs = MeshBuilder("BedLegs", "walnut_wood")
    for lx in (-0.80, 0.80):
        for lz in (-0.98, 1.00):
            legs.add_lathe([(0.024, 0.0), (0.030, 0.15)], radial_segs=24, cx=lx, cy=0.0, cz=lz)

    mattress = MeshBuilder("Mattress", "cream_sheet")

    def mattress_deform(fx, fy, fz, hx, hy, hz):
        if fy > 0:
            crown = max(0.0, 1.0 - (fx / hx) ** 2) * max(0.0, 1.0 - (fz / hz) ** 2)
            fy += 0.014 * crown
        return (fx, fy, fz)

    mattress.add_cube_rounded_box(0.0, 0.458, 0.075, 1.58, 0.225, 1.91, radius=0.050, segs=16, uv_scale=2.5, deform_fn=mattress_deform)
    export_glb([frame, legs, mattress], os.path.join(OUT_DIR, "bed.glb"))


# ---------------------------------------------------------------------------
# 2. Pillows
# ---------------------------------------------------------------------------

def build_pillow_mesh(builder, cx, cy, cz, w, h, d, tilt_x=0.0, rot_y=0.0, dip=0.018):
    def pillow_deform(fx, fy, fz, hx, hy, hz):
        nx = fx / max(hx, 1e-6)
        nz = fz / max(hz, 1e-6)
        edge = max(abs(nx), abs(nz))
        pinch = max(0.24, 1.0 - (edge ** 2.4) * 0.76)
        fy *= pinch
        loft = math.exp(-((nx * 1.4) ** 2 + (nz * 1.4) ** 2))
        if fy > 0:
            fy += 0.012 * (1.0 - edge) - dip * loft
        ear = (nx * nx) * (nz * nz)
        fx *= 1.0 + 0.06 * ear
        fz *= 1.0 + 0.06 * ear
        fy += 0.004 * math.sin(fx * 19.0 + fz * 11.0) * (1.0 - edge * 0.4)
        ty = fy * math.cos(tilt_x) - fz * math.sin(tilt_x)
        tz = fy * math.sin(tilt_x) + fz * math.cos(tilt_x)
        rx = fx * math.cos(rot_y) + tz * math.sin(rot_y)
        rz = -fx * math.sin(rot_y) + tz * math.cos(rot_y)
        return (rx, ty, rz)

    builder.add_cube_rounded_box(cx, cy, cz, w, h, d, radius=0.032, segs=14, uv_scale=1.0, deform_fn=pillow_deform)


def build_pillows_glb():
    p_left = MeshBuilder("PillowLeft", "pillow_linen")
    build_pillow_mesh(p_left, -0.39, 0.74, -0.70, w=0.66, h=0.19, d=0.40, tilt_x=0.84, rot_y=0.07, dip=0.012)
    build_pillow_mesh(p_left, -0.37, 0.67, -0.49, w=0.65, h=0.17, d=0.38, tilt_x=0.30, rot_y=-0.05, dip=0.018)

    p_right = MeshBuilder("PillowRight", "pillow_linen")
    build_pillow_mesh(p_right, 0.39, 0.74, -0.70, w=0.66, h=0.19, d=0.40, tilt_x=0.84, rot_y=-0.06, dip=0.012)
    build_pillow_mesh(p_right, 0.37, 0.67, -0.48, w=0.65, h=0.17, d=0.38, tilt_x=0.28, rot_y=0.06, dip=0.018)

    export_glb([p_left, p_right], os.path.join(OUT_DIR, "pillows.glb"))


# ---------------------------------------------------------------------------
# 3. Non-Overlapping Duvet Blanket
# ---------------------------------------------------------------------------

def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def fbm_wrinkles(x, z):
    w1 = 0.016 * math.sin(x * 3.9 + math.sin(z * 2.5) * 1.5) * math.cos(z * 2.8 + 0.4)
    w2 = 0.012 * math.sin(x * 7.6 - z * 5.2 + math.cos(x * 3.3) * 1.2)
    w3 = 0.007 * math.cos(x * 12.0 + z * 8.8 + math.sin(z * 5.0) * 1.1)
    w4 = 0.004 * math.sin(x * 19.5 - z * 15.0) * math.cos(z * 16.0 + x * 9.0)
    return w1 + w2 + w3 + w4


def bed_surface_clearance_y(px, pz):
    if abs(px) <= 0.805 and -0.895 <= pz <= 1.045:
        dome = max(0.0, 1.0 - (px / 0.79) ** 2) * max(0.0, 1.0 - ((pz - 0.075) / 0.955) ** 2)
        edge_x = max(0.0, abs(px) - 0.735) / 0.07
        edge_z = max(0.0, (pz - 0.975) / 0.07) if pz > 0.975 else 0.0
        drop_m = 0.050 * min(1.0, math.hypot(edge_x, edge_z) ** 2)
        return 0.571 + 0.014 * dome - drop_m
    if abs(px) <= 0.935 and -1.11 <= pz <= 1.155:
        return 0.366
    return 0.10


def build_blanket_glb():
    cols, rows = 86, 76
    total_w = 2.18
    total_l = 1.54
    z_top = -0.25
    matt_half_w = 0.835
    matt_foot_z = 1.065
    edge_r = 0.085

    bot_pts = []
    uv_pts = []

    for r in range(rows):
        v = r / (rows - 1)
        s_z = v * total_l
        flat_len = matt_foot_z - z_top

        for c in range(cols):
            u = c / (cols - 1)
            s_x = (u - 0.5) * total_w
            abs_sx = abs(s_x)
            sgn_x = 1.0 if s_x >= 0 else -1.0
            inner_x = matt_half_w - edge_r

            if abs_sx <= inner_x:
                px = s_x
                drop_x = 0.0
            else:
                over_x = abs_sx - inner_x
                arc_len = edge_r * (math.pi * 0.5)
                if over_x <= arc_len:
                    ang = over_x / edge_r
                    px = sgn_x * (inner_x + edge_r * math.sin(ang))
                    drop_x = edge_r * (1.0 - math.cos(ang))
                else:
                    hang = over_x - arc_len
                    pleat = 0.013 * math.sin(v * 20.0 + sgn_x * 1.1) * smoothstep(0.0, 0.22, hang)
                    px = sgn_x * (0.945 + hang * 0.14 + pleat)
                    drop_x = edge_r + hang * 0.95

            inner_z = flat_len - edge_r
            if s_z <= inner_z:
                pz = z_top + s_z
                drop_z = 0.0
            else:
                over_z = s_z - inner_z
                arc_len = edge_r * (math.pi * 0.5)
                if over_z <= arc_len:
                    ang = over_z / edge_r
                    pz = z_top + inner_z + edge_r * math.sin(ang)
                    drop_z = edge_r * (1.0 - math.cos(ang))
                else:
                    hang = over_z - arc_len
                    pleat = 0.013 * math.sin(u * 24.0) * smoothstep(0.0, 0.22, hang)
                    pz = 1.165 + hang * 0.14 + pleat
                    drop_z = edge_r + hang * 0.95

            drop = math.sqrt(drop_x * drop_x + drop_z * drop_z) if (drop_x > 0 and drop_z > 0) else max(drop_x, drop_z)
            min_clear = bed_surface_clearance_y(px, pz) + 0.010
            drape_y = 0.583 - drop
            py = max(min_clear, drape_y)
            py = max(0.18, py)

            top_w = 1.0 - smoothstep(0.05, 0.24, drop)
            pocket = max(0.0, fbm_wrinkles(px, pz) + 0.014) * top_w * 0.5
            py += pocket

            bot_pts.append((px, py, pz))
            uv_pts.append((u, v))

    top_indices = []
    for r in range(rows - 1):
        for c in range(cols - 1):
            a = r * cols + c
            b = a + 1
            d = a + cols
            e = d + 1
            top_indices.extend([a, d, b, b, d, e])

    bot_norms = compute_smooth_normals(bot_pts, top_indices)

    top_pts = []
    for r in range(rows):
        v = r / (rows - 1)
        edge_v = min(v, 1.0 - v)
        for c in range(cols):
            u = c / (cols - 1)
            edge_u = min(u, 1.0 - u)
            edge_env = smoothstep(0.0, 0.06, min(edge_u, edge_v))
            idx = r * cols + c
            p = bot_pts[idx]
            n = bot_norms[idx]

            wrinkle_loft = max(0.0, fbm_wrinkles(p[0], p[2]) + 0.018) * (0.4 + 0.6 * edge_env)
            cuff_loft = 0.025 * math.exp(-((v - 0.05) / 0.05) ** 2) * (0.85 + 0.15 * math.sin(u * 10.0))
            thickness = 0.018 + 0.026 * edge_env + wrinkle_loft + cuff_loft
            top_pts.append((p[0] + n[0] * thickness, p[1] + n[1] * thickness, p[2] + n[2] * thickness))

    n_v = len(top_pts)
    all_pts = top_pts + bot_pts
    all_uvs = uv_pts + uv_pts
    all_idx = list(top_indices)
    for i in range(0, len(top_indices), 3):
        all_idx.extend([n_v + top_indices[i], n_v + top_indices[i + 2], n_v + top_indices[i + 1]])

    def stitch(edge_ids):
        for k in range(len(edge_ids) - 1):
            t0, t1 = edge_ids[k], edge_ids[k + 1]
            b0, b1 = n_v + t0, n_v + t1
            all_idx.extend([t0, b0, t1, t1, b0, b1])

    stitch([c for c in range(cols)])
    stitch([(rows - 1) * cols + c for c in range(cols - 1, -1, -1)])
    stitch([r * cols for r in range(rows - 1, -1, -1)])
    stitch([r * cols + (cols - 1) for r in range(rows)])

    blanket = MeshBuilder("BedBlanket", "duvet_pattern")
    blanket.add_mesh_data(all_pts, all_uvs, all_idx)
    export_glb([blanket], os.path.join(OUT_DIR, "blanket.glb"))


# ---------------------------------------------------------------------------
# 4. Detailed Action Kamen Alarm Clock (Faithful to Reference Sheet!)
#    - Hollow front blue outer rim enclosing a deep recessed white inner wall
#    - Skeleton-outlined orange hour & minute hands + sword-tail dark second hand
#    - Twin-wing notched orange snooze button + bottom recessed base foot
# ---------------------------------------------------------------------------

def build_alarm_clock_glb():
    w, h, d = 0.244, 0.180, 0.084
    cy_body = h * 0.5 + 0.008

    # Build blue housing out of back slab + 4 perimeter rim bars so the front dial sits inside a REAL recessed cavity!
    body = MeshBuilder("ClockBody", "clock_blue")
    # Rear body shell (back 64mm)
    body.add_cube_rounded_box(0.0, cy_body, -0.010, w, h, d - 0.020, radius=0.016, segs=10)
    # Front protruding blue bezel perimeter frame (top, bottom, left, right)
    rim_t = 0.018
    rim_d = 0.028
    rim_z = d * 0.5 - rim_d * 0.5
    body.add_cube_rounded_box(0.0, cy_body + h * 0.5 - rim_t * 0.5, rim_z, w, rim_t, rim_d, radius=0.007, segs=6)
    body.add_cube_rounded_box(0.0, cy_body - h * 0.5 + rim_t * 0.5, rim_z, w, rim_t, rim_d, radius=0.007, segs=6)
    body.add_cube_rounded_box(-w * 0.5 + rim_t * 0.5, cy_body, rim_z, rim_t, h, rim_d, radius=0.007, segs=6)
    body.add_cube_rounded_box(w * 0.5 - rim_t * 0.5, cy_body, rim_z, rim_t, h, rim_d, radius=0.007, segs=6)
    # Low-profile bottom blue base foot strip
    body.add_cube_rounded_box(0.0, 0.006, 0.0, w * 0.88, 0.012, d * 0.78, radius=0.004, segs=6)

    # White inner recessed bezel walls lining the dial cavity (adds authentic depth from side/3/4 angles!)
    bezel = MeshBuilder("ClockBezel", "clock_bezel_white")
    iw = w - rim_t * 2.0 + 0.002
    ih = h - rim_t * 2.0 + 0.002
    bz = d * 0.5 - 0.011
    bezel.add_cube_rounded_box(0.0, cy_body + ih * 0.5 - 0.003, bz, iw, 0.006, 0.020, radius=0.002, segs=4)
    bezel.add_cube_rounded_box(0.0, cy_body - ih * 0.5 + 0.003, bz, iw, 0.006, 0.020, radius=0.002, segs=4)
    bezel.add_cube_rounded_box(-iw * 0.5 + 0.003, cy_body, bz, 0.006, ih, 0.020, radius=0.002, segs=4)
    bezel.add_cube_rounded_box(iw * 0.5 - 0.003, cy_body, bz, 0.006, ih, 0.020, radius=0.002, segs=4)

    # Clear protective front glass pane sitting cleanly inside the blue front rim
    glass = MeshBuilder("ClockGlass", "clock_glass")
    glass.add_cube_rounded_box(0.0, cy_body, d * 0.5 - 0.003, iw * 0.99, ih * 0.99, 0.003, radius=0.001, segs=4)

    # Orange top snooze button with distinct Action-Mask winged V-notch silhouette
    snooze_btn = MeshBuilder("ClockSnoozeButton", "clock_orange")
    def crest_deform(fx, fy, fz, hx, hy, hz):
        nx = abs(fx) / max(hx, 1e-6)
        if fy > 0:
            # Raised outer wings, V-notched center
            fy += 0.007 * (nx ** 1.3) - 0.005 * (1.0 - nx)
        return (fx, fy, fz)

    snooze_btn.add_cube_rounded_box(0.0, h + 0.017, 0.0, 0.078, 0.018, 0.028, radius=0.004, segs=8, deform_fn=crest_deform)

    # Skeleton-style orange hour & minute hands (two side rails + rounded tip + hub ring, matching reference!)
    hour_hand = MeshBuilder("ClockHandHour", "clock_orange")
    hour_hand.add_cube_rounded_box(-0.0035, 0.021, 0.0, 0.0028, 0.044, 0.0026, radius=0.001, segs=3)
    hour_hand.add_cube_rounded_box(0.0035, 0.021, 0.0, 0.0028, 0.044, 0.0026, radius=0.001, segs=3)
    hour_hand.add_cube_rounded_box(0.0, 0.043, 0.0, 0.009, 0.004, 0.0026, radius=0.0014, segs=3)

    min_hand = MeshBuilder("ClockHandMinute", "clock_orange")
    min_hand.add_cube_rounded_box(-0.0030, 0.029, 0.0025, 0.0024, 0.060, 0.0026, radius=0.001, segs=3)
    min_hand.add_cube_rounded_box(0.0030, 0.029, 0.0025, 0.0024, 0.060, 0.0026, radius=0.001, segs=3)
    min_hand.add_cube_rounded_box(0.0, 0.059, 0.0025, 0.008, 0.004, 0.0026, radius=0.0014, segs=3)

    # Dark second hand with cross/sword tail counterweight
    sec_hand = MeshBuilder("ClockHandSecond", "clock_hand_dark")
    sec_hand.add_cube_rounded_box(0.0, 0.024, 0.005, 0.0025, 0.068, 0.002, radius=0.0008, segs=3)
    sec_hand.add_cube_rounded_box(0.0, -0.012, 0.005, 0.0025, 0.020, 0.002, radius=0.0008, segs=3)
    sec_hand.add_cube_rounded_box(0.0, -0.017, 0.005, 0.010, 0.0026, 0.002, radius=0.0008, segs=3)

    pin = MeshBuilder("ClockHandPin", "clock_hand_dark")
    pin.add_lathe([(0.007, -0.003), (0.007, 0.007)], radial_segs=20, cx=0.0, cy=0.0, cz=0.0)

    export_glb([body, bezel, glass, snooze_btn, hour_hand, min_hand, sec_hand, pin], os.path.join(OUT_DIR, "alarm_clock.glb"))


# ---------------------------------------------------------------------------
# 5. Oak Nightstand (Independent Upper Drawer [Note only] & Lower Drawer [Toys/Handkerchief/Book]),
#    Lamp & Curtains
# ---------------------------------------------------------------------------

def build_furniture_glb():
    ns_wood = MeshBuilder("NightstandBody", "oak_wood")
    # Top slab
    ns_wood.add_cube_rounded_box(0.0, 0.525, 0.0, 0.62, 0.030, 0.46, radius=0.008, segs=8, uv_scale=1.5)
    # Cabinet side/back/divider frame enclosing two clean drawer bays
    ns_wood.add_cube_rounded_box(-0.275, 0.34, 0.0, 0.032, 0.34, 0.42, radius=0.006, segs=6)
    ns_wood.add_cube_rounded_box(0.275, 0.34, 0.0, 0.032, 0.34, 0.42, radius=0.006, segs=6)
    ns_wood.add_cube_rounded_box(0.0, 0.34, -0.195, 0.56, 0.34, 0.030, radius=0.006, segs=6)
    ns_wood.add_cube_rounded_box(0.0, 0.342, 0.0, 0.54, 0.018, 0.40, radius=0.004, segs=4)  # Middle shelf divider
    ns_wood.add_cube_rounded_box(0.0, 0.178, 0.0, 0.54, 0.022, 0.40, radius=0.004, segs=4)  # Bottom shelf
    for lx in (-0.23, 0.23):
        for lz in (-0.16, 0.16):
            ns_wood.add_lathe([(0.015, 0.0), (0.023, 0.18)], radial_segs=20, cx=lx, cy=0.0, cz=lz)

    # Upper Drawer (Clean: ONLY Morning Note inside — orange object completely removed!)
    upper_drawer = MeshBuilder("NightstandDrawer", "oak_wood")
    upper_drawer.add_cube_rounded_box(0.0, 0.430, 0.205, 0.515, 0.145, 0.022, radius=0.005, segs=6)
    upper_drawer.add_cube_rounded_box(0.0, 0.366, 0.02, 0.46, 0.014, 0.35, radius=0.003, segs=4)
    upper_drawer.add_cube_rounded_box(-0.222, 0.420, 0.02, 0.016, 0.100, 0.35, radius=0.003, segs=4)
    upper_drawer.add_cube_rounded_box(0.222, 0.420, 0.02, 0.016, 0.100, 0.35, radius=0.003, segs=4)
    upper_drawer.add_cube_rounded_box(0.0, 0.420, -0.15, 0.46, 0.100, 0.016, radius=0.003, segs=4)

    upper_knob = MeshBuilder("DrawerKnob", "brushed_brass")
    upper_knob.add_cube_rounded_box(0.0, 0.430, 0.222, 0.075, 0.010, 0.016, radius=0.003, segs=4)

    drawer_note = MeshBuilder("DrawerNote", "note_paper")
    drawer_note.add_cube_rounded_box(-0.105, 0.377, 0.055, 0.13, 0.007, 0.16, radius=0.002, segs=4)

    drawer_journal = MeshBuilder("DrawerJournal", "journal_cover")
    drawer_journal.add_cube_rounded_box(0.095, 0.382, 0.050, 0.155, 0.016, 0.195, radius=0.004, segs=5)
    # Subtle spiral spine ridge along left edge of journal
    for ri in range(6):
        rz = -0.025 + ri * 0.030
        drawer_journal.add_cube_rounded_box(0.020, 0.391, rz, 0.014, 0.008, 0.010, radius=0.003, segs=3)

    # Lower Drawer (Interactive! Contains folded handkerchief, comic book & Action star toy)
    lower_drawer = MeshBuilder("NightstandLowerDrawer", "oak_wood")
    lower_drawer.add_cube_rounded_box(0.0, 0.260, 0.205, 0.515, 0.145, 0.022, radius=0.005, segs=6)
    lower_drawer.add_cube_rounded_box(0.0, 0.198, 0.02, 0.46, 0.014, 0.35, radius=0.003, segs=4)
    lower_drawer.add_cube_rounded_box(-0.222, 0.252, 0.02, 0.016, 0.100, 0.35, radius=0.003, segs=4)
    lower_drawer.add_cube_rounded_box(0.222, 0.252, 0.02, 0.016, 0.100, 0.35, radius=0.003, segs=4)
    lower_drawer.add_cube_rounded_box(0.0, 0.252, -0.15, 0.46, 0.100, 0.016, radius=0.003, segs=4)

    lower_knob = MeshBuilder("LowerDrawerKnob", "brushed_brass")
    lower_knob.add_cube_rounded_box(0.0, 0.260, 0.222, 0.075, 0.010, 0.016, radius=0.003, segs=4)

    # Personal items inside Lower Drawer (y_floor = 0.205)
    handkerchief = MeshBuilder("LowerDrawerCloth", "handkerchief_blue")
    handkerchief.add_cube_rounded_box(-0.10, 0.214, 0.06, 0.13, 0.018, 0.13, radius=0.006, segs=6)

    comic_book = MeshBuilder("LowerDrawerComic", "comic_red")
    comic_book.add_cube_rounded_box(0.08, 0.216, 0.04, 0.14, 0.020, 0.18, radius=0.003, segs=5)

    toy_cube = MeshBuilder("LowerDrawerToy", "toy_yellow")
    toy_cube.add_cube_rounded_box(0.09, 0.241, 0.08, 0.042, 0.032, 0.042, radius=0.008, segs=6)

    # Ceramic stoneware & woven linen bedside lamp
    lamp_base = MeshBuilder("LampBase", "ceramic_ivory")
    lamp_base.add_lathe([
        (0.058, 0.0), (0.066, 0.018), (0.082, 0.072),
        (0.074, 0.135), (0.038, 0.190), (0.024, 0.215),
    ], radial_segs=38)

    lamp_neck = MeshBuilder("LampNeck", "brushed_brass")
    lamp_neck.add_lathe([(0.013, 0.210), (0.009, 0.245), (0.009, 0.285)], radial_segs=20)

    lamp_shade = MeshBuilder("LampShade", "lamp_linen")
    lamp_shade.add_lathe([
        (0.112, 0.258), (0.134, 0.258), (0.125, 0.335),
        (0.110, 0.430), (0.098, 0.430), (0.108, 0.335), (0.120, 0.268),
    ], radial_segs=44)

    # Pleated Window Curtains (Both CurtainLeft & CurtainRight share custom curtainMaterial)
    def build_curtain(name, seed):
        c_mesh = MeshBuilder(name, "curtain_fabric")
        cols, rows = 56, 30
        cw, ch = 1.08, 2.26

        def pos_fn(u, v):
            x = (u - 0.5) * cw
            y = -v * ch
            p1 = 0.028 * math.sin(u * 9.5 * math.tau + seed)
            p2 = 0.012 * math.sin(u * 4.5 * math.tau + v * 1.4 + seed * 2.1)
            p3 = 0.006 * math.cos(u * 17.0 * math.tau - v * 2.0)
            z = (p1 + p2 + p3) * (0.65 + 0.45 * v)
            x += 0.012 * math.sin(v * math.pi) * (0.5 - u)
            return (x, y, z)

        c_mesh.add_grid(cols, rows, pos_fn, uv_fn=lambda u, v: (u * 2.0, v * 3.0), flip=False)
        return c_mesh

    curtain_l = build_curtain("CurtainLeft", seed=0.3)
    curtain_r = build_curtain("CurtainRight", seed=1.9)

    export_glb(
        [
            ns_wood, upper_drawer, upper_knob, drawer_note, drawer_journal,
            lower_drawer, lower_knob, handkerchief, comic_book, toy_cube,
            lamp_base, lamp_neck, lamp_shade, curtain_l, curtain_r,
        ],
        os.path.join(OUT_DIR, "furniture.glb"),
    )


# ---------------------------------------------------------------------------
# 6. Shiro (시로) Cute White Dog (Faithful to Reference Image!)
# ---------------------------------------------------------------------------

def build_shiro_glb():
    body = MeshBuilder("ShiroBody", "dog_white")
    body.add_cube_rounded_box(0.0, 0.044, -0.02, 0.068, 0.054, 0.095, radius=0.024, segs=10)
    for lx in (-0.022, 0.022):
        for lz in (-0.045, 0.016):
            body.add_lathe([(0.009, 0.0), (0.013, 0.028)], radial_segs=16, cx=lx, cy=0.0, cz=lz)

    collar = MeshBuilder("ShiroCollar", "dog_collar")
    collar.add_lathe([(0.028, 0.056), (0.031, 0.063), (0.028, 0.070)], radial_segs=24, cx=0.0, cy=0.0, cz=0.020)

    head = MeshBuilder("ShiroHead", "dog_white")
    def head_deform(fx, fy, fz, hx, hy, hz):
        if fy < 0:
            fx *= 1.07
        return (fx, fy, fz)

    head.add_cube_rounded_box(0.0, 0.104, 0.032, 0.118, 0.078, 0.086, radius=0.036, segs=12, deform_fn=head_deform)

    def ear_deform(sgn):
        def fn(fx, fy, fz, hx, hy, hz):
            ang = sgn * -0.26
            rx = fx * math.cos(ang) - fy * math.sin(ang)
            ry = fx * math.sin(ang) + fy * math.cos(ang)
            return (rx, ry, fz)
        return fn

    head.add_cube_rounded_box(-0.073, 0.126, 0.026, 0.046, 0.024, 0.026, radius=0.011, segs=8, deform_fn=ear_deform(-1))
    head.add_cube_rounded_box(0.073, 0.126, 0.026, 0.046, 0.024, 0.026, radius=0.011, segs=8, deform_fn=ear_deform(1))

    features = MeshBuilder("ShiroFeatures", "dog_dark")
    features.add_cube_rounded_box(-0.029, 0.102, 0.073, 0.011, 0.013, 0.008, radius=0.004, segs=6)
    features.add_cube_rounded_box(0.029, 0.102, 0.073, 0.011, 0.013, 0.008, radius=0.004, segs=6)
    for sgn in (-1, 1):
        for k in range(5):
            t = (k / 4.0) * 2.0 - 1.0
            bx = sgn * 0.029 + t * 0.013
            by = 0.119 + (1.0 - t * t) * 0.006
            features.add_cube_rounded_box(bx, by, 0.074, 0.006, 0.0035, 0.005, radius=0.0015, segs=3)
    for k in range(7):
        t = (k / 6.0) * 2.0 - 1.0
        mx = t * 0.018
        my = 0.088 + math.sin(t * math.pi * 1.5) * 0.0022
        features.add_cube_rounded_box(mx, my, 0.074, 0.007, 0.004, 0.005, radius=0.0015, segs=3)

    tail = MeshBuilder("ShiroTail", "dog_white")
    tail.add_cube_rounded_box(0.0, 0.054, -0.078, 0.016, 0.016, 0.036, radius=0.007, segs=6)

    export_glb([body, collar, head, features, tail], os.path.join(OUT_DIR, "shiro.glb"))


# ---------------------------------------------------------------------------
# 7. Shin-chan's Mom — Misae Nohara (Restored Classic Rounded-Box/Lathe Design)
# ---------------------------------------------------------------------------

def build_misae_glb():
    pants_hips = MeshBuilder("MisaePants", "misae_pants")
    pants_hips.add_cube_rounded_box(0.0, 0.70, 0.0, 0.27, 0.16, 0.17, radius=0.064, segs=8)

    leg_l = MeshBuilder("MisaeLegLeft", "misae_pants")
    leg_l.add_lathe([(0.042, 0.05), (0.054, 0.36), (0.070, 0.68)], radial_segs=18, cx=-0.082, cy=0.0, cz=0.0)
    leg_r = MeshBuilder("MisaeLegRight", "misae_pants")
    leg_r.add_lathe([(0.042, 0.05), (0.054, 0.36), (0.070, 0.68)], radial_segs=18, cx=0.082, cy=0.0, cz=0.0)

    slipper_l = MeshBuilder("MisaeSlipperLeft", "misae_slippers")
    slipper_l.add_cube_rounded_box(-0.082, 0.028, 0.028, 0.074, 0.052, 0.155, radius=0.022, segs=6)
    slipper_r = MeshBuilder("MisaeSlipperRight", "misae_slippers")
    slipper_r.add_cube_rounded_box(0.082, 0.028, 0.028, 0.074, 0.052, 0.155, radius=0.022, segs=6)

    sweater = MeshBuilder("MisaeSweater", "misae_pink")
    sweater.add_cube_rounded_box(0.0, 0.96, 0.0, 0.27, 0.42, 0.16, radius=0.060, segs=10)

    arm_l = MeshBuilder("MisaeArmLeft", "misae_pink")
    arm_l.add_cube_rounded_box(-0.175, 0.96, 0.02, 0.082, 0.32, 0.082, radius=0.034, segs=8)
    hand_l = MeshBuilder("MisaeHandLeft", "misae_skin")
    hand_l.add_cube_rounded_box(-0.175, 0.77, 0.04, 0.055, 0.065, 0.055, radius=0.022, segs=6)

    arm_r = MeshBuilder("MisaeArmRight", "misae_pink")
    arm_r.add_cube_rounded_box(0.175, 0.96, 0.02, 0.082, 0.32, 0.082, radius=0.034, segs=8)
    hand_r = MeshBuilder("MisaeHandRight", "misae_skin")
    hand_r.add_cube_rounded_box(0.175, 0.77, 0.04, 0.055, 0.065, 0.055, radius=0.022, segs=6)

    head_skin = MeshBuilder("MisaeSkin", "misae_skin")
    head_skin.add_lathe([(0.040, 1.14), (0.036, 1.24)], radial_segs=16, cx=0.0, cy=0.0, cz=0.0)
    head_skin.add_cube_rounded_box(0.0, 1.35, 0.015, 0.21, 0.22, 0.19, radius=0.085, segs=12)

    hair = MeshBuilder("MisaeHair", "misae_hair")
    hair.add_cube_rounded_box(0.0, 1.44, -0.025, 0.27, 0.18, 0.23, radius=0.082, segs=10)
    hair.add_cube_rounded_box(0.14, 1.37, -0.02, 0.14, 0.17, 0.17, radius=0.065, segs=8)
    hair.add_cube_rounded_box(-0.13, 1.40, -0.01, 0.12, 0.14, 0.15, radius=0.058, segs=8)
    hair.add_cube_rounded_box(-0.15, 1.49, 0.01, 0.10, 0.045, 0.06, radius=0.020, segs=6)
    hair.add_cube_rounded_box(0.0, 1.52, -0.01, 0.11, 0.075, 0.09, radius=0.034, segs=6)
    for bx in (-0.055, 0.0, 0.055):
        hair.add_cube_rounded_box(bx, 1.44, 0.095, 0.055, 0.055, 0.035, radius=0.015, segs=5)

    eyes = MeshBuilder("MisaeFaceDark", "dog_dark")
    eyes.add_cube_rounded_box(-0.044, 1.355, 0.106, 0.034, 0.038, 0.016, radius=0.012, segs=6)
    eyes.add_cube_rounded_box(0.044, 1.355, 0.106, 0.034, 0.038, 0.016, radius=0.012, segs=6)

    brows_angry = MeshBuilder("MisaeBrowsAngry", "dog_dark")
    for k in range(5):
        t = k / 4.0
        brows_angry.add_cube_rounded_box(-0.064 + t * 0.040, 1.398 - t * 0.017, 0.109, 0.012, 0.008, 0.008, radius=0.002, segs=3)
        brows_angry.add_cube_rounded_box(0.064 - t * 0.040, 1.398 - t * 0.017, 0.109, 0.012, 0.008, 0.008, radius=0.002, segs=3)

    brows_happy = MeshBuilder("MisaeBrowsHappy", "dog_dark")
    for k in range(5):
        t = (k / 4.0) * 2.0 - 1.0
        brows_happy.add_cube_rounded_box(-0.044 + t * 0.020, 1.394 + (1.0 - t * t) * 0.010, 0.109, 0.011, 0.006, 0.008, radius=0.002, segs=3)
        brows_happy.add_cube_rounded_box(0.044 + t * 0.020, 1.394 + (1.0 - t * t) * 0.010, 0.109, 0.011, 0.006, 0.008, radius=0.002, segs=3)

    mouth_open = MeshBuilder("MisaeMouth", "misae_mouth")
    mouth_open.add_cube_rounded_box(0.0, 1.285, 0.105, 0.056, 0.048, 0.016, radius=0.014, segs=6)

    mouth_smile = MeshBuilder("MisaeMouthSmile", "misae_mouth")
    for k in range(7):
        t = (k / 6.0) * 2.0 - 1.0
        mouth_smile.add_cube_rounded_box(t * 0.030, 1.284 + t * t * 0.012, 0.107, 0.012, 0.009, 0.010, radius=0.003, segs=4)

    export_glb(
        [
            pants_hips, leg_l, leg_r, slipper_l, slipper_r,
            sweater, arm_l, hand_l, arm_r, hand_r,
            head_skin, hair, eyes, brows_angry, brows_happy, mouth_open, mouth_smile,
        ],
        os.path.join(OUT_DIR, "misae.glb"),
    )


# ---------------------------------------------------------------------------
# 8. Shin Nohara (Restored Classic 3D Design)
# ---------------------------------------------------------------------------

def build_shin_glb():
    torso = MeshBuilder("ShinTorso", "shin_shirt")
    torso.add_cube_rounded_box(0.0, 0.45, 0.0, 0.24, 0.24, 0.16, radius=0.058, segs=10)

    shorts = MeshBuilder("ShinShorts", "shin_shorts")
    shorts.add_cube_rounded_box(0.0, 0.30, 0.0, 0.23, 0.13, 0.155, radius=0.048, segs=8)

    leg_l = MeshBuilder("ShinLegLeft", "shin_skin")
    leg_l.add_lathe([(0.028, 0.09), (0.034, 0.24)], radial_segs=14, cx=-0.062, cy=0.0, cz=0.0)
    sock_l = MeshBuilder("ShinSockLeft", "shin_white")
    sock_l.add_lathe([(0.031, 0.045), (0.031, 0.10)], radial_segs=14, cx=-0.062, cy=0.0, cz=0.0)
    shoe_l = MeshBuilder("ShinShoeLeft", "shin_shoe")
    shoe_l.add_cube_rounded_box(-0.062, 0.025, 0.024, 0.068, 0.046, 0.125, radius=0.020, segs=6)

    leg_r = MeshBuilder("ShinLegRight", "shin_skin")
    leg_r.add_lathe([(0.028, 0.09), (0.034, 0.24)], radial_segs=14, cx=0.062, cy=0.0, cz=0.0)
    sock_r = MeshBuilder("ShinSockRight", "shin_white")
    sock_r.add_lathe([(0.031, 0.045), (0.031, 0.10)], radial_segs=14, cx=0.062, cy=0.0, cz=0.0)
    shoe_r = MeshBuilder("ShinShoeRight", "shin_shoe")
    shoe_r.add_cube_rounded_box(0.062, 0.025, 0.024, 0.068, 0.046, 0.125, radius=0.020, segs=6)

    arm_l = MeshBuilder("ShinArmLeft", "shin_shirt")
    arm_l.add_cube_rounded_box(-0.15, 0.45, 0.015, 0.072, 0.19, 0.072, radius=0.030, segs=8)
    hand_l = MeshBuilder("ShinHandLeft", "shin_skin")
    hand_l.add_cube_rounded_box(-0.15, 0.34, 0.025, 0.056, 0.056, 0.056, radius=0.024, segs=6)

    arm_r = MeshBuilder("ShinArmRight", "shin_shirt")
    arm_r.add_cube_rounded_box(0.15, 0.45, 0.015, 0.072, 0.19, 0.072, radius=0.030, segs=8)
    hand_r = MeshBuilder("ShinHandRight", "shin_skin")
    hand_r.add_cube_rounded_box(0.15, 0.34, 0.025, 0.056, 0.056, 0.056, radius=0.024, segs=6)

    head = MeshBuilder("ShinHead", "shin_skin")
    def shin_head_deform(fx, fy, fz, hx, hy, hz):
        if fy < 0 and fx > 0:
            fx += 0.034 * max(0.0, 1.0 - abs(fy / hy))
        return (fx, fy, fz)

    head.add_cube_rounded_box(0.012, 0.72, 0.018, 0.25, 0.22, 0.21, radius=0.092, segs=12, deform_fn=shin_head_deform)
    head.add_cube_rounded_box(-0.128, 0.71, 0.0, 0.052, 0.072, 0.044, radius=0.022, segs=6)

    hair = MeshBuilder("ShinHair", "shin_dark")
    hair.add_cube_rounded_box(-0.004, 0.795, -0.008, 0.23, 0.105, 0.205, radius=0.048, segs=10)
    hair.add_cube_rounded_box(-0.02, 0.74, -0.072, 0.21, 0.135, 0.08, radius=0.035, segs=8)

    face = MeshBuilder("ShinFaceDark", "shin_dark")
    face.add_cube_rounded_box(-0.045, 0.735, 0.118, 0.046, 0.050, 0.016, radius=0.016, segs=6)
    face.add_cube_rounded_box(0.042, 0.735, 0.118, 0.046, 0.050, 0.016, radius=0.016, segs=6)
    for k in range(5):
        t = k / 4.0
        face.add_cube_rounded_box(-0.074 + t * 0.048, 0.788 + math.sin(t * math.pi) * 0.012, 0.120, 0.018, 0.020, 0.010, radius=0.005, segs=4)
        face.add_cube_rounded_box(0.014 + t * 0.048, 0.788 + math.sin(t * math.pi) * 0.012, 0.120, 0.018, 0.020, 0.010, radius=0.005, segs=4)

    eye_whites = MeshBuilder("ShinEyeWhites", "shin_white")
    eye_whites.add_cube_rounded_box(-0.043, 0.737, 0.126, 0.017, 0.019, 0.006, radius=0.006, segs=5)
    eye_whites.add_cube_rounded_box(0.040, 0.737, 0.126, 0.017, 0.019, 0.006, radius=0.006, segs=5)

    mouth = MeshBuilder("ShinMouth", "shin_mouth")
    mouth.add_cube_rounded_box(0.068, 0.658, 0.116, 0.048, 0.046, 0.018, radius=0.018, segs=6)

    export_glb(
        [
            torso, shorts,
            leg_l, sock_l, shoe_l, leg_r, sock_r, shoe_r,
            arm_l, hand_l, arm_r, hand_r,
            head, hair, face, eye_whites, mouth,
        ],
        os.path.join(OUT_DIR, "shin.glb"),
    )


# ---------------------------------------------------------------------------
# 9. Bedroom Door (Wood Jamb Frame, Recessed Panel Slab, Brass Lever Handle)
# ---------------------------------------------------------------------------

def build_door_glb():
    frame = MeshBuilder("DoorFrame", "oak_wood")
    dw, dh, depth = 0.88, 2.08, 0.13
    jamb = 0.055
    # Left jamb, right jamb, top lintel
    frame.add_cube_rounded_box(-dw * 0.5 - jamb * 0.5, dh * 0.5, 0.0, jamb, dh + jamb, depth, radius=0.006, segs=5)
    frame.add_cube_rounded_box(dw * 0.5 + jamb * 0.5, dh * 0.5, 0.0, jamb, dh + jamb, depth, radius=0.006, segs=5)
    frame.add_cube_rounded_box(0.0, dh + jamb * 0.5, 0.0, dw + jamb * 2.0, jamb, depth, radius=0.006, segs=5)

    # Door slab centered around x=0 (roomScene mounts at hinge x=-dw/2)
    leaf = MeshBuilder("DoorLeaf", "door_wood")
    leaf.add_cube_rounded_box(0.0, dh * 0.5, 0.0, dw - 0.01, dh - 0.01, 0.042, radius=0.005, segs=5)

    panels = MeshBuilder("DoorPanels", "door_panel")
    panels.add_cube_rounded_box(0.0, 1.48, 0.0, dw * 0.66, 0.72, 0.052, radius=0.004, segs=4)
    panels.add_cube_rounded_box(0.0, 0.58, 0.0, dw * 0.66, 0.62, 0.052, radius=0.004, segs=4)

    handle = MeshBuilder("DoorHandle", "brushed_brass")
    # Front & back rosettes + lever handles on right side of door leaf
    handle.add_cube_rounded_box(dw * 0.36, 0.98, 0.0, 0.045, 0.12, 0.054, radius=0.008, segs=4)
    handle.add_cube_rounded_box(dw * 0.32, 0.98, 0.046, 0.11, 0.018, 0.018, radius=0.005, segs=4)
    handle.add_cube_rounded_box(dw * 0.32, 0.98, -0.046, 0.11, 0.018, 0.018, radius=0.005, segs=4)

    export_glb([frame, leaf, panels, handle], os.path.join(OUT_DIR, "door.glb"))


# ---------------------------------------------------------------------------
# 10. Shin-chan's Toy Box ("장난감 상자") & 6 Individual Scatterable Toys
# ---------------------------------------------------------------------------

def build_toybox_glb():
    bw, bh, bd = 0.52, 0.36, 0.38
    wall_t = 0.022

    # Open-top golden-yellow Toy Box walls + base (front/right panels carry crisp label UV)
    box_front = MeshBuilder("ToyBoxFront", "toybox_painted")
    # Front panel (z = +bd/2) mapped 0..1 cleanly so "장난감 상자" is upright!
    box_front.add_grid(
        4, 4,
        lambda u, v: ((u - 0.5) * bw, v * bh, bd * 0.5),
        uv_fn=lambda u, v: (u, v),
        flip=False,
    )
    box_front.add_grid(
        4, 4,
        lambda u, v: (bw * 0.5 + 0.001, v * bh, (0.5 - u) * bd),
        uv_fn=lambda u, v: (u, v),
        flip=False,
    )

    box_body = MeshBuilder("ToyBoxBody", "toybox_yellow")
    # Floor slab
    box_body.add_cube_rounded_box(0.0, wall_t * 0.5, 0.0, bw, wall_t, bd, radius=0.004, segs=4)
    # 4 Solid walls forming recessed open cavity
    box_body.add_cube_rounded_box(0.0, bh * 0.5, bd * 0.5 - wall_t * 0.5, bw, bh, wall_t, radius=0.004, segs=4)
    box_body.add_cube_rounded_box(0.0, bh * 0.5, -bd * 0.5 + wall_t * 0.5, bw, bh, wall_t, radius=0.004, segs=4)
    box_body.add_cube_rounded_box(-bw * 0.5 + wall_t * 0.5, bh * 0.5, 0.0, wall_t, bh, bd, radius=0.004, segs=4)
    box_body.add_cube_rounded_box(bw * 0.5 - wall_t * 0.5, bh * 0.5, 0.0, wall_t, bh, bd, radius=0.004, segs=4)

    # 6 Individual Scatterable Toys modeled centered around local (0, 0, 0) for physics!
    # 1. Panda Plush (head + ears + chubby body)
    toy_panda = MeshBuilder("ToyPanda", "toy_panda")
    toy_panda.add_cube_rounded_box(0.0, 0.055, 0.0, 0.095, 0.095, 0.088, radius=0.040, segs=8)
    toy_panda.add_cube_rounded_box(-0.040, 0.100, 0.0, 0.028, 0.028, 0.020, radius=0.010, segs=5)
    toy_panda.add_cube_rounded_box(0.040, 0.100, 0.0, 0.028, 0.028, 0.020, radius=0.010, segs=5)
    toy_panda.add_cube_rounded_box(0.0, 0.016, 0.0, 0.080, 0.050, 0.072, radius=0.022, segs=6)

    # 2. Green Frog Toy (head + protruding big eyes)
    toy_frog = MeshBuilder("ToyFrog", "toy_frog")
    toy_frog.add_cube_rounded_box(0.0, 0.045, 0.0, 0.105, 0.082, 0.088, radius=0.036, segs=8)
    toy_frog.add_cube_rounded_box(-0.028, 0.088, 0.018, 0.034, 0.034, 0.034, radius=0.015, segs=6)
    toy_frog.add_cube_rounded_box(0.028, 0.088, 0.018, 0.034, 0.034, 0.034, radius=0.015, segs=6)

    # 3. Play Dice Cube
    toy_dice = MeshBuilder("ToyDice", "toy_dice")
    toy_dice.add_cube_rounded_box(0.0, 0.048, 0.0, 0.096, 0.096, 0.096, radius=0.014, segs=6)

    # 4. Striped Beach Ball
    toy_ball = MeshBuilder("ToyBeachBall", "toy_ball")
    toy_ball.add_cube_rounded_box(0.0, 0.056, 0.0, 0.112, 0.112, 0.112, radius=0.054, segs=10)

    # 5. Blue Cat-Bot Head
    toy_cat = MeshBuilder("ToyCatBot", "toy_catbot")
    toy_cat.add_cube_rounded_box(0.0, 0.048, 0.0, 0.095, 0.088, 0.082, radius=0.034, segs=8)
    toy_cat.add_cube_rounded_box(-0.032, 0.098, 0.0, 0.026, 0.034, 0.020, radius=0.008, segs=5)
    toy_cat.add_cube_rounded_box(0.032, 0.098, 0.0, 0.026, 0.034, 0.020, radius=0.008, segs=5)

    # 6. Orange Action Rocket
    toy_rocket = MeshBuilder("ToyRocket", "toy_rocket")
    toy_rocket.add_lathe([(0.034, 0.0), (0.038, 0.055), (0.024, 0.095), (0.003, 0.122)], radial_segs=18, cx=0.0, cy=0.0, cz=0.0)
    toy_rocket.add_cube_rounded_box(-0.034, 0.022, 0.0, 0.022, 0.036, 0.012, radius=0.004, segs=4)
    toy_rocket.add_cube_rounded_box(0.034, 0.022, 0.0, 0.022, 0.036, 0.012, radius=0.004, segs=4)

    export_glb(
        [box_body, box_front, toy_panda, toy_frog, toy_dice, toy_ball, toy_cat, toy_rocket],
        os.path.join(OUT_DIR, "toybox.glb"),
    )


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    build_bed_glb()
    build_pillows_glb()
    build_blanket_glb()
    build_alarm_clock_glb()
    build_furniture_glb()
    build_shiro_glb()
    build_misae_glb()
    build_shin_glb()
    build_door_glb()
    build_toybox_glb()
