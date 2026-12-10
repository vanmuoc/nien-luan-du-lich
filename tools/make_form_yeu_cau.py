# -*- coding: utf-8 -*-
"""
Sinh phiếu yêu cầu MỘT SHEET, viết theo kiểu ticket của dev.

    python tools/make_form_yeu_cau.py

Mỗi dòng = 1 việc. Cột chính là ô văn bản tự do: viết như đang nhắn cho đồng nghiệp
("Trang tỉnh: thêm nút Xuất Excel, cột Mã/Tên/GPS, chỉ admin").
Ba cột phụ (Actor / Ưu tiên / Phạm vi) chỉ để phân loại nhanh, bỏ trống được.

Đọc lại:  python tools/doc_yeu_cau.py
"""

import argparse
import os
import sys

from openpyxl import Workbook
from openpyxl.comments import Comment
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

HEAD_BG = "1F3864"
ASK_BG = "FFF2CC"
SAMPLE_BG = "F1F3F5"
BAND_BG = "FBFCFE"
RED_BG = "FFC7CE"
TIP_BG = "E8F1FF"

THIN = Side(style="thin", color="C9C9C9")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
F_HEAD = Font(bold=True, color="FFFFFF", size=10)
F_BODY = Font(size=10)
F_SAMPLE = Font(size=9, italic=True, color="5F6368")
F_SMALL = Font(size=9, color="595959")
F_TITLE = Font(bold=True, size=15, color="14213D")
F_H2 = Font(bold=True, size=11, color="1F3864")
WRAP = Alignment(wrap_text=True, vertical="top")
CENTER = Alignment(wrap_text=True, vertical="center", horizontal="center")

COLUMNS = [
    # tiêu đề, độ rộng, gợi ý khi bấm vào ô, ghi chú (comment) trên header
    ("#", 5, "", ""),
    ("Yêu cầu — viết như đang nhắn cho dev", 100,
     "Mỗi dòng 1 việc. Nêu: màn hình nào, nhập gì, chặn gì, xong thì thấy gì.",
     "Ví dụ:\n"
     "Trang tỉnh: thêm nút Xuất Excel cạnh nút Thêm. Cột Mã, Tên, GPS. "
     "File TINH_YYYYMMDD.xlsx. Chỉ admin.\n\n"
     "Không cần đúng thuật ngữ. Viết tiếng Việt, tiếng Anh, hay trộn đều được."),
    ("Actor", 11, "admin = quản trị sàn, hotel = khách sạn. Bỏ trống nếu chưa rõ.",
     "Bỏ trống được — AI sẽ hỏi lại nếu cần."),
    ("Ưu tiên", 10, "Cao / Trung bình / Thấp.",
     "Cao = đang chặn việc khác hoặc đang lỗi."),
    ("Phạm vi", 12, "BE + FE = cả API lẫn giao diện.",
     "Chỉ BE = viết API, chưa làm giao diện."),
    ("Ghi chú cho AI", 38,
     "File muốn sửa, thư viện định dùng, điều cấm, link ảnh...",
     "Ví dụ: 'dùng lại TinhXaCRUD.jsx', 'đừng đổi DB', 'cần lib thì hỏi trước'."),
]

EXAMPLES = [
    ["VD1",
     "Trang tỉnh (/admin/quan-ly-thong-tin-dia-ly): thêm nút \"Xuất Excel\" cạnh nút Thêm tỉnh. "
     "Xuất theo bộ lọc đang chọn. Cột: Mã, Tên, GPS. Tên file TINH_YYYYMMDD.xlsx.",
     "admin", "Thấp", "BE + FE",
     "Cần thư viện xuất xlsx → hỏi trước khi cài. Nếu chưa có filter thì xuất hết."],
    ["VD2",
     "Thêm xã trong panel địa lý: form gồm Tên xã (bắt buộc), chọn Tỉnh (bắt buộc), GPS (optional). "
     "Trùng tên trong cùng tỉnh thì báo lỗi, không cho lưu. Lưu xong đóng form và reload bảng xã.",
     "admin", "Cao", "BE + FE",
     "Dùng lại TinhXaCRUD.jsx, đừng tạo trang mới."],
    ["VD3",
     "Xoá xã: nếu xã đang được khách sạn dùng thì chặn và hiện lý do; còn lại cho xoá. "
     "Hiện tại đang xoá cứng, không kiểm tra gì.",
     "admin", "Trung bình", "BE + FE",
     "Xem UC-ADM-TINH-03 §11 — chưa rõ DB có FK hay không."],
]

