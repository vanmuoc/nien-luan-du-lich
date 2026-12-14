# -*- coding: utf-8 -*-
"""
Chuyển tài liệu Markdown (.md) sang Excel (.xlsx) để đọc/tracking.

Cách dùng:
    python tools/md_to_xlsx.py docs/YEU_CAU_KY_THUAT.md
    python tools/md_to_xlsx.py docs/khac.md -o docs/khac.xlsx

Cấu trúc workbook:
    - Tổng quan     : metadata + mục lục + thống kê
    - Quy tắc       : các bảng có cột "Mã" (dạng bảng quy tắc), lọc được
    - Nợ kỹ thuật   : chương 13, nhóm theo P0..P3
    - Checklist     : các mục [ ] trong tài liệu
    - Danh mục UC   : mỗi file docs/use-cases/UC-*.md một dòng
    - Luồng         : các bước A/B/E của mọi UC
    - Hợp đồng dữ liệu : trường vào/ra của mọi UC
    - Truy vết      : UC → API → bảng DB → file BE/FE → quy tắc
    - <Chương>      : mỗi chương một sheet, chứa toàn bộ bảng của chương
"""

import argparse
import os
import re
import sys
from datetime import datetime

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

# ---------------------------------------------------------------- styles

COLOR_HEADER = "1F3864"
COLOR_TITLE = "D9E2F3"
COLOR_MUST = "FFE0B2"
COLOR_BAN = "FFC7CE"
COLOR_SHOULD = "FFF2CC"
COLOR_META = "F2F2F2"

THIN = Side(style="thin", color="BFBFBF")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

F_HEADER = Font(bold=True, color="FFFFFF", size=10)
F_TITLE = Font(bold=True, color="1F3864", size=11)
F_BODY = Font(size=10)
F_META_KEY = Font(bold=True, size=10)

WRAP = Alignment(wrap_text=True, vertical="top")
WRAP_CENTER = Alignment(wrap_text=True, vertical="center", horizontal="center")


# ---------------------------------------------------------------- parsing


def split_row(row: str):
    """Tách một dòng bảng markdown thành các ô."""
    row = row.strip()
    if row.startswith("|"):
        row = row[1:]
    if row.endswith("|"):
        row = row[:-1]
    row = row.replace("\\|", "\u0001")  # bảo toàn pipe escape
    cells = [c.strip().replace("\u0001", "|") for c in row.split("|")]
    return cells


def is_separator(cells):
    if not cells:
        return False
    return all(re.fullmatch(r":?-{2,}:?", c.strip()) for c in cells if c.strip() != "")


def chapter_number(title: str):
    m = re.match(r"^§?\s*(\d+)\.\s", title)
    return m.group(1) if m else None


def new_chapter(num, title):
    return {"num": num, "title": title, "tables": [], "checks": [], "flow": []}


