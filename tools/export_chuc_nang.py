# -*- coding: utf-8 -*-
"""
Liệt kê MỌI chức năng hệ thống đang có, phân theo actor, ra Excel MỘT SHEET
trình bày giống docs/YEU_CAU_CHUC_NANG.xlsx (mỗi dòng 1 chức năng đọc như ticket).

    python tools/export_chuc_nang.py
    python tools/export_chuc_nang.py -o docs/CHUC_NANG_DA_CO.xlsx

Dữ liệu lấy từ code thật, không khai báo tay:
    backend/server.js                     -> prefix /api/... của từng file route
    backend/src/routes/<actor>/*.js       -> method + path + hàm xử lý + middleware
    frontend/src/pages/**/*.jsx           -> trang nào gọi service nào
    frontend/src/services/<actor>/*       -> service tương ứng module

Nhãn "Chức năng" sinh từ tên hàm + tên module theo bảng từ khoá cố định;
không suy đoán nghiệp vụ ngoài những gì tên hàm thể hiện.
"""

import argparse
import glob
import os
import re
import sys
from collections import OrderedDict

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

HEAD_BG = "1F3864"
TAG_BG = "5F6368"
SAMPLE_BG = "F1F3F5"
BAND_BG = "FBFCFE"
WARN_BG = "FFF2CC"
TIP_BG = "E8F1FF"
THIN = Side(style="thin", color="C9C9C9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
F_HEAD = Font(bold=True, color="FFFFFF", size=10)
F_BODY = Font(size=10)
F_TITLE = Font(bold=True, size=15, color="14213D")
F_H2 = Font(bold=True, size=11, color="1F3864")
F_SMALL = Font(size=9, color="595959")
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(wrap_text=True, vertical="center", horizontal="center")

ACTORS = OrderedDict([
    ("san", {"ten": "SÀN — quản trị (role admin)", "fe": "admin"}),
    ("khachsan", {"ten": "KHÁCH SẠN (role hotel)", "fe": "hotel"}),
])

# nhãn chức năng: khớp theo tên hàm xử lý (so khớp không phân biệt hoa/thường)
HANDLER_LABELS = [
    ("register", "Đăng ký tài khoản"),
    ("login", "Đăng nhập"),
    ("getaddress", "Xem địa chỉ"),
    ("updateaddress", "Cập nhật địa chỉ"),
    ("getprofile", "Xem hồ sơ"),
    ("updateprofile", "Cập nhật hồ sơ"),
    ("getleafnodes", "Lấy danh mục lá (cây)"),
    ("gettable", "Lấy bảng dữ liệu"),
    ("getcauhinhgia", "Xem cấu hình giá"),
    ("savegiamacdinh", "Lưu giá mặc định"),
    ("savedotgia", "Lưu đợt giá"),
    ("deletedotgia", "Xoá đợt giá"),
    ("bulkupdategia", "Cập nhật giá hàng loạt"),
    ("bulkupdatetien", "Cập nhật tiện nghi hàng loạt"),
    ("updatestatus", "Cập nhật trạng thái"),
    ("submitforapproval", "Gửi duyệt"),
    ("getbykhachsan", "Lấy phòng theo khách sạn"),
    ("getbyphong", "Lấy tiện nghi theo phòng"),
    ("createbulk", "Thêm hàng loạt"),
    ("updateorder", "Sắp xếp thứ tự"),
    ("updateamenityorder", "Sắp xếp tiện nghi"),
    ("updateimageorder", "Sắp xếp ảnh"),
    ("addimages", "Thêm ảnh"),
    ("removetien", "Gỡ tiện nghi khỏi phòng"),
    ("createcategory", "Thêm nhóm"),
    ("updatecategory", "Sửa nhóm"),
    ("deletecategory", "Xoá nhóm"),
    ("updatefee", "Cập nhật phí"),
    ("getallforadmin", "Danh sách cho quản trị"),
]

# tên tiếng Việt của module (chỉ là cách đọc lại tên file route, không thêm nghiệp vụ)
MODULE_NAMES = {
    "tinh": "tỉnh",
    "xa": "xã",
    "phong": "phòng",
    "khu": "khu",
    "tang": "tầng",
    "khunggio": "khung giờ",
    "giaphong": "giá phòng",
    "loaiphong": "loại phòng",
    "tiennghi": "tiện nghi",
    "tiennghiphong": "tiện nghi phòng",
    "khachsan": "khách sạn",
    "danhmucphong": "danh mục phòng",
    "danhmucdichvuks": "danh mục dịch vụ khách sạn",
    "magiamgiasan": "mã giảm giá sàn",
    "magiamgiakhachsan": "mã giảm giá khách sạn",
    "nganhang": "ngân hàng",
    "nganhdichvu": "ngành dịch vụ",
    "phichieckhau": "phí chiết khấu",
    "trangthaidon": "trạng thái đơn",
    "trangthailichtrinh": "trạng thái lịch trình",
    "trangthaiphong": "trạng thái phòng",
    "trangthaisanh": "trạng thái sảnh",
    "duyetphong": "duyệt phòng",
    "loaidichvuks": "loại dịch vụ khách sạn",
    "auth": "tài khoản",
}

# chỉ những nhãn chung chung này mới ghép thêm tên module; nhãn đã nêu rõ đối tượng thì giữ nguyên
APPEND_LABELS = {
    "Lấy danh sách", "Xem chi tiết", "Thêm mới", "Cập nhật", "Xoá",
    "Thêm hàng loạt", "Cập nhật một phần", "Xử lý hàng loạt",
    "Cập nhật trạng thái", "Danh sách cho quản trị", "Lấy bảng dữ liệu",
    "Thêm nhóm", "Sửa nhóm", "Xoá nhóm", "Sắp xếp thứ tự",
    "Cập nhật giá hàng loạt", "Cập nhật tiện nghi hàng loạt", "Gửi duyệt",
}

COLUMNS = [
    # tiêu đề, độ rộng, gợi ý khi bấm vào ô, ghi chú (comment) trên header
    ("#", 5, "", ""),
    ("Chức năng đã có — đọc như ticket", 92,
     "Mỗi dòng 1 chức năng đang chạy thật: tên chức năng — API — hàm xử lý — màn hình.",
     "Sinh tự động từ code, không khai báo tay.\n"
     "Ví dụ:\n"
     "Thêm mới tỉnh — POST /api/tinh, hàm create. Màn hình: TinhXaCRUD.\n\n"
     "Không có dòng nào là dự kiến hay đang làm dở."),
    ("Actor", 11, "admin = quản trị sàn, hotel = khách sạn.", "Lấy theo thư mục backend/src/routes/<actor>/."),
    ("Module", 20, "Tên file route, không có hậu tố Routes.", "Đọc từ backend/src/routes/."),
    ("Mức", 13, "API + UI = có API và có trang dùng; chỉ API = chưa có màn hình; chỉ UI = trang không gọi API.",
     "Cột này để lọc nhanh chỗ còn thiếu."),
    ("Xác thực", 10, "Có = route có verifyToken/requireRole.", "Không = ai biết URL cũng gọi được."),
    ("Màn hình", 44, "File .jsx có gọi service của module này.", "Nhiều dòng = nhiều trang cùng dùng module đó."),
    ("Ghi chú", 34, "Cảnh báo của chức năng: thiếu service, upload, trang ở actor khác...",
     "Chỉ ghi điều đọc được từ code."),
]

NCOL = len(COLUMNS)
RX_ROUTER = re.compile(r"router\.(get|post|put|patch|delete)\s*\(", re.I)


# ---------------------------------------------------------------- đọc code


def read_text(path):
    with open(path, encoding="utf-8", errors="replace") as fh:
        return fh.read()


def rel(path):
    return os.path.relpath(path, ROOT).replace("\\", "/")


def module_key(path):
    name = os.path.splitext(os.path.basename(path))[0]
    for suffix in ("Routes", "Controller", "Service", "Model"):
        if name.endswith(suffix):
            return name[: -len(suffix)]
    return name


def scan_to_close(text, start):
    """start = vị trí ngay sau dấu '('; trả vị trí dấu ')' đóng cặp."""
    depth, i, quote = 1, start, None
    while i < len(text):
        ch = text[i]
        if quote:
            if ch == "\\":
                i += 2
                continue
            if ch == quote:
                quote = None
        elif ch in "\"'`":
            quote = ch
        elif ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def split_top(text):
    """Tách tham số theo dấu phẩy ở mức ngoài cùng."""
    parts, buf, depth, quote = [], [], 0, None
    for ch in text:
        if quote:
            buf.append(ch)
            if ch == quote:
                quote = None
            continue
        if ch in "\"'`":
            quote = ch
            buf.append(ch)
        elif ch in "([{":
            depth += 1
            buf.append(ch)
        elif ch in ")]}":
            depth -= 1
            buf.append(ch)
        elif ch == "," and depth == 0:
            parts.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
    if buf:
        parts.append("".join(buf).strip())
    return [p for p in parts if p]


def parse_routes(path):
    text = read_text(path)
    out = []
    for m in RX_ROUTER.finditer(text):
        method = m.group(1).upper()
        close = scan_to_close(text, m.end())
        if close == -1:
            continue
        args = split_top(text[m.end():close])
        if not args:
            continue

        raw_path = args[0].strip()
        raw_path = raw_path.strip("'\"`")
        handler = args[-1]

        if "=>" in handler or handler.startswith("function"):
            handler_name = "(hàm nội tuyến trong route)"
        else:
            handler_name = handler.split(".")[-1].strip()

        middleware = [a for a in args[1:-1]]
        upload = any("upload." in a for a in middleware)
        out.append({
            "method": method,
            "path": raw_path,
            "handler": handler_name,
            "upload": upload,
        })
    return out


def load_mounts():
    text = read_text(os.path.join(ROOT, "backend", "server.js"))
    var_to_file = {}
    for var, spec in re.findall(
        r"const\s+(\w+)\s*=\s*require\(\s*['\"](\./src/routes/[^'\"]+)['\"]", text
    ):
        p = os.path.normpath(os.path.join(ROOT, "backend", spec))
        if not os.path.isfile(p) and os.path.isfile(p + ".js"):
            p += ".js"
        var_to_file[var] = p

    var_to_prefix = {}
    for prefix, var in re.findall(
        r"app\.use\(\s*['\"](/api[^'\"]*)['\"]\s*,\s*(\w+)", text
    ):
        var_to_prefix.setdefault(var, []).append(prefix)

    mounts = {}
    for var, p in var_to_file.items():
        mounts[os.path.normpath(p)] = var_to_prefix.get(var, [])
    return mounts


def load_pages():
    """
    module key (lowercase) -> [đường dẫn page].

    Cách dò, theo thứ tự ưu tiên:
      1. Page nằm trong frontend/src/pages/auth/<admin|hotel>/  -> module auth.
      2. Page import service của module và TÊN FILE chứa tên module.
      3. Không khớp tên file: chỉ nhận page mà service của module là import ĐẦU TIÊN
         (tránh nhận nhầm page chỉ dùng tỉnh/xã để đổ dropdown).
    Ghép service -> module qua tên file service; profileService -> auth
    vì API hồ sơ/địa chỉ nằm trong authRoutes của khách sạn.
    """
    service_module = {"profile": "auth"}

    def service_info(path):
        """services/<actor>/<name>Service.js -> (module key, actor)."""
        name = os.path.splitext(os.path.basename(path))[0]
        key = name[: -len("Service")] if name.endswith("Service") else name
        actor = path.replace("\\", "/").split("services/")[-1].split("/")[0]
        return service_module.get(key.lower(), key.lower()), actor

    # page -> [(module, actor service)] giữ thứ tự import
    page_modules = {}
    page_files = sorted(glob.glob(os.path.join(ROOT, "frontend", "src", "pages", "**", "*.jsx"), recursive=True))
    for path in page_files:
        text = read_text(path)
        page_modules[path] = [service_info(m) for m in
                              re.findall(r"(services/[^'\"]*?/\w+Service)['\"]", text)]

    pages = {}

    def add(key, path, actor):
        pages.setdefault(key, [])
        if path not in [p for p, _a in pages[key]]:
            pages[key].append((path, actor))

    # 1) page có TÊN FILE chứa tên module (TinhXaCRUD -> tinh, xa)
    for path, mods in page_modules.items():
        name = os.path.splitext(os.path.basename(path))[0].lower()
        for key, actor in mods:
            if key in name:
                add(key, path, actor)
    # 2) module KHÔNG có page trùng tên -> lấy mọi page dùng service đó ở import đầu
    named = set(pages)
    for path, mods in page_modules.items():
        if not mods:
            continue
        key, actor = mods[0]
        if key in named:
            continue
        add(key, path, actor)

    # 3) trang đăng nhập / đăng ký: thư mục pages/auth/<actor>/
    for actor, info in ACTORS.items():
        base = os.path.join(ROOT, "frontend", "src", "pages", "auth", info["fe"])
        for path in sorted(glob.glob(os.path.join(base, "*.jsx"))):
            add("auth", path, actor)
    return pages


def route_auth_guarded(route_path):
    return bool(re.search(r"\b(verifyToken|requireRole)\b", read_text(route_path)))


def controller_skips_service(route_path):
    """Controller require thẳng model, không có service."""
    text = read_text(route_path)
    m = re.search(r"require\(\s*['\"]([^'\"]*controllers/[^'\"]+)['\"]", text)
    if not m:
        return False
    ctrl = os.path.normpath(os.path.join(os.path.dirname(route_path), m.group(1)))
    for cand in (ctrl, ctrl + ".js"):
        if os.path.isfile(cand):
            ctrl_text = read_text(cand)
            return "/services/" not in ctrl_text and "/models/" in ctrl_text
    return False


# ---------------------------------------------------------------- nhãn


def label_for(method, path, handler):
    low = handler.lower()
    if "upload" in path.lower():
        return "Tải file lên"

    for key, label in HANDLER_LABELS:
        if key in low:
            return label

    if low.startswith("getall"):
        return "Lấy danh sách"
    if low.startswith("get") and ("byid" in low or path.rstrip("/").endswith(":id")):
        return "Xem chi tiết"
    if low.startswith("get"):
        return "Lấy dữ liệu"
    if low.startswith("create") or low.startswith("add"):
        return "Thêm mới"
    if low.startswith("update") or low.startswith("edit") or low.startswith("save"):
        return "Cập nhật"
    if low.startswith("delete") or low.startswith("remove"):
        return "Xoá"
    if low.startswith("upload"):
        return "Tải file lên"
    if low.startswith("bulk"):
        return "Xử lý hàng loạt"

    return {
        "GET": "Lấy dữ liệu",
        "POST": "Thêm / xử lý",
        "PUT": "Cập nhật",
        "PATCH": "Cập nhật một phần",
        "DELETE": "Xoá",
    }.get(method, method)


def function_text(label, module):
    """'Thêm mới' + 'tinh' -> 'Thêm mới tỉnh'. Nhãn đã nêu rõ đối tượng thì giữ nguyên."""
    if label not in APPEND_LABELS:
        return label
    name = MODULE_NAMES.get(module.lower())
    return f"{label} {name}" if name else label


# ---------------------------------------------------------------- gom dữ liệu


def page_actor(path):
    """frontend/src/pages/<actor>/... hoặc pages/auth/<actor>/... -> admin|hotel|None."""
    parts = rel(path).split("/")
    if len(parts) > 4 and parts[3] == "auth":
        return parts[4]
    if len(parts) > 3 and parts[3] in ("admin", "hotel"):
        return parts[3]
    return None


def collect():
    mounts = load_mounts()
    pages = load_pages()
    rows = []

    for actor in ACTORS:
        route_dir = os.path.join(ROOT, "backend", "src", "routes", actor)
        if not os.path.isdir(route_dir):
            continue
        for route_path in sorted(glob.glob(os.path.join(route_dir, "*.js"))):
            key = module_key(route_path)
            prefixes = mounts.get(os.path.normpath(route_path), [])
            guarded = route_auth_guarded(route_path)
            skip_service = controller_skips_service(route_path)

            candidates = sorted(pages.get(key.lower(), []), key=lambda c: rel(c[0]))
            if key.lower() == "auth":
                # auth có ở cả 2 actor: chỉ lấy page dùng service auth của đúng actor
                candidates = [c for c in candidates if c[1] == actor]
            page_text = "\n".join(rel(p) for p, _a in candidates)
            other_folder = [p for p, _a in candidates
                            if page_actor(p) != ACTORS[actor]["fe"]]

            for r in parse_routes(route_path):
                base = prefixes[0] if prefixes else ""
                sub = r["path"]
                full = base + ("" if sub in ("", "/") else sub)

                note = []
                if not prefixes:
                    note.append("chưa mount trong server.js")
                if r["upload"]:
                    note.append("có upload file")
                if "nội tuyến" in r["handler"]:
                    note.append("handler viết ngay trong route")
                if skip_service:
                    note.append("controller gọi thẳng model (thiếu service)")
                if other_folder:
                    note.append("màn hình nằm ở thư mục actor khác")

                rows.append({
                    "actor": actor,
                    "module": key,
                    "label": function_text(label_for(r["method"], r["path"], r["handler"]), key),
                    "method": r["method"],
                    "api": full or "(chưa mount)",
                    "handler": r["handler"],
                    "page": page_text,
                    "guarded": "Có" if guarded else "Không",
                    "note": "; ".join(note),
                })
    return rows, pages


def other_screens(pages, rows):
    """Trang FE không gắn module API nào (dashboard, trang chủ, 404...)."""
    used = set()
    for r in rows:
        if r["page"]:
            used.update(p for p in r["page"].split("\n") if p)
    out = {}
    for actor, info in ACTORS.items():
        base = os.path.join(ROOT, "frontend", "src", "pages", info["fe"])
        for path in sorted(glob.glob(os.path.join(base, "*.jsx"))):
            if rel(path) not in used:
                out.setdefault(actor, []).append(rel(path))
    return out


# ---------------------------------------------------------------- ghi Excel


def short_pages(page_text):
    names = [os.path.splitext(os.path.basename(p))[0]
             for p in page_text.split("\n") if p]
    return names


def ticket_line(it):
    """1 dòng đọc như ticket: 'Thêm mới tỉnh — POST /api/tinh, hàm create. Màn hình: TinhXaCRUD'."""
    parts = [f"{it['label']} — {it['method']} {it['api']}"]
    if it.get("handler") and "nội tuyến" not in it["handler"]:
        parts[0] += f", hàm {it['handler']}"
    pages = short_pages(it["page"])
    if pages:
        parts.append("Màn hình: " + ", ".join(pages))
    else:
        parts.append("chưa có màn hình nào gọi API này")
    return ". ".join(parts) + "."


def build(wb, rows, pages, screens):
    ws = wb.active
    ws.title = "Chức năng đã có"

    n_api = len(rows)
    n_ui = sum(len(v) for v in screens.values())
    n_route_files = len(glob.glob(os.path.join(ROOT, "backend", "src", "routes", "*", "*.js")))
    n_page = len({p for r in rows for p in r["page"].split("\n") if p}) + n_ui
    n_open = sum(1 for r in rows if r["guarded"] == "Không")

    ws["A1"] = "CÁC CHỨC NĂNG HỆ THỐNG ĐANG CÓ — phân theo actor"
    ws["A1"].font = F_TITLE
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=NCOL)
    ws.row_dimensions[1].height = 30

    ws["A2"] = (
        f"Mỗi dòng = 1 chức năng đang chạy thật. {n_api} API · {n_route_files} file route · "
        f"{len(ACTORS)} actor · {n_page} trang. "
        f"Chưa có màn hình: {sum(1 for r in rows if not r['page'])} API. "
        f"Chưa có xác thực: {n_open}/{n_api} API. "
        "Cách đọc + tổng hợp + danh sách màn hình ở cuối sheet."
    )
    ws["A2"].font = Font(size=10, color="3C4043")
    ws["A2"].alignment = Alignment(wrap_text=True, vertical="center")
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=NCOL)
    ws.row_dimensions[2].height = 34

    # header
    header_row = 3
    for i, (name, width, prompt, note) in enumerate(COLUMNS, start=1):
        cell = ws.cell(row=header_row, column=i, value=name)
        cell.font = F_HEAD
        cell.fill = PatternFill("solid", fgColor=HEAD_BG if i == 2 else TAG_BG)
        cell.alignment = CENTER
        cell.border = BORDER
        ws.column_dimensions[get_column_letter(i)].width = width
        if note:
            cell.comment = Comment(note, "AI")
            cell.comment.width = 320
            cell.comment.height = 110
    ws.row_dimensions[header_row].height = 42

    items = []
    for actor in ACTORS:
        for it in rows:
            if it["actor"] == actor:
                items.append(dict(it, muc="API + UI" if it["page"] else "chỉ API"))
        for path in screens.get(actor, []):
            name = os.path.splitext(os.path.basename(path))[0]
            items.append({
                "actor": actor, "module": "", "label": f"Màn hình {name}",
                "method": "", "api": "", "handler": "", "page": path,
                "guarded": "", "muc": "chỉ UI",
                "note": "trang tĩnh, không gọi service nào",
            })

    r = header_row + 1
    start = r
    for idx, it in enumerate(items):
        band = BAND_BG if idx % 2 else "FFFFFF"
        text = ticket_line(it) if it["muc"] != "chỉ UI" else (
            f"Màn hình {os.path.splitext(os.path.basename(it['page']))[0]} — "
            "trang chỉ có giao diện, không gọi service/API nào."
        )
        values = [idx + 1, text, it["actor"], it["module"], it["muc"],
                  it["guarded"] or "—", it["page"], it["note"]]

        for c, value in enumerate(values, start=1):
            cell = ws.cell(row=r, column=c, value=value)
            cell.font = F_BODY
            cell.border = BORDER
            cell.fill = PatternFill("solid", fgColor=band)
            cell.alignment = WRAP if c in (2, 7, 8) else CENTER
        ws.cell(row=r, column=1).font = F_SMALL

        if it["muc"] == "chỉ API":
            ws.cell(row=r, column=5).fill = PatternFill("solid", fgColor=WARN_BG)
            ws.cell(row=r, column=7).fill = PatternFill("solid", fgColor=WARN_BG)
        if it["muc"] == "chỉ UI":
            ws.cell(row=r, column=5).fill = PatternFill("solid", fgColor=SAMPLE_BG)

        longest_page = max((len(p) for p in it["page"].split("\n")), default=0)
        lines = max((len(text) + 87) // 88,
                    (longest_page + 41) // 42,
                    it["page"].count("\n") + 1 if it["page"] else 1)
        ws.row_dimensions[r].height = max(32, 16 * lines + 4)
        r += 1

    end = r - 1
    ws.auto_filter.ref = f"A{header_row}:{get_column_letter(NCOL)}{end}"
    ws.freeze_panes = f"C{header_row + 1}"
    ws.sheet_view.zoomScale = 95
    ws.sheet_view.showGridLines = False

    build_help(ws, end + 2, rows, screens, n_api, n_open)
    return ws, n_api