TIPS = [
    "Viết như đang nhắn cho đồng nghiệp. Sai chính tả thuật ngữ không sao.",
    "Có route thì ghi route; không thì tả \"trang quản lý tỉnh\", \"màn hình đặt phòng\".",
    "Nêu đủ 4 thứ: ở đâu — nhập gì — chặn gì — xong thì thấy gì.",
    "Muốn đổi DB thì ghi rõ: \"thêm cột XA_MoTa\", \"thêm bảng HOADON\".",
    "Không biết thì ghi \"chưa biết\" — đừng bỏ trống rồi để AI tự đoán.",
    "Mỗi việc một dòng. Thêm / Sửa / Xoá là 3 dòng riêng, đừng gộp.",
    "Được trộn Anh–Việt: \"thêm endpoint GET /api/tinh/export trả file\".",
]

SCREENS = [
    ("TINH", "/admin/quan-ly-thong-tin-dia-ly", "Tỉnh + Xã dùng chung trang"),
    ("XA", "/admin/quan-ly-thong-tin-dia-ly", "Panel bên phải của trang địa lý"),
    ("NGANH", "/admin/nganh-dich-vu", "Cây ngành dịch vụ"),
    ("TTDON", "/admin/trang-thai-don", ""),
    ("TTLT", "/admin/trang-thai-lich-trinh", ""),
    ("KS", "/admin/khach-san", "Quản lý khách sạn"),
    ("LOAIPHONG", "/admin/loai-phong", ""),
    ("TIENNGHI", "/admin/tien-nghi", ""),
    ("PHONG", "/hotel/phong", "Actor hotel"),
    ("KHU", "/hotel/khu", "Actor hotel"),
    ("TANG", "/hotel/tang", "Actor hotel"),
    ("KHUNGGIO", "/hotel/khung-gio", "Actor hotel"),
    ("GIAPHONG", "/hotel/gia-phong", "Actor hotel"),
    ("DUYETPHONG", "/hotel/duyet-phong", "Actor hotel"),
]

DATA_ROWS = 150
NCOL = len(COLUMNS)