def parse_markdown(path: str, label: str = None):
    """Đọc một file .md thành danh sách chương.

    Mỗi chương giữ: `tables` (bảng), `checks` (mục [ ]) và `flow` (thứ tự gốc
    của bảng và bullet) để dựng lại bản mirror trung thực.
    """
    with open(path, encoding="utf-8") as fh:
        lines = fh.read().splitlines()

    title = ""
    chapters = []
    cur = new_chapter(None, "Mở đầu")
    h3 = ""
    in_fence = False
    pending = {"section": "", "items": []}
    i = 0

    def flush_items():
        if pending["items"]:
            cur["flow"].append(("items", {"section": pending["section"], "items": list(pending["items"])}))
            pending["items"].clear()
        pending["section"] = ""

    while i < len(lines):
        raw = lines[i]
        s = raw.strip()

        if s.startswith("```"):
            in_fence = not in_fence
            i += 1
            continue

        if in_fence:
            m = re.match(r"^\s*\[ \]\s+(.+)$", raw)
            if m:
                cur["checks"].append({"section": h3 or cur["title"], "text": m.group(1).strip()})
            i += 1
            continue

        if raw.startswith("# ") and not title:
            title = raw[2:].strip()
            i += 1
            continue

        if raw.startswith("## "):
            flush_items()
            if cur["tables"] or cur["checks"] or cur["flow"]:
                chapters.append(cur)
            cur = new_chapter(chapter_number(raw[3:]), raw[3:].strip())
            h3 = ""
            i += 1
            continue

        if raw.startswith("### "):
            flush_items()
            h3 = raw[4:].strip()
            i += 1
            continue

        if raw.startswith("|"):
            flush_items()
            block = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                block.append(lines[i])
                i += 1
            rows = [split_row(b) for b in block]
            if len(rows) >= 2 and is_separator(rows[1]):
                width = len(rows[0])
                data = []
                for r in rows[2:]:
                    r = r + [""] * (width - len(r))
                    data.append(r[:width])
                table = {"h3": h3, "header": rows[0], "rows": data}
                cur["tables"].append(table)
                cur["flow"].append(("table", table))
            continue

        if re.match(r"^\s*-\s*\[ \]\s+", raw):
            m = re.match(r"^\s*-\s*\[ \]\s+(.+)$", raw)
            cur["checks"].append({"section": h3 or cur["title"], "text": m.group(1).strip()})
            i += 1
            continue

        m = re.match(r"^(\s*)(?:[-*]|\d+\.)\s+(.+)$", raw)
        if m and len(m.group(1)) <= 2:
            section = h3 or cur["title"]
            if pending["items"] and pending["section"] != section:
                flush_items()
            pending["section"] = section
            pending["items"].append(m.group(2).strip())
            i += 1
            continue

        if s and not s.startswith(("-", ">", "|")):
            flush_items()

        i += 1

    flush_items()
    if cur["tables"] or cur["checks"] or cur["flow"]:
        chapters.append(cur)

    return {"label": label or os.path.basename(path), "path": path, "title": title, "chapters": chapters}


# ---------------------------------------------------------------- helpers


def clean_md(text: str) -> str:
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    return text.replace("`", "")


def safe_text(value) -> str:
    text = "" if value is None else str(value)
    text = clean_md(text)
    if text.startswith("=") or text.startswith("+") or text.startswith("-"):
        if text[:1] in "=+-" and len(text) > 1:
            text = "'" + text
    return text


def level_of(text: str) -> str:
    low = text.lower()
    if "must not" in low:
        return "CẤM"
    if low.strip().startswith(("cấm", "không được", "không tự")):
        return "CẤM"
    if "must" in low or "bắt buộc" in low:
        return "BẮT BUỘC"
    if "cấm" in low:
        return "CẤM"
    if "should" in low or "nên" in low:
        return "NÊN"
    if "có thể" in low or "tùy chọn" in low:
        return "TÙY CHỌN"
    return "—"


NORMATIVE_HEADERS = ("quy tắc", "yêu cầu", "nguyên tắc", "trách nhiệm", "chỉ tiêu")

LEVEL_COLORS = {
    "CẤM": COLOR_BAN,
    "BẮT BUỘC": COLOR_MUST,
    "NÊN": COLOR_SHOULD,
    "MỤC TIÊU": "DDEBF7",
}


def chapter_name(ch) -> str:
    clean = re.sub(r"^\d+\.\s*", "", ch["title"])
    return f'{ch["num"]}. {clean}' if ch["num"] else ch["title"]


def count_rules(ch) -> int:
    return sum(
        1
        for t in ch["tables"]
        if t["header"] and t["header"][0].strip().lower() == "mã"
    )


def classify(content: str, header_text: str) -> str:
    """Ưu tiên mức ghi ở tiêu đề bảng, rồi marker trong nội dung, cuối cùng mặc định."""
    head = header_text.lower()
    if "mục tiêu" in head or "slo" in head:
        return "MỤC TIÊU"
    if "bắt buộc" in head:
        return "BẮT BUỘC"
    level = level_of(content + " " + header_text)
    if level != "—":
        return level
    if any(key in head for key in NORMATIVE_HEADERS):
        return "BẮT BUỘC"
    return "—"


def unique_sheet_name(wb: Workbook, name: str) -> str:
    cleaned = re.sub(r"[\[\]:*?/\\]", "-", name).strip() or "Sheet"
    cleaned = cleaned[:31]
    existing = {ws.title.lower() for ws in wb.worksheets}
    candidate = cleaned
    n = 2
    while candidate.lower() in existing:
        suffix = f" ({n})"
        candidate = cleaned[: 31 - len(suffix)] + suffix
        n += 1
    return candidate


