# -*- coding: utf-8 -*-
"""
Xuất bản đồ ACTOR (sàn / khách sạn) ra Excel.

Dữ liệu lấy trực tiếp từ cây file, không khai báo tay:
    backend/server.js                 -> API prefix của từng route
    backend/src/routes/<actor>/*.js   -> module
    require(...) trong route/controller/service -> chuỗi phụ thuộc thật
    frontend/src/services/<actor>/*   -> service FE
    frontend/src/pages/<admin|hotel>  -> page FE
    docs/use-cases/UC-*.md            -> use case theo actor

Cách dùng:
    python tools/export_actor.py
    python tools/export_actor.py -o docs/ACTOR.xlsx
"""

import argparse
import glob
import os
import re
import sys

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

COLOR_HEADER = "1F3864"
COLOR_META = "F2F2F2"
COLOR_BAD = "FFC7CE"
COLOR_WARN = "FFE0B2"
COLOR_OK = "E2EFDA"

THIN = Side(style="thin", color="BFBFBF")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
F_HEADER = Font(bold=True, color="FFFFFF", size=10)
F_BODY = Font(size=10)
F_TITLE = Font(bold=True, size=13, color="1F3864")
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(wrap_text=True, vertical="center", horizontal="center")

REQUIRE_RE = re.compile(r"require\(\s*['\"]([^'\"]+)['\"]\s*\)")

ACTORS = {
    "san": {
        "ten": "Quản trị sàn",
        "role": "admin",
        "login": "/admin/login",
        "fe_dir": "admin",
        "be_dir": "backend/src",
    },
    "khachsan": {
        "ten": "Khách sạn",
        "role": "hotel",
        "login": "/hotel/login",
        "fe_dir": "hotel",
        "be_dir": "backend/src",
    },
}


# ---------------------------------------------------------------- helpers


def rel(path):
    return os.path.relpath(path, ROOT).replace("\\", "/")


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def resolve(cur_file, spec):
    """Đổi './x/y' thành đường dẫn file thật, trả None nếu không tồn tại."""
    if not spec.startswith("."):
        return None
    base = os.path.normpath(os.path.join(os.path.dirname(cur_file), spec))
    for candidate in (base, base + ".js", os.path.join(base, "index.js")):
        if os.path.isfile(candidate):
            return candidate
    return None


def first_require(path, keyword):
    """Lấy require đầu tiên có chứa keyword (vd: '/controllers/')."""
    for spec in REQUIRE_RE.findall(read_text(path)):
        if keyword in spec.replace("\\", "/"):
            return spec
    return None


def pick_require(path, keyword, key):
    """Chọn require khớp tên module; không có thì lấy cái đầu tiên.

    Trả (spec, file, khớp_tên, số_ứng_viên). Một file có thể require nhiều model
    (vd phiChiecKhauController require cả nganhDichVuModel và phiChiecKhauModel).
    """
    specs = [
        s for s in REQUIRE_RE.findall(read_text(path))
        if keyword in s.replace("\\", "/")
    ]
    found = [(s, resolve(path, s)) for s in specs]
    found = [(s, t) for s, t in found if t]
    for spec, target in found:
        if module_key(target).lower() == key.lower():
            return spec, target, True, len(found)
    if found:
        return found[0][0], found[0][1], False, len(found)
    return (specs[0] if specs else None), None, False, 0


def module_key(filename):
    name = os.path.splitext(os.path.basename(filename))[0]
    for suffix in ("Routes", "Controller", "Service", "Model"):
        if name.endswith(suffix):
            return name[: -len(suffix)]
    return name


def header(ws, row, cols, widths=None):
    for i, text in enumerate(cols, start=1):
        cell = ws.cell(row=row, column=i, value=text)
        cell.fill = PatternFill("solid", fgColor=COLOR_HEADER)
        cell.font = F_HEADER
        cell.alignment = CENTER
        cell.border = BORDER
    if widths:
        for i, w in enumerate(widths, start=1):
            ws.column_dimensions[get_column_letter(i)].width = w


