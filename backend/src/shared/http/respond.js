// src/shared/http/respond.js
/**
 * Chuẩn hóa response thành công (DATA-01..03).
 * Lỗi KHÔNG đi qua đây — lỗi do errorHandler trả (§6.3).
 */

/** 200 { data, message? } */
const ok = (res, data, message) =>
  res.status(200).json({ data, ...(message ? { message } : {}) });

/** 201 { data, message? } */
const created = (res, data, message) =>
  res.status(201).json({ data, ...(message ? { message } : {}) });

/** 200 { data: [], meta } — dùng cho endpoint phân trang (§6.2) */
const paginated = (res, items, meta) =>
  res.status(200).json({ data: items, meta });

/** 204 không body */
const noContent = (res) => res.status(204).end();

module.exports = { ok, created, paginated, noContent };