def write_header(ws, row_idx, headers, widths=None):
    for col, head in enumerate(headers, start=1):
        cell = ws.cell(row=row_idx, column=col, value=safe_text(head))
        cell.fill = PatternFill("solid", fgColor=COLOR_HEADER)
        cell.font = F_HEADER
        cell.alignment = WRAP_CENTER
        cell.border = BORDER
    if widths:
        for col, width in enumerate(widths, start=1):
            ws.column_dimensions[get_column_letter(col)].width = width


def write_rows(ws, start_row, rows, widths=None):
    r = start_row
    for row in rows:
        for col, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=col, value=safe_text(value))
            cell.font = F_BODY
            cell.alignment = WRAP
            cell.border = BORDER
        r += 1
    return r


def auto_width(ws, headers, rows, min_w=10, max_w=55):
    for col in range(1, len(headers) + 1):
        longest = len(str(headers[col - 1]))
        for row in rows[:400]:
            if col <= len(row):
                longest = max(longest, min(len(str(row[col - 1])), max_w))
        ws.column_dimensions[get_column_letter(col)].width = max(min_w, min(longest + 2, max_w))


# ---------------------------------------------------------------- sheets


def sheet_overview(wb, docs, stats):
    ws = wb.active
    ws.title = "Tổng quan"

    ws["A1"] = safe_text("BỘ QUY TẮC AI DÙNG KHI CODE")
    ws["A1"].font = Font(bold=True, size=14, color="1F3864")
    ws.merge_cells("A1:F1")

    meta = [
        ("Xuất lúc", datetime.now().strftime("%Y-%m-%d %H:%M:%S")),
        ("Số nguồn", len(docs)),
        ("Số chương", stats["chapters"]),
        ("Số bảng", stats["tables"]),
        ("Số quy tắc", stats["rules"]),
        ("Trong đó CẤM", stats["ban"]),
        ("Trong đó BẮT BUỘC", stats["must"]),
        ("Số mục checklist", stats["checks"]),
        ("Số use case", stats.get("ucs", 0)),
    ]
    r = 3
    for key, value in meta:
        k = ws.cell(row=r, column=1, value=key)
        k.font = F_META_KEY
        k.fill = PatternFill("solid", fgColor=COLOR_META)
        k.border = BORDER
        v = ws.cell(row=r, column=2, value=safe_text(value))
        v.font = F_BODY
        v.border = BORDER
        r += 1

    r += 1
    ws.cell(row=r, column=1, value="Nguồn dữ liệu").font = F_TITLE
    r += 1
    write_header(ws, r, ["Nguồn", "File", "Nạp khi nào", "Số chương", "Số bảng", "Số quy tắc", "Checklist"],
                 [22, 34, 24, 11, 10, 12, 10])
    r += 1
    for d in docs:
        auto = d["label"].lower().startswith("agents")
        row = [
            d["label"],
            os.path.basename(d["path"]),
            "Tự động mỗi phiên" if auto else "Đọc khi cần",
            len([c for c in d["chapters"] if c["num"]]),
            sum(len(c["tables"]) for c in d["chapters"]),
            sum(count_rules(c) for c in d["chapters"]),
            sum(len(c["checks"]) for c in d["chapters"]),
        ]
        for col, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=col, value=safe_text(value))
            cell.font = F_BODY
            cell.alignment = WRAP
            cell.border = BORDER
        r += 1

    r += 1
    ws.cell(row=r, column=1, value="Mục lục").font = F_TITLE
    r += 1
    write_header(ws, r, ["Nguồn", "Chương", "Tên chương", "Số bảng", "Số quy tắc", "Checklist"],
                 [22, 10, 55, 10, 12, 10])
    r += 1
    for d in docs:
        for ch in d["chapters"]:
            row = [d["label"], ch["num"] or "-", ch["title"], len(ch["tables"]), count_rules(ch), len(ch["checks"])]
            for col, value in enumerate(row, start=1):
                cell = ws.cell(row=r, column=col, value=safe_text(value))
                cell.font = F_BODY
                cell.alignment = WRAP
                cell.border = BORDER
            r += 1

    ws.column_dimensions["A"].width = 24
    ws.column_dimensions["B"].width = 34
    ws.column_dimensions["C"].width = 45
    ws.column_dimensions["D"].width = 12
    ws.column_dimensions["E"].width = 12
    ws.column_dimensions["F"].width = 12
    ws.freeze_panes = "A3"


