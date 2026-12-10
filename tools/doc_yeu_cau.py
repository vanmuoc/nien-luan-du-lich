# -*- coding: utf-8 -*-
"""
Đọc phiếu yêu cầu (1 sheet, văn bản tự do) và in bản tóm tắt để triển khai.

    python tools/doc_yeu_cau.py
    python tools/doc_yeu_cau.py -i docs/YEU_CAU_CHUC_NANG.xlsx
    python tools/doc_yeu_cau.py -o docs/YEU_CAU_CHUC_NANG.md

Bỏ qua dòng ví dụ (cột # ghi VD1, VD2...) và dòng trống.
Không tự suy diễn: giữ nguyên câu người dùng viết, chỉ thêm tag nếu có.
"""

import argparse
import os
import sys

from openpyxl import load_workbook

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def text(value):
    if value is None:
        return ""
    return str(value).strip()


def find_header(ws, scan_rows=12):
    """Tìm dòng tiêu đề: ô nào BẮT ĐẦU bằng chữ 'Yêu cầu' ở nửa trái sheet."""
    for r in range(1, min(scan_rows, ws.max_row) + 1):
        for c in range(1, min(6, ws.max_column) + 1):
            if text(ws.cell(row=r, column=c).value).lower().startswith("yêu cầu"):
                return r
    return None


def last_data_row(ws, fallback):
    """Lấy cuối vùng AutoFilter để không đọc lan xuống khối gợi ý ở cuối sheet."""
    ref = ws.auto_filter.ref
    if not ref:
        return fallback
    try:
        from openpyxl.utils.cell import range_boundaries

        _min_col, _min_row, _max_col, max_row = range_boundaries(ref)
        return max_row or fallback
    except Exception:
        return fallback


def load(path):
    wb = load_workbook(path, data_only=True)
    ws = wb[wb.sheetnames[0]]

    header_row = find_header(ws)
    if not header_row:
        raise SystemExit("Không tìm thấy dòng tiêu đề có chữ 'Yêu cầu' ở sheet đầu tiên.")

    headers = [text(c.value) for c in ws[header_row]]
    col = {}
    for idx, name in enumerate(headers, start=1):
        low = name.lower()
        if low == "#" or low.startswith("stt"):
            col["stt"] = idx
        elif "yêu cầu" in low:
            col["ask"] = idx
        elif low.startswith("actor"):
            col["actor"] = idx
        elif "ưu tiên" in low:
            col["priority"] = idx
        elif "phạm vi" in low:
            col["scope"] = idx
        elif "ghi chú" in low:
            col["note"] = idx

    if "ask" not in col:
        raise SystemExit("Sheet không có cột 'Yêu cầu'.")

    items = []
    orphans = []
    end_row = last_data_row(ws, ws.max_row)
    for row in ws.iter_rows(min_row=header_row + 1, max_row=end_row):
        get = lambda key: text(row[col[key] - 1].value) if key in col else ""
        stt = get("stt")
        ask = get("ask")

        if stt.upper().startswith("VD"):
            continue
        if not ask:
            if any(get(k) for k in ("actor", "priority", "scope", "note")):
                orphans.append(stt or "?")
            continue
        items.append({
            "stt": stt or str(len(items) + 1),
            "ask": ask,
            "actor": get("actor"),
            "priority": get("priority"),
            "scope": get("scope"),
            "note": get("note"),
        })

    return ws.title, items, orphans


def rel_display(path):
    try:
        return os.path.relpath(path, ROOT).replace(os.sep, "/")
    except ValueError:
        return path.replace(os.sep, "/")


def render(title, items, orphans, path):
    out = [f"# Phiếu yêu cầu — {len(items)} việc", ""]
    out.append(f"Nguồn: `{rel_display(path)}` · sheet `{title}`")
    out.append("")

    if not items:
        out.append("_(chưa có dòng nào — phiếu còn trống)_")
        return "\n".join(out)

    for it in items:
        tags = [t for t in (it["actor"], it["priority"], it["scope"]) if t]
        head = f"### {it['stt']}. " + (" · ".join(tags) if tags else "(chưa gắn tag)")
        out.append(head)
        out.append("")
        for line in it["ask"].splitlines():
            out.append("> " + line if line.strip() else ">")
        if it["note"]:
            out.append("")
            out.append(f"**Ghi chú**: {it['note']}")
        out.append("")

    thin = [it for it in items if not (it["actor"] and it["priority"])]
    out.append("## Nhắc")
    out.append("")
    reminded = False
    if orphans:
        reminded = True
        out.append(f"Có {len(orphans)} dòng gắn tag nhưng **chưa viết nội dung** "
                   f"(dòng {', '.join(orphans)}) — bỏ qua khi đọc, cần bạn viết thêm.")
        out.append("")
    if thin:
        reminded = True
        out.append("Các dòng chưa gắn đủ Actor/Ưu tiên (không phải lỗi, chỉ để xếp thứ tự):")
        out.append("")
        out.append("| # | Việc | Thiếu |")
        out.append("|---|---|---|")
        for it in thin:
            miss = ", ".join(k for k in ("actor", "priority") if not it[k])
            first = it["ask"].splitlines()[0][:60]
            out.append(f"| {it['stt']} | {first} | {miss} |")
    if not reminded:
        out.append("Đủ tag.")
    out.append("")
    return "\n".join(out)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Đọc phiếu yêu cầu chức năng")
    parser.add_argument("-i", "--input", default="docs/YEU_CAU_CHUC_NANG.xlsx")
    parser.add_argument("-o", "--output", help="Ghi Markdown ra file thay vì chỉ in")
    args = parser.parse_args()

    path = os.path.join(ROOT, args.input)
    if not os.path.isfile(path):
        raise SystemExit(f"Không tìm thấy file: {args.input}")

    title, items, orphans = load(path)
    md = render(title, items, orphans, path)

    if args.output:
        out_path = os.path.join(ROOT, args.output)
        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as fh:
            fh.write(md)
        print(f"OK  ->  {args.output}")
    else:
        print(md)

    print(f"    việc: {len(items)} | dòng có tag nhưng trống: {len(orphans)}", file=sys.stderr)
    if not items:
        print("    phiếu còn trống — chưa có yêu cầu nào để làm.", file=sys.stderr)
        sys.exit(1)


if __name__ == "__main__":
    main()