def rows_out(ws, start, rows):
    r = start
    for row in rows:
        for i, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=i, value="" if value is None else str(value))
            cell.font = F_BODY
            cell.alignment = WRAP
            cell.border = BORDER
        r += 1
    return r


def paint(ws, col, start, end, mapping):
    for r in range(start, end):
        value = str(ws.cell(row=r, column=col).value)
        fill = mapping.get(value)
        if fill:
            ws.cell(row=r, column=col).fill = PatternFill("solid", fgColor=fill)


# ---------------------------------------------------------------- data


def load_mounts():
    """Đọc server.js: biến route -> (actor, file, các API prefix)."""
    server = os.path.join(ROOT, "backend", "server.js")
    text = read_text(server)

    var_to_file = {}
    for var, spec in re.findall(
        r"const\s+(\w+)\s*=\s*require\(\s*['\"](\./src/routes/[^'\"]+)['\"]", text
    ):
        path = os.path.normpath(os.path.join(ROOT, "backend", spec))
        if not os.path.isfile(path) and os.path.isfile(path + ".js"):
            path += ".js"
        var_to_file[var] = path
    var_to_prefix = {}
    for prefix, var in re.findall(r"app\.use\(\s*['\"](/api[^'\"]*)['\"]\s*,\s*(\w+)", text):
        var_to_prefix.setdefault(var, []).append(prefix)

    mounts = {}
    for var, path in var_to_file.items():
        if not os.path.isfile(path):
            continue
        mounts[path] = {
            "prefixes": var_to_prefix.get(var, []),
            "var": var,
        }
    return mounts


def fe_files(actor):
    base = os.path.join(ROOT, "frontend", "src", "services", actor)
    if not os.path.isdir(base):
        return {}
    return {module_key(f).lower(): f for f in glob.glob(os.path.join(base, "*.js"))}


def fe_pages():
    """Map page -> module, suy ra từ import service thật trong từng page.

    Trả {module_key_lower: [{"path", "folder"}]}.
    Không đoán theo tên file: KhuTangCRUD.jsx import cả khuService và tangService.
    """
    out = {}
    for folder in ("admin", "hotel"):
        base = os.path.join(ROOT, "frontend", "src", "pages", folder)
        if not os.path.isdir(base):
            continue
        for path in sorted(glob.glob(os.path.join(base, "*.jsx"))):
            text = read_text(path)
            keys = {
                name[: -len("Service")].lower()
                for name in re.findall(r"/(\w+Service)['\"]", text)
            }
            for key in keys:
                out.setdefault(key, []).append({"path": path, "folder": folder})
    return out


def find_page(key, actor, pages):
    """Page của module, ưu tiên page nằm đúng thư mục actor."""
    own = ACTORS[actor]["fe_dir"]
    cands = pages.get(key.lower(), [])
    for cand in cands:
        if cand["folder"] == own:
            return cand["path"], cand["folder"]
    for cand in cands:
        return cand["path"], cand["folder"]
    return None, None


