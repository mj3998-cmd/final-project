#!/usr/bin/env python3
"""
Photorealistic glTF 2.0 (.glb) 3D Asset Builder for BEYOND THE ALARM.

Key geometric upgrades:
- Pole-free subdivided-cube rounded boxes (uniform quad topology, crisp UVs, zero pole pinching)
- Grounded, flush-wrapping puffy duvet/blanket with continuous mattress wrap,
  natural gravity side drapes, folded top cuff, and anisotropic sleeping folds
- Sculpted plump pillows with stitched perimeter flange & natural compression
- Detailed oak nightstand with two recessed drawers, stoneware lamp, sheer pleated curtains,
  and catalog-grade rounded digital alarm clock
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
        e1 = v_sub(p1, p0)
        e2 = v_sub(p2, p0)
        fn = v_cross(e1, e2)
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
        """
        Builds a pole-free subdivided rounded box using 6 cube faces mapped cleanly
        onto an exact Minkowski rounded box (inner core box + sphere radius R).
        Guaranteed uniform quad density, smooth corner curvature, and outward normals!
        """
        rx = min(radius, sx * 0.48)
        ry = min(radius, sy * 0.48)
        rz = min(radius, sz * 0.48)
        r = min(rx, ry, rz)
        ix = max(0.0001, sx * 0.5 - r)
        iy = max(0.0001, sy * 0.5 - r)
        iz = max(0.0001, sz * 0.5 - r)

        n = max(4, segs)
        # 6 faces: (normal, u_axis, v_axis) chosen so u x v == normal (CCW outward)
        faces = [
            ((0, 0, 1), (1, 0, 0), (0, 1, 0)),    # +Z front
            ((0, 0, -1), (-1, 0, 0), (0, 1, 0)),  # -Z back
            ((1, 0, 0), (0, 0, -1), (0, 1, 0)),   # +X right
            ((-1, 0, 0), (0, 0, 1), (0, 1, 0)),   # -X left
            ((0, 1, 0), (1, 0, 0), (0, 0, -1)),   # +Y top
            ((0, -1, 0), (1, 0, 0), (0, 0, 1)),   # -Y bottom
        ]

        # Build shared vertex dictionary so seam normals across faces weld smoothly!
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
                    # Point on unit cube surface
                    px = f_n[0] * hx + f_u[0] * uu * hx + f_v[0] * vv * hy
                    py = f_n[1] * hy + f_u[1] * uu * hx + f_v[1] * vv * hy
                    pz = f_n[2] * hz + f_u[2] * uu * hx + f_v[2] * vv * hz

                    # Wait: each face uses appropriate axis extents!
                    px = (f_n[0] + f_u[0] * uu + f_v[0] * vv) * hx
                    py = (f_n[1] + f_u[1] * uu + f_v[1] * vv) * hy
                    pz = (f_n[2] + f_u[2] * uu + f_v[2] * vv) * hz

                    # Clamp onto inner box and push outward along normalized delta by radius r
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

                    # Weld shared edge vertices for seamless smooth shading
                    key = (round(fx, 5), round(fy, 5), round(fz, 5))
                    # Note: keep UVs simple planar per face; only weld position normals after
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
                    # (b - a) = +u, (d - a) = +v -> (+u) x (+v) = +f_n (outward!)
                    indices.extend([a, b, d, b, e, d])

        # Compute face-weighted normals, then average across welded seam keys!
        raw_normals = compute_smooth_normals(positions, indices)
        welded_normals = list(raw_normals)
        for idxs in vert_map.values():
            if len(idxs) > 1:
                sx_n = sum(raw_normals[k][0] for k in idxs)
                sy_n = sum(raw_normals[k][1] for k in idxs)
                sz_n = sum(raw_normals[k][2] for k in idxs)
                avg = v_norm((sx_n, sy_n, sz_n))
                for k in idxs:
                    welded_normals[k] = avg

        self.add_mesh_data(positions, uvs, indices, normals=welded_normals)

    def add_lathe(self, profile_pts, radial_segs=40, cx=0.0, cy=0.0, cz=0.0, uv_scale=1.0):
        """profile_pts: list of (radius, y) from bottom to top."""
        def pos_fn(u, v):
            ang = u * math.tau
            idx_f = v * (len(profile_pts) - 1)
            i0 = min(len(profile_pts) - 2, int(idx_f))
            t = idx_f - i0
            r = profile_pts[i0][0] * (1 - t) + profile_pts[i0 + 1][0] * t
            y = profile_pts[i0][1] * (1 - t) + profile_pts[i0 + 1][1] * t
            return (cx + r * math.cos(ang), cy + y, cz + r * math.sin(ang))

        self.add_grid(radial_segs + 1, len(profile_pts), pos_fn, uv_fn=lambda u, v: (u * uv_scale, v * uv_scale), flip=False)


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
        acc = {
            "bufferView": bv_idx,
            "componentType": comp_type,
            "count": count,
            "type": acc_type,
        }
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
                "attributes": {
                    "POSITION": pos_acc,
                    "NORMAL": norm_acc,
                    "TEXCOORD_0": uv_acc,
                },
                "indices": idx_acc,
                "material": mat_index[m.material_name],
            }],
        })
        nodes.append({"name": m.name, "mesh": mesh_idx})

    pad4(bin_chunks)
    gltf = {
        "asset": {"version": "2.0", "generator": "BEYOND THE ALARM Photorealistic GLB Builder"},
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
    print(f"Exported {os.path.basename(out_path)}: {len(meshes)} meshes, {tri_count} triangles, {total_len // 1024} KB")


# ---------------------------------------------------------------------------
# 1. Reference Bed: Low-Profile Cream Platform, Backpanel, Twin Cushions & White Mattress
#    (Matches uploaded reference bed design with recessed mattress & zero overlap)
# ---------------------------------------------------------------------------

def build_bed_glb():
    frame = MeshBuilder("BedFrame", "cream_boucle")

    # Upholstered platform base with soft padded surround (y: 0.045 .. 0.30, width 1.84m, length 2.24m)
    # Recessed inner well holds mattress cleanly without protruding side-rail clipping
    frame.add_cube_rounded_box(0.0, 0.172, 0.02, 1.84, 0.255, 2.24, radius=0.052, segs=12, uv_scale=2.2)

    # Rear slim structural cream headboard backpanel (slightly wider/lower behind twin cushions)
    # Spans x: [-0.94..+0.94], y: [0.045..0.90], z: [-1.14..-1.04]
    frame.add_cube_rounded_box(0.0, 0.472, -1.08, 1.88, 0.855, 0.095, radius=0.036, segs=10, uv_scale=2.0)

    # Twin plush upright headboard cushions sitting in front of backpanel (y: 0.28..1.04)
    def cushion_deform(fx, fy, fz, hx, hy, hz):
        if fz > 0:
            crown = max(0.0, 1.0 - (fx / hx) ** 2) * max(0.0, 1.0 - (fy / hy) ** 2)
            fz += 0.026 * crown
        # Slight natural backward lean matching reference bed
        fz -= (fy / max(hy, 1e-6)) * 0.022
        return (fx, fy, fz)

    frame.add_cube_rounded_box(-0.445, 0.665, -0.955, 0.87, 0.76, 0.145, radius=0.056, segs=12, uv_scale=1.6, deform_fn=cushion_deform)
    frame.add_cube_rounded_box(0.445, 0.665, -0.955, 0.87, 0.76, 0.145, radius=0.056, segs=12, uv_scale=1.6, deform_fn=cushion_deform)

    # 4 short dark charcoal/espresso cylindrical feet at outer corners (y: 0.0 .. 0.055)
    legs = MeshBuilder("BedLegs", "walnut_wood")
    for lx in (-0.80, 0.80):
        for lz in (-0.98, 1.00):
            legs.add_lathe([(0.024, 0.0), (0.027, 0.055)], radial_segs=24, cx=lx, cy=0.0, cz=lz)

    # Crisp white mattress sitting cleanly inside the frame top (y: 0.28 .. 0.505)
    # x in [-0.79 .. +0.79], z in [-0.88 .. +1.03]
    mattress = MeshBuilder("Mattress", "cream_sheet")

    def mattress_deform(fx, fy, fz, hx, hy, hz):
        if fy > 0:
            crown = max(0.0, 1.0 - (fx / hx) ** 2) * max(0.0, 1.0 - (fz / hz) ** 2)
            fy += 0.014 * crown
        return (fx, fy, fz)

    mattress.add_cube_rounded_box(0.0, 0.392, 0.075, 1.58, 0.225, 1.91, radius=0.052, segs=16, uv_scale=2.5, deform_fn=mattress_deform)
    export_glb([frame, legs, mattress], os.path.join(OUT_DIR, "bed.glb"))


# ---------------------------------------------------------------------------
# 2. 4 Soft Sky-Blue Striped Pillows (Resting strictly above mattress & behind duvet)
# ---------------------------------------------------------------------------

def build_pillow_mesh(builder, cx, cy, cz, w, h, d, tilt_x=0.0, rot_y=0.0, dip=0.020):
    def pillow_deform(fx, fy, fz, hx, hy, hz):
        nx = fx / max(hx, 1e-6)
        nz = fz / max(hz, 1e-6)
        edge = max(abs(nx), abs(nz))
        pinch = max(0.22, 1.0 - (edge ** 2.4) * 0.78)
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

    builder.add_cube_rounded_box(cx, cy, cz, w, h, d, radius=0.034, segs=14, uv_scale=1.5, deform_fn=pillow_deform)


def build_pillows_glb():
    # Back pillows lean cleanly in front of twin headboard cushions (z ~ -0.71)
    # Front pillows rest cleanly at z ~ -0.49, ending at z <= -0.28 so duvet at z >= -0.25 never overlaps!
    p_left = MeshBuilder("PillowLeft", "pillow_linen")
    build_pillow_mesh(p_left, -0.39, 0.675, -0.70, w=0.66, h=0.19, d=0.40, tilt_x=0.84, rot_y=0.07, dip=0.012)
    build_pillow_mesh(p_left, -0.37, 0.605, -0.49, w=0.65, h=0.17, d=0.38, tilt_x=0.30, rot_y=-0.05, dip=0.018)

    p_right = MeshBuilder("PillowRight", "pillow_linen")
    build_pillow_mesh(p_right, 0.39, 0.675, -0.70, w=0.66, h=0.19, d=0.40, tilt_x=0.84, rot_y=-0.06, dip=0.012)
    build_pillow_mesh(p_right, 0.37, 0.605, -0.48, w=0.65, h=0.17, d=0.38, tilt_x=0.28, rot_y=0.06, dip=0.018)

    export_glb([p_left, p_right], os.path.join(OUT_DIR, "pillows.glb"))


# ---------------------------------------------------------------------------
# 3. Separate Puffy Duvet — Strict Non-Overlapping Clearance Outside Mattress & Frame
# ---------------------------------------------------------------------------

def smoothstep(edge0, edge1, x):
    t = max(0.0, min(1.0, (x - edge0) / (edge1 - edge0)))
    return t * t * (3.0 - 2.0 * t)


def fbm_wrinkles(x, z):
    w1 = 0.018 * math.sin(x * 3.9 + math.sin(z * 2.5) * 1.5) * math.cos(z * 2.8 + 0.4)
    w2 = 0.013 * math.sin(x * 7.6 - z * 5.2 + math.cos(x * 3.3) * 1.2)
    w3 = 0.008 * math.cos(x * 12.0 + z * 8.8 + math.sin(z * 5.0) * 1.1)
    w4 = 0.004 * math.sin(x * 19.5 - z * 15.0) * math.cos(z * 16.0 + x * 9.0)
    return w1 + w2 + w3 + w4


def bed_surface_clearance_y(px, pz):
    """
    Exact conservative upper envelope of Mattress + BedFrame at world (px, pz),
    used to guarantee the duvet's UNDERSIDE sits strictly above the bed with >= 8mm clearance
    when on top, or drapes cleanly outside the side/foot rails without intersecting!
    """
    # Mattress bounds: x in [-0.79..0.79], z in [-0.88..1.03], top ~ 0.519
    # BedFrame bounds: x in [-0.92..0.92], z in [-1.10..1.14], top ~ 0.300
    in_matt_x = abs(px) <= 0.805
    in_matt_z = -0.895 <= pz <= 1.045
    if in_matt_x and in_matt_z:
        dome = max(0.0, 1.0 - (px / 0.79) ** 2) * max(0.0, 1.0 - ((pz - 0.075) / 0.955) ** 2)
        # Smooth corner roll-off near mattress perimeter
        edge_x = max(0.0, abs(px) - 0.735) / 0.07
        edge_z = max(0.0, (pz - 0.975) / 0.07) if pz > 0.975 else 0.0
        drop_m = 0.052 * min(1.0, math.hypot(edge_x, edge_z) ** 2)
        return 0.506 + 0.014 * dome - drop_m
    if abs(px) <= 0.935 and -1.11 <= pz <= 1.155:
        return 0.302
    return 0.05


def build_blanket_glb():
    """
    Builds a separate, non-overlapping puffy striped duvet matching the reference photo:
    - Starts at z = -0.25 (cleanly in front of pillows, zero overlap)
    - Covers mattress top (width 1.58m, z up to 1.03m) and drapes naturally past
      the mattress edges down over the cream frame rails (outer x ~ +/-0.97m, y ~ 0.14..0.34m)
      so the duvet NEVER intersects the mattress or upholstered side rails!
    - Solidified with volumetric duvet thickness, computing bottom face first with
      strict positive clearance above bed_surface_clearance_y() and inflating TOP upward!
    """
    cols, rows = 86, 76
    total_w = 2.18   # Covers 1.58m mattress + generous side drape outside frame rails
    total_l = 1.54   # Covers z = -0.25 -> +1.03 + foot drape over foot rail
    z_top = -0.25
    matt_half_w = 0.835  # Slightly outside 0.79 mattress edge for clearance
    matt_foot_z = 1.065  # Slightly outside 1.03 mattress foot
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
                    pleat = 0.014 * math.sin(v * 20.0 + sgn_x * 1.1) * smoothstep(0.0, 0.22, hang)
                    # Flare smoothly outside 0.92m cream frame rail so side drape clears the rail cleanly!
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
                    pleat = 0.014 * math.sin(u * 24.0) * smoothstep(0.0, 0.22, hang)
                    # Flare smoothly outside 1.14m cream foot rail so foot drape clears the foot rail cleanly!
                    pz = 1.165 + hang * 0.14 + pleat
                    drop_z = edge_r + hang * 0.95

            drop = math.sqrt(drop_x * drop_x + drop_z * drop_z) if (drop_x > 0 and drop_z > 0) else max(drop_x, drop_z)
            # Base underside sits above mattress/frame envelope + 10mm clearance
            min_clear = bed_surface_clearance_y(px, pz) + 0.010
            drape_y = 0.518 - drop
            py = max(min_clear, drape_y)
            py = max(0.11, py)

            # Gentle underside lift in organic fold pockets (never pushes downward into mattress!)
            top_w = 1.0 - smoothstep(0.05, 0.24, drop)
            pocket = max(0.0, fbm_wrinkles(px, pz) + 0.014) * top_w * 0.55
            py += pocket

            bot_pts.append((px, py, pz))
            uv_pts.append((u * 2.0, v * 2.0))

    # Build top indices & compute underside surface normals to inflate UPWARD (+n * thickness)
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

            # Rich puffy loft on top + thick cozy folded top cuff (matching reference photo!)
            wrinkle_loft = max(0.0, fbm_wrinkles(p[0], p[2]) + 0.020) * (0.4 + 0.6 * edge_env)
            cuff_loft = 0.026 * math.exp(-((v - 0.05) / 0.05) ** 2) * (0.85 + 0.15 * math.sin(u * 10.0))
            thickness = 0.018 + 0.028 * edge_env + wrinkle_loft + cuff_loft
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

    blanket = MeshBuilder("BedBlanket", "duvet_striped")
    blanket.add_mesh_data(all_pts, all_uvs, all_idx)
    export_glb([blanket], os.path.join(OUT_DIR, "blanket.glb"))


# ---------------------------------------------------------------------------
# 4. Catalog-Grade 3D Digital Alarm Clock (Pole-Free Smooth Housing)
# ---------------------------------------------------------------------------

def build_alarm_clock_glb():
    w, h, d = 0.162, 0.094, 0.076
    body = MeshBuilder("ClockBody", "clock_cream")
    body.add_cube_rounded_box(0.0, h * 0.5 + 0.006, 0.0, w, h, d, radius=0.024, segs=12, uv_scale=1.0)

    for fx in (-0.052, 0.052):
        for fz in (-0.021, 0.021):
            body.add_lathe([(0.009, 0.0), (0.011, 0.004), (0.010, 0.009)], radial_segs=18, cx=fx, cy=0.0, cz=fz)

    face = MeshBuilder("ClockDisplayBack", "clock_display_bg")
    face.add_cube_rounded_box(0.0, h * 0.5 + 0.006, d * 0.5 - 0.002, w * 0.80, h * 0.72, 0.006, radius=0.014, segs=8)

    glass = MeshBuilder("ClockGlass", "clock_glass")
    glass.add_cube_rounded_box(0.0, h * 0.5 + 0.006, d * 0.5 + 0.0025, w * 0.81, h * 0.73, 0.004, radius=0.014, segs=8)

    snooze_btn = MeshBuilder("ClockSnoozeButton", "clock_cream")
    snooze_btn.add_cube_rounded_box(0.0, h + 0.0085, 0.0, 0.044, 0.012, 0.024, radius=0.005, segs=8)

    usb = MeshBuilder("ClockBackPort", "clock_port")
    usb.add_cube_rounded_box(0.0, 0.024, -d * 0.5 + 0.001, 0.040, 0.015, 0.004, radius=0.004, segs=6)

    export_glb([body, face, glass, snooze_btn, usb], os.path.join(OUT_DIR, "alarm_clock.glb"))


# ---------------------------------------------------------------------------
# 5. Oak Nightstand, Ceramic Table Lamp, Blush Vase & Sheer Pleated Curtains
# ---------------------------------------------------------------------------

def build_furniture_glb():
    # Two-drawer oak nightstand (height 0.53m)
    ns_wood = MeshBuilder("NightstandBody", "oak_wood")
    # Chamfered top slab
    ns_wood.add_cube_rounded_box(0.0, 0.515, 0.0, 0.52, 0.028, 0.45, radius=0.009, segs=8, uv_scale=1.5)
    # Main cabinet shell
    ns_wood.add_cube_rounded_box(0.0, 0.34, 0.0, 0.48, 0.32, 0.41, radius=0.008, segs=8, uv_scale=1.5)
    # Top & bottom recessed drawer fronts
    ns_wood.add_cube_rounded_box(0.0, 0.415, 0.206, 0.43, 0.125, 0.018, radius=0.005, segs=6, uv_scale=1.0)
    ns_wood.add_cube_rounded_box(0.0, 0.265, 0.206, 0.43, 0.135, 0.018, radius=0.005, segs=6, uv_scale=1.0)
    # 4 tapered oak legs
    for lx in (-0.19, 0.19):
        for lz in (-0.15, 0.15):
            ns_wood.add_lathe([(0.014, 0.0), (0.022, 0.19)], radial_segs=20, cx=lx, cy=0.0, cz=lz)

    ns_brass = MeshBuilder("NightstandHardware", "brushed_brass")
    ns_brass.add_cube_rounded_box(0.0, 0.415, 0.220, 0.072, 0.009, 0.012, radius=0.003, segs=5)
    ns_brass.add_cube_rounded_box(0.0, 0.265, 0.220, 0.072, 0.009, 0.012, radius=0.003, segs=5)

    # Ceramic stoneware & woven linen bedside lamp
    lamp_base = MeshBuilder("LampBase", "ceramic_ivory")
    lamp_base.add_lathe([
        (0.066, 0.0),
        (0.074, 0.018),
        (0.092, 0.078),
        (0.084, 0.145),
        (0.044, 0.205),
        (0.028, 0.230),
    ], radial_segs=42)

    lamp_neck = MeshBuilder("LampNeck", "brushed_brass")
    lamp_neck.add_lathe([(0.015, 0.225), (0.010, 0.265), (0.010, 0.305)], radial_segs=24)

    lamp_shade = MeshBuilder("LampShade", "lamp_linen")
    lamp_shade.add_lathe([
        (0.125, 0.275),
        (0.148, 0.275),
        (0.138, 0.355),
        (0.122, 0.455),
        (0.110, 0.455),
        (0.120, 0.355),
        (0.132, 0.285),
    ], radial_segs=48)

    # Small ceramic bud vase
    decor = MeshBuilder("CeramicVase", "ceramic_blush")
    decor.add_lathe([
        (0.030, 0.0),
        (0.042, 0.045),
        (0.035, 0.095),
        (0.016, 0.128),
        (0.021, 0.142),
        (0.014, 0.142),
    ], radial_segs=32)

    # Sheer translucent white curtains with rich irregular vertical fabric folds
    # Hanging from y=2.66 down to y=0.38 (just past the window sill & beside bed corner!)
    def build_curtain(name, seed):
        c_mesh = MeshBuilder(name, "curtain_sheer")
        cols, rows = 56, 30
        cw, ch = 1.05, 2.24

        def pos_fn(u, v):
            x = (u - 0.5) * cw
            y = -v * ch
            # Multi-harmonic natural sheer linen pleats (no robotic uniform sine)
            p1 = 0.026 * math.sin(u * 9.5 * math.tau + seed)
            p2 = 0.012 * math.sin(u * 4.5 * math.tau + v * 1.4 + seed * 2.1)
            p3 = 0.006 * math.cos(u * 17.0 * math.tau - v * 2.0)
            # Soft inward drape pull & bottom hem float
            z = (p1 + p2 + p3) * (0.65 + 0.45 * v)
            x += 0.012 * math.sin(v * math.pi) * (0.5 - u)
            return (x, y, z)

        c_mesh.add_grid(cols, rows, pos_fn, uv_fn=lambda u, v: (u * 2.0, v * 3.0), flip=False)
        return c_mesh

    curtain_l = build_curtain("CurtainLeft", seed=0.3)
    curtain_r = build_curtain("CurtainRight", seed=1.9)

    export_glb(
        [ns_wood, ns_brass, lamp_base, lamp_neck, lamp_shade, decor, curtain_l, curtain_r],
        os.path.join(OUT_DIR, "furniture.glb"),
    )


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    build_bed_glb()
    build_pillows_glb()
    build_blanket_glb()
    build_alarm_clock_glb()
    build_furniture_glb()