def sheet_rules(wb, docs):
    ws = wb.create_sheet("Quy tắc")
    headers = ["Mã", "Nguồn", "Chương", "Mục", "Mức", "Nội dung quy tắc", "Ghi chú / Cách kiểm"]
    rows = []
    for d in docs:
        for ch in d["chapters"]:
            for table in ch["tables"]:
                if not table["header"] or table["header"][0].strip().lower() != "mã":
                    continue
                for r in table["rows"]:
                    if not r or not r[0].strip():
                        continue
                    content = r[1] if len(r) > 1 else ""
                    note = " | ".join(x for x in r[2:] if x)
                    rows.append([
                        r[0],
                        d["label"],
                        chapter_name(ch),
                        table["h3"],
                        classify(content, " ".join(table["header"])),
                        content,
                        note,
                    ])

    write_header(ws, 1, headers, [13, 24, 30, 30, 13, 62, 40])
    end = write_rows(ws, 2, rows)

    for row_idx in range(2, end):
        lvl = ws.cell(row=row_idx, column=5).value
        fill = LEVEL_COLORS.get(lvl)
        if fill:
            ws.cell(row=row_idx, column=5).fill = PatternFill("solid", fgColor=fill)

    ws.auto_filter.ref = f"A1:G{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_debt(wb, docs):
    ws = wb.create_sheet("Nợ kỹ thuật")
    headers = ["Ưu tiên", "#", "Vị trí", "Vấn đề", "Cách sửa", "Nghiệm thu"]
    rows = []
    for d in docs:
        for ch in d["chapters"]:
            if ch["num"] != "13":
                continue
            for table in ch["tables"]:
                priority = table["h3"].split("—")[0].strip() if "—" in table["h3"] else table["h3"]
                header = [h.strip().lower() for h in table["header"]]

                def pick(row, name, header=header):
                    return row[header.index(name)] if name in header and header.index(name) < len(row) else ""

                for r in table["rows"]:
                    if not r:
                        continue
                    rows.append([
                        priority,
                        pick(r, "#"),
                        pick(r, "vị trí"),
                        pick(r, "vấn đề"),
                        pick(r, "cách sửa"),
                        pick(r, "nghiệm thu"),
                    ])

    write_header(ws, 1, headers, [14, 6, 45, 55, 55, 40])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        p = str(ws.cell(row=row_idx, column=1).value)
        if p.startswith("P0"):
            ws.cell(row=row_idx, column=1).fill = PatternFill("solid", fgColor=COLOR_BAN)
        elif p.startswith("P1"):
            ws.cell(row=row_idx, column=1).fill = PatternFill("solid", fgColor=COLOR_MUST)
    ws.auto_filter.ref = f"A1:F{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_checklist(wb, docs):
    ws = wb.create_sheet("Checklist")
    headers = ["STT", "Nguồn", "Chương", "Mục", "Nội dung", "Đã làm"]
    rows = []
    n = 1
    for d in docs:
        for ch in d["chapters"]:
            for check in ch["checks"]:
                rows.append([n, d["label"], chapter_name(ch), check["section"], check["text"], "[ ]"])
                n += 1

    write_header(ws, 1, headers, [6, 22, 30, 30, 70, 10])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        ws.cell(row=row_idx, column=6).alignment = WRAP_CENTER
    ws.auto_filter.ref = f"A1:F{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_chapter(wb, ch):
    clean_title = re.sub(r"^\d+\.\s*", "", ch["title"])
    prefix = f'{ch["num"]} - ' if ch["num"] else ""
    ws = wb.create_sheet(unique_sheet_name(wb, prefix + clean_title))

    ws["A1"] = safe_text(ch["title"])
    ws["A1"].font = Font(bold=True, size=13, color="1F3864")
    ws.merge_cells("A1:F1")

    r = 3
    for idx, table in enumerate(ch["tables"], start=1):
        label = table["h3"] or f"Bảng {idx}"
        ws.cell(row=r, column=1, value=f"▸ {label}").font = F_TITLE
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=max(len(table["header"]), 2))
        r += 1
        write_header(ws, r, table["header"])
        r += 1
        r = write_rows(ws, r, table["rows"])
        r += 2

    if ch["tables"]:
        auto_width(ws, ch["tables"][0]["header"], [row for t in ch["tables"] for row in t["rows"]])
    ws.freeze_panes = "A3"