def build(wb):
    ws = wb.active
    ws.title = "Yêu cầu"

    ws["A1"] = "PHIẾU YÊU CẦU — viết như ticket, không cần đúng form"
    ws["A1"].font = F_TITLE
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=NCOL)
    ws.row_dimensions[1].height = 30

    ws["A2"] = (
        "Mỗi dòng = 1 việc. Viết câu bình thường vào cột vàng. "
        "Không biết gì thì ghi \"chưa biết\". "
        "Xoá 3 dòng VD trước khi gửi. Gợi ý viết + danh sách màn hình ở cuối sheet."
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
        cell.fill = PatternFill("solid", fgColor=HEAD_BG if i == 2 else "5F6368")
        cell.alignment = CENTER
        cell.border = BORDER
        ws.column_dimensions[get_column_letter(i)].width = width
        if note:
            cell.comment = Comment(note, "AI")
            cell.comment.width = 340
            cell.comment.height = 110
    ws.row_dimensions[header_row].height = 42

    # ví dụ
    first = header_row + 1
    for offset, row in enumerate(EXAMPLES):
        r = first + offset
        for i, value in enumerate(row, start=1):
            cell = ws.cell(row=r, column=i, value=value)
            cell.font = F_SAMPLE
            cell.fill = PatternFill("solid", fgColor=SAMPLE_BG)
            cell.alignment = WRAP if i in (2, 6) else CENTER
            cell.border = BORDER
        ws.row_dimensions[r].height = 62

    # vùng điền
    start = first + len(EXAMPLES)
    end = start + DATA_ROWS - 1
    for r in range(start, end + 1):
        band = BAND_BG if (r - start) % 2 else "FFFFFF"
        for i in range(1, NCOL + 1):
            cell = ws.cell(row=r, column=i)
            cell.border = BORDER
            cell.font = F_BODY
            cell.fill = PatternFill("solid", fgColor=ASK_BG if i == 2 else band)
            cell.alignment = WRAP if i in (2, 6) else CENTER
        ws.cell(row=r, column=1, value=r - start + 1).font = F_SMALL
        ws.row_dimensions[r].height = 54

    # dropdown cho 3 cột phụ
    lists = {
        3: ('"admin,hotel"', "Actor", "admin = quản trị sàn · hotel = khách sạn"),
        4: ('"Cao,Trung bình,Thấp"', "Ưu tiên", "Cao / Trung bình / Thấp"),
        5: ('"BE + FE,chỉ BE,chỉ FE"', "Phạm vi", "Cả API và giao diện, hay chỉ một bên"),
    }
    for col_idx, (formula, name, prompt) in lists.items():
        dv = DataValidation(type="list", formula1=formula, allow_blank=True)
        dv.showErrorMessage = False   # cho phép gõ giá trị khác nếu muốn
        dv.showInputMessage = True
        dv.promptTitle = name
        dv.prompt = prompt
        ws.add_data_validation(dv)
        col = get_column_letter(col_idx)
        dv.add(f"{col}{start}:{col}{end}")

    # viết tag mà quên nội dung -> tô đỏ ô Yêu cầu
    ws.conditional_formatting.add(
        f"B{start}:B{end}",
        FormulaRule(
            formula=[f'AND($C{start}<>"",LEN(TRIM($B{start}))=0)'],
            fill=PatternFill("solid", fgColor=RED_BG),
        ),
    )

    ws.auto_filter.ref = f"A{header_row}:{get_column_letter(NCOL)}{end}"
    ws.freeze_panes = f"C{header_row + 1}"
    ws.sheet_view.zoomScale = 95
    ws.sheet_view.showGridLines = False
    return ws, start, end


def build_help(ws, row, start, end):
    r = row
    ws.cell(row=r, column=1, value="GỢI Ý VIẾT").font = F_H2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    r += 1
    for tip in TIPS:
        cell = ws.cell(row=r, column=1, value="•  " + tip)
        cell.font = F_BODY
        cell.alignment = Alignment(wrap_text=True, vertical="center")
        cell.fill = PatternFill("solid", fgColor=TIP_BG)
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
        ws.row_dimensions[r].height = 20
        r += 1

    r += 1
    ws.cell(row=r, column=1, value="MÀN HÌNH ĐANG CÓ (copy thẳng vào câu)").font = F_H2
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    r += 1

    for i, name in enumerate(["Entity", "Route", "Ghi chú"], start=1):
        cell = ws.cell(row=r, column=i, value=name)
        cell.font = F_HEAD
        cell.fill = PatternFill("solid", fgColor=HEAD_BG)
        cell.alignment = CENTER
        cell.border = BORDER
    ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=NCOL)
    r += 1

    for entity, route, note in SCREENS:
        cells = [
            ws.cell(row=r, column=1, value=entity),
            ws.cell(row=r, column=2, value=route),
            ws.cell(row=r, column=3, value=note),
        ]
        for i, cell in enumerate(cells, start=1):
            cell.font = F_BODY
            cell.border = BORDER
            cell.alignment = Alignment(vertical="center", wrap_text=(i == 3))
            if i == 3:
                ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=NCOL)
        r += 1

    r += 1
    cell = ws.cell(
        row=r, column=1,
        value=("Danh sách trên chỉ gồm màn hình đang có trong repo. Cần màn hình mới thì "
               "cứ tả bằng lời — AI sẽ kiểm tra route/page có thật trước khi làm.")
    )
    cell.font = F_SMALL
    cell.alignment = Alignment(wrap_text=True, vertical="top")
    ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NCOL)
    ws.row_dimensions[r].height = 30


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    parser = argparse.ArgumentParser(description="Sinh phiếu yêu cầu 1 sheet")
    parser.add_argument("-o", "--output", default="docs/YEU_CAU_CHUC_NANG.xlsx")
    args = parser.parse_args()

    wb = Workbook()
    ws, start, end = build(wb)
    build_help(ws, end + 2, start, end)

    out = os.path.join(ROOT, args.output)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    try:
        wb.save(out)
    except PermissionError:
        raise SystemExit(f"File đang mở trong Excel, không ghi được: {args.output}")

    print(f"OK  ->  {args.output}")
    print(f"    sheet: 1 ({ws.title}) | dòng viết được: {DATA_ROWS} | ví dụ: {len(EXAMPLES)}")
    print(f"    cột: {NCOL} (1 cột văn bản chính + 3 tag) | dropdown: 3 | đọc: tools/doc_yeu_cau.py")


if __name__ == "__main__":
    main()