def load_modules(all_pages):
    mounts = load_mounts()
    modules = []

    for actor in ACTORS:
        route_dir = os.path.join(ROOT, "backend", "src", "routes", actor)
        if not os.path.isdir(route_dir):
            continue
        services_fe = fe_files(actor)
        pages_fe = all_pages

        for route_path in sorted(glob.glob(os.path.join(route_dir, "*.js"))):
            key = module_key(route_path)

            chain = {"controller": None, "service": None, "model": None}
            missing = []
            broken_at = None
            direct_model = False
            model_ambiguous = False

            spec = first_require(route_path, "/controllers/")
            controller = resolve(route_path, spec) if spec else None
            if spec and not controller:
                broken_at = "controller"
                missing.append(rel(os.path.normpath(os.path.join(os.path.dirname(route_path), spec))))
            chain["controller"] = controller

            if controller:
                spec2, service, _, _ = pick_require(controller, "/services/", key)
                if spec2 and not service:
                    broken_at = broken_at or "service"
                    missing.append(rel(os.path.normpath(os.path.join(os.path.dirname(controller), spec2))))
                chain["service"] = service

                if service:
                    spec3, model, model_match, model_count = pick_require(service, "/models/", key)
                    if spec3 and not model:
                        broken_at = broken_at or "model"
                        missing.append(rel(os.path.normpath(os.path.join(os.path.dirname(service), spec3))))
                    chain["model"] = model
                    model_ambiguous = bool(model) and not model_match and model_count > 1
                else:
                    spec3, model, model_match, model_count = pick_require(controller, "/models/", key)
                    if spec3:
                        direct_model = True
                        chain["model"] = model
                        model_ambiguous = bool(model) and not model_match and model_count > 1

            fe_service = services_fe.get(key.lower())
            page, page_owner = (None, None)
            if key.lower() == "auth":
                cand = os.path.join(
                    ROOT, "frontend", "src", "pages", "auth", ACTORS[actor]["fe_dir"], "Login.jsx"
                )
                if os.path.isfile(cand):
                    page, page_owner = cand, ACTORS[actor]["fe_dir"]
            else:
                page, page_owner = find_page(key, actor, pages_fe)

            modules.append({
                "actor": actor,
                "key": key,
                "route": route_path,
                "controller": controller,
                "service": chain["service"],
                "model": chain["model"],
                "missing": missing,
                "broken_at": broken_at,
                "prefixes": mounts.get(os.path.normpath(route_path), {}).get("prefixes", []),
                "mounted": os.path.normpath(route_path) in mounts,
                "fe_service": fe_service,
                "fe_page": page,
                "fe_page_owner": page_owner,
                "direct_model": direct_model,
                "model_ambiguous": model_ambiguous,
            })

    return modules


def load_use_cases():
    out = []
    for path in sorted(glob.glob(os.path.join(ROOT, "docs", "use-cases", "UC-*.md"))):
        meta = {}
        for line in read_text(path).splitlines():
            m = re.match(r"^\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$", line)
            if m and m.group(1) not in ("Trường", "---"):
                meta[m.group(1)] = m.group(2).replace("`", "").strip()
        out.append({
            "file": os.path.basename(path),
            "id": meta.get("ID", os.path.basename(path)),
            "actor": meta.get("Actor", ""),
            "api": meta.get("API", ""),
            "table": meta.get("Bảng DB", ""),
            "screen": meta.get("Màn hình", ""),
            "status": meta.get("Trạng thái", ""),
            "rules": meta.get("Quy tắc liên quan", ""),
        })
    return out


# ---------------------------------------------------------------- sheets