def sheet_flat(wb, doc, sheet_title):
    """Trải toàn bộ một tài liệu ngắn thành bảng phẳng: Chương | Mục | Nội dung | Mức."""
    ws = wb.create_sheet(unique_sheet_name(wb, sheet_title))
    headers = ["Chương", "Mục", "Nội dung", "Mức"]
    rows = []
    for ch in doc["chapters"]:
        default_section = chapter_name(ch)
        for kind, payload in ch["flow"]:
            if kind == "items":
                section = payload["section"]
                section = "" if section == ch["title"] else section
                for item in payload["items"]:
                    rows.append([default_section, section, "• " + item,
                                 classify(item, "quy tắc")])
            else:
                section = payload["h3"]
                section = "" if section == ch["title"] else section
                for row in payload["rows"]:
                    text = " | ".join(cell for cell in row if cell)
                    if not text:
                        continue
                    rows.append([default_section, section, text, classify(text, "quy tắc")])

    write_header(ws, 1, headers, [24, 34, 95, 13])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        lvl = ws.cell(row=row_idx, column=4).value
        fill = LEVEL_COLORS.get(lvl)
        if fill:
            ws.cell(row=row_idx, column=4).fill = PatternFill("solid", fgColor=fill)
    ws.auto_filter.ref = f"A1:D{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


# ---------------------------------------------------------------- use cases

UC_SKIP = {"readme.md", "_template.md"}


def load_use_cases(base):
    """Đọc mọi file UC trong thư mục (bỏ README và template)."""
    if not base or not os.path.isdir(base):
        return []
    names = sorted(
        n for n in os.listdir(base)
        if n.lower().endswith(".md") and n.lower() not in UC_SKIP
    )
    return [parse_markdown(os.path.join(base, n), label="use-case") for n in names]


def uc_chapters(doc):
    return {ch["num"]: ch for ch in doc["chapters"] if ch["num"]}


def uc_meta(doc):
    ch = uc_chapters(doc).get("0")
    if not ch:
        return {}
    for table in ch["tables"]:
        head = [h.strip().lower() for h in table["header"][:2]]
        if head in (["trường", "giá trị"], ["mục", "giá trị"]):
            return {clean_md(r[0]): clean_md(r[1]) for r in table["rows"] if len(r) >= 2}
    return {}


def col(table, name, default=None):
    """Vị trí cột theo tên tiêu đề (không phân biệt hoa/thường, bỏ backtick)."""
    target = clean_md(name).strip().lower()
    for idx, head in enumerate(table["header"]):
        if clean_md(head).strip().lower() == target:
            return idx
    return default


def cell(row, idx):
    if idx is None or idx >= len(row):
        return ""
    return row[idx]


def uc_title(doc):
    title = doc["title"] or ""
    if "—" in title:
        return title.split("—", 1)[1].strip()
    return title


def uc_id(doc, meta):
    return meta.get("ID") or (doc["title"] or "").split("—")[0].strip()


