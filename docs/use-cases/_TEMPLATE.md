# UC-<ACTOR>-<ENTITY>-<NN> — <Tên chức năng>

## §0. Thông tin

| Mục | Giá trị |
|---|---|
| ID | `UC-<ACTOR>-<ENTITY>-<NN>` |
| Actor | `admin` / `khachsan` |
| API | `GET /api/...` |
| Màn hình | `/admin/...` |
| Quy tắc liên quan | `<mã quy tắc trong docs/YEU_CAU_KY_THUAT.md>` |
| Trạng thái | `draft` |

## §1. Mục tiêu

<Một câu: actor đạt được gì sau thao tác này.>

## §2. Tiền điều kiện

- <Điều kiện dữ liệu / quyền / trạng thái phải có trước.>

## §3. Hậu điều kiện

- <Dữ liệu/trạng thái sau khi thành công.>

## §4. Dữ liệu vào

| Trường | Kiểu | Bắt buộc | Ràng buộc |
|---|---|---|---|
| ... | ... | ... | ... |

## §5. Dữ liệu ra

```json
{ "data": {}, "message": "..." }
```

## §6. Luồng chính

1. <Bước kiểm chứng được.>

## §7. Luồng thay thế

| Mã | Điều kiện | Kết quả |
|---|---|---|
| A1 | ... | ... |

## §8. Luồng lỗi

| Mã | HTTP | `code` | Khi nào | Message |
|---|---|---|---|---|
| E1 | 422 | `VALIDATION_ERROR` | ... | ... |

## §9. Ánh xạ code

| Lớp | File / hàm |
|---|---|
| Route | `...` |
| Controller | `...` |
| Service | `...` |
| Model | `...` |
| Validator | `...` |
| Frontend | `...` |

## §10. Tiêu chí nghiệm thu

- [ ] <Given / When / Then kiểm chứng được.>

## §11. Chênh lệch với code hiện tại

- <Dòng còn thiếu / chưa xử lý.>

## §12. Câu hỏi mở

- Không có.