def sheet_overview(wb, modules, ucs):
    ws = wb.active
    ws.title = "Tổng quan"
    ws["A1"] = "BẢN ĐỒ ACTOR — SÀN / KHÁCH SẠN"
    ws["A1"].font = F_TITLE
    ws.merge_cells("A1:I1")
    ws["A2"] = "Nguồn: cây file thật (backend/src, frontend/src, server.js). Không khai báo tay."
    ws["A2"].font = Font(size=9, italic=True, color="808080")
    ws.merge_cells("A2:I2")

    header(ws, 4, ["Actor", "Vai trò", "Role JWT", "BE module", "Thiếu file", "Nhảy lớp",
                   "FE service", "FE page", "Use case"],
           [14, 18, 10, 10, 10, 10, 10, 10, 10])
    r = 5
    totals = [0, 0, 0, 0, 0, 0]
    for actor in ACTORS:
        items = [m for m in modules if m["actor"] == actor]
        broken = sum(1 for m in items if m["missing"])
        skipped = sum(1 for m in items if m["direct_model"])
        fe_svc = sum(1 for m in items if m["fe_service"])
        fe_page = sum(1 for m in items if m["fe_page"])
        uc_count = sum(1 for u in ucs if actor == "san" and "admin" in u["actor"]
                       or actor == "khachsan" and "hotel" in u["actor"])
        row = [actor, ACTORS[actor]["ten"], ACTORS[actor]["role"], len(items),
               broken, skipped, fe_svc, fe_page, uc_count]
        for i, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=i, value=value)
            cell.font = F_BODY
            cell.border = BORDER
            cell.alignment = WRAP
        if broken:
            ws.cell(row=r, column=5).fill = PatternFill("solid", fgColor=COLOR_BAD)
        if skipped:
            ws.cell(row=r, column=6).fill = PatternFill("solid", fgColor=COLOR_WARN)
        totals = [a + b for a, b in zip(totals, [1, 0, 0, len(items), broken, skipped])]
        r += 1

    r += 1
    ws.cell(row=r, column=1, value="Tổng").font = Font(bold=True, size=10)
    for i, value in enumerate(["", "", "", totals[3], totals[4], totals[5]], start=1):
        cell = ws.cell(row=r, column=i, value=value)
        cell.font = Font(bold=True, size=10)
        cell.border = BORDER

    r += 2
    ws.cell(row=r, column=1, value="Sheet").font = Font(bold=True, size=11, color="1F3864")
    r += 1
    header(ws, r, ["Sheet", "Nội dung"])
    r += 1
    guide = [
        ("Actor", "Định nghĩa từng actor: role JWT, trang đăng nhập, thư mục BE/FE"),
        ("Module", "Mỗi route = 1 module; chuỗi route → controller → service → model thật"),
        ("Vấn đề", "P0/P1/P2: thiếu file, nhảy lớp, chưa mount, lệch tên, thiếu service FE"),
        ("FE", "Service và page phía frontend; cột 'Thư mục page' cho biết page thuộc admin hay hotel"),
        ("Use case", "UC hiện có, lọc theo actor"),
    ]
    rows_out(ws, r, guide)
    return ws


def sheet_actors(wb, modules):
    ws = wb.create_sheet("Actor")
    header(ws, 1, ["Actor", "Vai trò", "Role JWT", "Đăng nhập", "Thư mục BE", "Thư mục FE", "Module"],
           [14, 20, 12, 18, 30, 34, 10])
    rows = []
    for actor, info in ACTORS.items():
        count = sum(1 for m in modules if m["actor"] == actor)
        rows.append([
            actor, info["ten"], info["role"], info["login"],
            f"backend/src/*/{actor}", f"frontend/src/{{services,pages}}/{info['fe_dir']}", count,
        ])
    rows_out(ws, 2, rows)


def sheet_modules(wb, modules):
    ws = wb.create_sheet("Module")
    header(ws, 1,
           ["Actor", "Module", "API prefix", "Route", "Controller", "Service", "Model", "Đủ lớp?", "Thiếu"],
           [12, 24, 26, 40, 40, 40, 40, 10, 40])

    rows = []
    for m in modules:
        layers = [m["route"], m["controller"], m["service"], m["model"]]
        filled = sum(1 for x in layers if x)
        rows.append([
            m["actor"], m["key"],
            ", ".join(m["prefixes"]) if m["prefixes"] else ("(chưa mount)" if not m["mounted"] else ""),
            rel(m["route"]),
            rel(m["controller"]) if m["controller"] else "✗ thiếu",
            rel(m["service"]) if m["service"] else "✗ thiếu (controller gọi thẳng model)",
            (rel(m["model"]) if m["model"] else "✗ thiếu")
            + ("  ← controller gọi trực tiếp" if m["direct_model"] else "")
            + ("  (? service require nhiều model)" if m["model_ambiguous"] else ""),
            f"{filled}/4",
            "; ".join(m["missing"]),
        ])

    end = rows_out(ws, 2, rows)
    paint(ws, 8, 2, end, {"4/4": COLOR_OK, "3/4": COLOR_WARN, "2/4": COLOR_WARN,
                          "1/4": COLOR_BAD, "0/4": COLOR_BAD})
    ws.auto_filter.ref = f"A1:I{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def systemic_issues(modules):
    """Vấn đề toàn cục, tính từ cây file (không khai báo tay)."""
    out = []

    route_files = glob.glob(os.path.join(ROOT, "backend", "src", "routes", "*", "*.js"))
    guarded = [p for p in route_files if re.search(r"\b(verifyToken|requireRole)\b", read_text(p))]
    if route_files:
        out.append([
            "P0", "(toàn cục)", "backend/src/routes",
            "Không route nào có middleware xác thực",
            f"{len(guarded)}/{len(route_files)} file route có verifyToken/requireRole "
            f"→ mọi API ghi dữ liệu đang mở công khai",
        ])

    for folder in ("middlewares", "validators", "shared"):
        path = os.path.join(ROOT, "backend", "src", folder)
        if not os.path.isdir(path):
            out.append([
                "P1", "(toàn cục)", f"backend/src/{folder}",
                "Thư mục lớp dùng chung chưa tồn tại",
                "theo §15.5/§7.8 tài liệu: validate(fn), verifyToken, requireRole, AppError, respond",
            ])

    return out