def sheet_uc_index(wb, uc_docs):
    ws = wb.create_sheet("Danh mục UC")
    headers = ["UC", "Tên", "Actor", "Entity", "Bảng DB", "API", "Màn hình", "Trạng thái", "Phiên bản", "Số quy tắc"]
    rows = []
    for doc in uc_docs:
        meta = uc_meta(doc)
        rules = meta.get("Quy tắc liên quan", "")
        rows.append([
            uc_id(doc, meta),
            uc_title(doc),
            meta.get("Actor", ""),
            meta.get("Entity", ""),
            meta.get("Bảng DB", ""),
            meta.get("API", ""),
            meta.get("Màn hình", ""),
            meta.get("Trạng thái", ""),
            meta.get("Phiên bản", ""),
            len([x for x in rules.split(",") if x.strip()]),
        ])

    write_header(ws, 1, headers, [20, 30, 22, 26, 18, 30, 46, 12, 10, 11])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        status = str(ws.cell(row=row_idx, column=8).value)
        fill = {"draft": COLOR_SHOULD, "approved": "DDEBF7",
                "implemented": "E2EFDA", "deprecated": COLOR_META}.get(status)
        if fill:
            ws.cell(row=row_idx, column=8).fill = PatternFill("solid", fgColor=fill)
    ws.auto_filter.ref = f"A1:J{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_uc_flows(wb, uc_docs):
    ws = wb.create_sheet("Luồng")
    headers = ["UC", "Mã bước", "Loại", "Nội dung", "Kết quả / HTTP / code"]
    rows = []
    for doc in uc_docs:
        meta = uc_meta(doc)
        uid = uc_id(doc, meta)
        chs = uc_chapters(doc)

        for num, kind in (("6", "Chính"), ("7", "Thay thế"), ("8", "Lỗi")):
            ch = chs.get(num)
            if not ch:
                continue
            for table in ch["tables"]:
                i_step = col(table, "Bước", col(table, "Mã", 0))
                for r in table["rows"]:
                    step = cell(r, i_step)
                    if not step:
                        continue
                    if num == "6":
                        actor = cell(r, col(table, "Actor"))
                        action = cell(r, col(table, "Hành động"))
                        result = cell(r, col(table, "Kết quả"))
                        content = f"{actor}: {action}" if actor else action
                    elif num == "7":
                        content = cell(r, col(table, "Khi nào"))
                        result = cell(r, col(table, "Hành vi"))
                    else:
                        content = cell(r, col(table, "Điều kiện"))
                        http = cell(r, col(table, "HTTP"))
                        code = cell(r, col(table, "code"))
                        msg = cell(r, col(table, "Message hiển thị", col(table, "Message")))
                        result = " · ".join(x for x in (http, code, msg) if x)
                    rows.append([uid, step, kind, content, result])

    write_header(ws, 1, headers, [20, 10, 12, 62, 48])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        kind = str(ws.cell(row=row_idx, column=3).value)
        fill = {"Chính": "E2EFDA", "Thay thế": COLOR_SHOULD, "Lỗi": COLOR_BAN}.get(kind)
        if fill:
            ws.cell(row=row_idx, column=3).fill = PatternFill("solid", fgColor=fill)
    ws.auto_filter.ref = f"A1:E{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_uc_contracts(wb, uc_docs):
    ws = wb.create_sheet("Hợp đồng dữ liệu")
    headers = ["UC", "Hướng", "Trường", "Kiểu", "Bắt buộc", "Ràng buộc / Ghi chú", "Ví dụ"]
    rows = []
    for doc in uc_docs:
        meta = uc_meta(doc)
        uid = uc_id(doc, meta)
        chs = uc_chapters(doc)

        ch_in = chs.get("4")
        if ch_in:
            for table in ch_in["tables"]:
                if col(table, "Trường") is None:
                    continue
                for r in table["rows"]:
                    name = cell(r, col(table, "Trường"))
                    if not name:
                        continue
                    rows.append([
                        uid, "vào", name,
                        cell(r, col(table, "Kiểu")),
                        cell(r, col(table, "Bắt buộc")),
                        cell(r, col(table, "Ràng buộc")),
                        cell(r, col(table, "Ví dụ")),
                    ])

        ch_out = chs.get("5")
        if ch_out:
            for table in ch_out["tables"]:
                if col(table, "Trường") is None:
                    continue
                for r in table["rows"]:
                    name = cell(r, col(table, "Trường"))
                    if not name:
                        continue
                    rows.append([
                        uid, "ra", name,
                        cell(r, col(table, "Kiểu")),
                        "-",
                        cell(r, col(table, "Ghi chú")),
                        "-",
                    ])

    write_header(ws, 1, headers, [20, 9, 30, 16, 11, 62, 30])
    end = write_rows(ws, 2, rows)
    for row_idx in range(2, end):
        side = str(ws.cell(row=row_idx, column=2).value)
        if side == "ra":
            ws.cell(row=row_idx, column=2).fill = PatternFill("solid", fgColor="E2EFDA")
        elif side == "vào":
            ws.cell(row=row_idx, column=2).fill = PatternFill("solid", fgColor=COLOR_SHOULD)
    ws.auto_filter.ref = f"A1:G{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


