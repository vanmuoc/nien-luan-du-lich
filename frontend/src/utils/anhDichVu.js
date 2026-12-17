// src/utils/anhDichVu.js
/**
 * Gom ảnh của một dịch vụ khách sạn (UC-KH-KHACHSAN-01).
 *
 * BE trả `anh_list` (ảnh chính đứng đầu, rồi thứ tự) và `anh_chinh`. API cũ chưa có
 * `anh_list` thì chỉ có `anh_chinh`. Hàm bỏ link trùng và link rỗng để giao diện
 * không vẽ hai ảnh giống nhau.
 *
 * @param {{anh_list?:Array<{link?:string,mota?:string,anhchinh?:boolean}>, anh_chinh?:string}} dichVu
 * @returns {Array<{link:string, mota:string|null, anhchinh:boolean}>}
 */
export const gomAnhDichVu = (dichVu = {}) => {
  const daCo = new Set();
  const ketQua = [];
  const them = (link, mota, anhchinh) => {
    if (typeof link !== "string") return;
    const duongDan = link.trim();
    if (!duongDan || daCo.has(duongDan)) return;
    daCo.add(duongDan);
    ketQua.push({ link: duongDan, mota: mota || null, anhchinh: Boolean(anhchinh) });
  };

  const tuApi = Array.isArray(dichVu.anh_list) ? dichVu.anh_list : [];
  tuApi.forEach((anh) => them(anh?.link, anh?.mota, anh?.anhchinh));
  them(dichVu.anh_chinh, null, true);

  return ketQua;
};