def sheet_issues(wb, modules):
    ws = wb.create_sheet("Vấn đề")
    header(ws, 1, ["Mức", "Actor", "Vị trí", "Vấn đề", "Bằng chứng"],
           [8, 12, 46, 46, 60])

    issues = systemic_issues(modules)
    for m in modules:
        if m["broken_at"]:
            issues.append(["P0", m["actor"],
                           rel(m["route"]),
                           f"require tới {m['broken_at']} không tồn tại",
                           "; ".join(m["missing"])])
        elif m["missing"]:
            issues.append(["P1", m["actor"], rel(m["route"]),
                           "Thiếu file trong chuỗi phụ thuộc", "; ".join(m["missing"])])

        if not m["mounted"]:
            issues.append(["P1", m["actor"], rel(m["route"]),
                           "Route chưa mount trong server.js",
                           f"module {m['key']}"])

        if len(m["prefixes"]) > 1:
            issues.append(["P2", m["actor"], rel(m["route"]),
                           "Cùng một route mount nhiều prefix",
                           ", ".join(m["prefixes"])])

        if m["direct_model"]:
            issues.append(["P1", m["actor"], rel(m["controller"]),
                           "Controller gọi thẳng Model — vi phạm ARCH-01 (nhảy lớp)",
                           f"không có service; require trực tiếp {os.path.basename(m['model'])}"])
        elif m["route"] and not m["service"]:
            issues.append(["P1", m["actor"], rel(m["route"]),
                           "Module thiếu lớp service",
                           "controller không require service nào"])

        if m["model_ambiguous"]:
            issues.append(["P2", m["actor"], rel(m["service"] or m["controller"]),
                           "Không xác định được model của module",
                           "file require nhiều model, không model nào trùng tên module; "
                           f"đang hiển thị {os.path.basename(m['model'])}"])

        if not m["fe_service"]:
            issues.append(["P2", m["actor"], rel(m["route"]),
                           "Chưa có service FE cùng tên module",
                           f"thiếu frontend/src/services/{m['actor']}/{m['key']}Service.js"])

        if m["fe_page"] and m["fe_page_owner"] != ACTORS[m["actor"]]["fe_dir"]:
            issues.append(["P2", m["actor"], rel(m["fe_page"]),
                           "Page nằm ở thư mục actor khác",
                           f"module {m['key']} của {m['actor']} nhưng page ở pages/{m['fe_page_owner']}"])

    # title khác tên file: route trangThaiLichTrinh* nhưng controller trangLichTrinh*
    for m in modules:
        if m["controller"]:
            if module_key(m["controller"]).lower() != m["key"].lower():
                issues.append(["P2", m["actor"], rel(m["controller"]),
                               "Tên controller lệch tên module",
                               f"module {m['key']} nhưng controller {module_key(m['controller'])}"])

    # model có nhưng không service nào dùng
    used_models = set()
    for m in modules:
        if m["model"]:
            used_models.add(os.path.normpath(m["model"]))
    for path in glob.glob(os.path.join(ROOT, "backend", "src", "models", "*", "*.js")):
        if os.path.normpath(path) not in used_models:
            issues.append(["P2", os.path.basename(os.path.dirname(path)), rel(path),
                           "Model không được service nào dùng",
                           "không thấy require tới file này trong chuỗi route"]

                           )

    order = {"P0": 0, "P1": 1, "P2": 2}
    issues.sort(key=lambda x: (order.get(x[0], 9), x[1], x[2]))

    end = rows_out(ws, 2, issues)
    paint(ws, 1, 2, end, {"P0": COLOR_BAD, "P1": COLOR_WARN, "P2": COLOR_META})
    ws.auto_filter.ref = f"A1:E{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(issues)