def sheet_uc_trace(wb, uc_docs):
    ws = wb.create_sheet("Truy vết")
    headers = ["UC", "API", "Bảng DB", "Chuỗi file BE", "Chuỗi file FE", "Quy tắc", "Trạng thái"]
    be_layers = ("Route", "Controller", "Validator", "Service", "Model")
    rows = []
    for doc in uc_docs:
        meta = uc_meta(doc)
        uid = uc_id(doc, meta)
        ch = uc_chapters(doc).get("9")

        be_chain, fe_chain = [], []
        if ch:
            for table in ch["tables"]:
                for r in table["rows"]:
                    layer = cell(r, col(table, "Lớp", 0)).strip()
                    path = cell(r, col(table, "File", 1)).strip()
                    if not layer or not path:
                        continue
                    name = os.path.basename(path.split("·")[0].strip())
                    if layer in be_layers:
                        be_chain.append(name)
                    elif layer.upper().startswith("FE"):
                        fe_chain.append(name)

        rows.append([
            uid,
            meta.get("API", ""),
            meta.get("Bảng DB", ""),
            " → ".join(be_chain),
            " → ".join(fe_chain),
            meta.get("Quy tắc liên quan", ""),
            meta.get("Trạng thái", ""),
        ])

    write_header(ws, 1, headers, [20, 30, 20, 52, 44, 46, 12])
    end = write_rows(ws, 2, rows)
    ws.auto_filter.ref = f"A1:G{max(end - 1, 1)}"
    ws.freeze_panes = "A2"
    return len(rows)


# ---------------------------------------------------------------- main


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Xuất Markdown sang Excel")
    parser.add_argument("sources", nargs="+", help="Một hoặc nhiều file .md (gộp vào cùng một workbook)")
    parser.add_argument("-o", "--output", help="Đường dẫn file .xlsx")
    parser.add_argument("--uc-dir", default="docs/use-cases",
                        help="Thư mục chứa use case (mặc định docs/use-cases)")
    args = parser.parse_args()

    for src in args.sources:
        if not os.path.isfile(src):
            raise SystemExit(f"Không tìm thấy file: {src}")

    out = args.output or os.path.splitext(args.sources[0])[0] + ".xlsx"
    docs = [parse_markdown(p) for p in args.sources]
    uc_docs = load_use_cases(args.uc_dir)

    stats = {
        "chapters": sum(len([c for c in d["chapters"] if c["num"]]) for d in docs),
        "tables": sum(len(c["tables"]) for d in docs for c in d["chapters"]),
        "checks": sum(len(c["checks"]) for d in docs for c in d["chapters"]),
        "rules": 0,
        "ban": 0,
        "must": 0,
        "ucs": len(uc_docs),
    }
    for d in docs:
        for ch in d["chapters"]:
            for t in ch["tables"]:
                if t["header"] and t["header"][0].strip().lower() == "mã":
                    for r in t["rows"]:
                        if r and r[0].strip():
                            lvl = classify((r[1] if len(r) > 1 else ""), " ".join(t["header"]))
                            stats["rules"] += 1
                            stats["ban"] += lvl == "CẤM"
                            stats["must"] += lvl == "BẮT BUỘC"

    wb = Workbook()
    sheet_overview(wb, docs, stats)
    sheet_rules(wb, docs)
    for d in docs:
        if d["label"].lower().startswith("agents"):
            sheet_flat(wb, d, "AGENTS - luật luôn nạp")
    sheet_debt(wb, docs)
    sheet_checklist(wb, docs)
    if uc_docs:
        sheet_uc_index(wb, uc_docs)
        sheet_uc_flows(wb, uc_docs)
        sheet_uc_contracts(wb, uc_docs)
        sheet_uc_trace(wb, uc_docs)
    for d in docs:
        if d["label"].lower().startswith("agents"):
            continue
        for ch in d["chapters"]:
            if ch["tables"]:
                sheet_chapter(wb, ch)

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    try:
        wb.save(out)
    except PermissionError:
        lock = os.path.join(os.path.dirname(os.path.abspath(out)), "~$" + os.path.basename(out))
        if os.path.exists(lock):
            raise SystemExit(
                f"File đang mở trong Excel, không ghi được: {out}\n"
                f"  -> Đóng file đó rồi chạy lại lệnh này."
            )
        raise SystemExit(f"Không có quyền ghi file: {out}")

    print(f"OK  ->  {out}")
    print(f"    quy tắc: {stats['rules']} (CẤM {stats['ban']}, BẮT BUỘC {stats['must']})")
    print(f"    bảng: {stats['tables']} | checklist: {stats['checks']} | use case: {stats['ucs']} | sheet: {len(wb.worksheets)}")


if __name__ == "__main__":
    main()