def build_help(ws, row, rows, screens, n_api, n_open):
    r = row

    ws.cell(row=r, column=1, value="ĐỌC FILE NÀY THẾ NÀO").font = F_H2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    r += 1

    tips = [
        "Mỗi dòng = 1 endpoint thật trong backend/src/routes. Không có dòng nào là dự kiến.",
        "Cột “Chức năng” đọc như ticket: tên chức năng — method + API — hàm xử lý — màn hình đang gọi.",
        "“Mức” = API + UI (đủ) · chỉ API (có backend, chưa có trang) · chỉ UI (trang không gọi API).",
        "“Xác thực” = Không: file route không có verifyToken/requireRole, ai biết URL cũng gọi được.",
        "Màn hình nằm ở thư mục actor khác: API của actor này nhưng trang FE nằm trong pages/ của actor kia.",
        "Muốn thêm/sửa chức năng: mở docs/YEU_CAU_CHUC_NANG.xlsx, mỗi việc một dòng rồi báo AI đọc phiếu.",
    ]
    for tip in tips:
        cell = ws.cell(row=r, column=1, value="•  " + tip)
        cell.font = F_BODY
        cell.alignment = Alignment(wrap_text=True, vertical="center")
        cell.fill = PatternFill("solid", fgColor=TIP_BG)
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
        ws.row_dimensions[r].height = 20
        r += 1

    r += 1
    ws.cell(row=r, column=1, value="TỔNG HỢP THEO ACTOR").font = F_H2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    r += 1

    for i, name in enumerate(["Actor", "Số API", "Có màn hình", "Chưa màn hình",
                              "Chưa xác thực", "Trang"], start=1):
        cell = ws.cell(row=r, column=i, value=name)
        cell.font = F_HEAD
        cell.fill = PatternFill("solid", fgColor=HEAD_BG)
        cell.alignment = CENTER
        cell.border = BORDER
    r += 1

    for actor, info in ACTORS.items():
        own = [x for x in rows if x["actor"] == actor]
        values = [
            info["ten"],
            len(own),
            sum(1 for x in own if x["page"]),
            sum(1 for x in own if not x["page"]),
            sum(1 for x in own if x["guarded"] == "Không"),
            len({p for x in own for p in x["page"].split("\n") if p}) + len(screens.get(actor, [])),
        ]
        for c, value in enumerate(values, start=1):
            cell = ws.cell(row=r, column=c, value=value)
            cell.font = F_BODY
            cell.border = BORDER
            cell.alignment = WRAP if c == 1 else CENTER
        r += 1

    total = ["TỔNG", n_api,
             sum(1 for x in rows if x["page"]),
             sum(1 for x in rows if not x["page"]),
             n_open,
             len({p for x in rows for p in x["page"].split("\n") if p})
             + sum(len(v) for v in screens.values())]
    for c, value in enumerate(total, start=1):
        cell = ws.cell(row=r, column=c, value=value)
        cell.font = Font(bold=True, size=10)
        cell.border = BORDER
        cell.alignment = WRAP if c == 1 else CENTER
    r += 2

    ws.cell(row=r, column=1, value="MÀN HÌNH ĐANG CÓ").font = F_H2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    r += 1

    for i, name in enumerate(["STT", "Màn hình", "Actor", "API dùng", "Ghi chú"], start=1):
        cell = ws.cell(row=r, column=i, value=name)
        cell.font = F_HEAD
        cell.fill = PatternFill("solid", fgColor=HEAD_BG)
        cell.alignment = CENTER
        cell.border = BORDER
    ws.merge_cells(start_row=r, start_column=5, end_row=r, end_column=NCOL)
    r += 1

    stats = {}
    for it in rows:
        for path in it["page"].split("\n"):
            if path:
                stats.setdefault(path, {"n": 0, "modules": set()})
                stats[path]["n"] += 1
                stats[path]["modules"].add(it["module"])
    for actor, names in screens.items():
        for path in names:
            stats.setdefault(path, {"n": 0, "modules": set()})

    module_actor = {}
    for it in rows:
        module_actor.setdefault(it["module"].lower(), set()).add(it["actor"])

    for idx, path in enumerate(sorted(stats, key=lambda p: (page_actor(p) or "", p)), start=1):
        info = stats[path]
        owners = set()
        for module in info["modules"]:
            owners |= module_actor.get(module.lower(), set())
        folder_actor = {"admin": "san", "hotel": "khachsan"}.get(page_actor(path) or "", "")
        owner = next(iter(owners)) if len(owners) == 1 else folder_actor
        values = [
            idx,
            path,
            owner,
            ", ".join(sorted(info["modules"])) or "—",
            f"{info['n']} API" if info["n"] else "không gọi API nào",
        ]
        for c, value in enumerate(values, start=1):
            cell = ws.cell(row=r, column=c, value=value)
            cell.font = F_BODY
            cell.border = BORDER
            cell.alignment = WRAP if c == 2 else CENTER
        ws.merge_cells(start_row=r, start_column=5, end_row=r, end_column=NCOL)
        if not info["n"]:
            ws.cell(row=r, column=5).fill = PatternFill("solid", fgColor=SAMPLE_BG)
        ws.row_dimensions[r].height = 24
        r += 1

    return ws


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Liệt kê chức năng đã có ra Excel")
    parser.add_argument("-o", "--output", default="docs/CHUC_NANG_DA_CO.xlsx")
    args = parser.parse_args()

    rows, pages = collect()
    screens = other_screens(pages, rows)
    wb = Workbook()
    ws, n_api = build(wb, rows, pages, screens)

    out = os.path.join(ROOT, args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    try:
        wb.save(out)
    except PermissionError:
        raise SystemExit(f"File đang mở trong Excel, không ghi được: {args.output}")

    per_actor = {a: sum(1 for r in rows if r["actor"] == a) for a in ACTORS}
    print(f"OK  ->  {args.output}")
    print(f"    API: {n_api}  ({', '.join(f'{k}={v}' for k, v in per_actor.items())})")
    print(f"    module: {len({r['module'] for r in rows})} | trang khác: "
          f"{sum(len(v) for v in screens.values())} | sheet: 1")
    print(f"    API chưa có giao diện: {sum(1 for r in rows if not r['page'])}")


if __name__ == "__main__":
    main()