def sheet_fe(wb, modules):
    ws = wb.create_sheet("FE")
    header(ws, 1, ["Actor", "Module", "Service FE", "Page FE", "Thư mục page", "Có service?", "Có page?"],
           [12, 24, 46, 46, 14, 12, 12])
    rows = []
    for m in modules:
        owner = m.get("fe_page_owner") or ""
        rows.append([
            m["actor"], m["key"],
            rel(m["fe_service"]) if m["fe_service"] else "✗ thiếu",
            rel(m["fe_page"]) if m["fe_page"] else "✗ thiếu",
            (f"pages/{owner}" if owner else "✗ thiếu"),
            "Có" if m["fe_service"] else "Không",
            "Có" if m["fe_page"] else "Không",
        ])
    end = rows_out(ws, 2, rows)
    paint(ws, 6, 2, end, {"Có": COLOR_OK, "Không": COLOR_BAD})
    paint(ws, 7, 2, end, {"Có": COLOR_OK, "Không": COLOR_WARN})
    ws.auto_filter.ref = f"A1:G{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_uc(wb, ucs):
    ws = wb.create_sheet("Use case")
    header(ws, 1, ["UC", "Actor", "API", "Bảng DB", "Màn hình", "Trạng thái", "Quy tắc", "File"],
           [22, 22, 26, 16, 44, 12, 46, 26])
    rows = [[u["id"], u["actor"], u["api"], u["table"], u["screen"], u["status"], u["rules"], u["file"]]
            for u in ucs]
    end = rows_out(ws, 2, rows)
    paint(ws, 6, 2, end, {"draft": COLOR_WARN, "approved": "DDEBF7",
                          "implemented": COLOR_OK, "deprecated": COLOR_META})
    ws.auto_filter.ref = f"A1:H{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


# ---------------------------------------------------------------- main


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Xuất bản đồ actor ra Excel")
    parser.add_argument("-o", "--output", default="docs/ACTOR.xlsx")
    args = parser.parse_args()

    modules = load_modules(fe_pages())
    ucs = load_use_cases()

    wb = Workbook()
    sheet_overview(wb, modules, ucs)
    sheet_actors(wb, modules)
    sheet_modules(wb, modules)
    n_issues = sheet_issues(wb, modules)
    sheet_fe(wb, modules)
    sheet_uc(wb, ucs)

    out = os.path.join(ROOT, args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    try:
        wb.save(out)
    except PermissionError:
        raise SystemExit(f"File đang mở trong Excel, không ghi được: {args.output}")

    broken = sum(1 for m in modules if m["broken_at"])
    print(f"OK  ->  {args.output}")
    print(f"    module: {len(modules)} | thiếu file: {broken} | vấn đề: {n_issues} | use case: {len(ucs)}")
    print(f"    sheet: {len(wb.worksheets)}")


if __name__ == "__main__":
    main()
