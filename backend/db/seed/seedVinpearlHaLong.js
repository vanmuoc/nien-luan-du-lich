// db/seed/seedVinpearlHaLong.js
//
// Nạp MỘT khách sạn mới + 9 hạng phòng + 90 phòng + ảnh + tiện nghi + giá + trạng thái duyệt
// từ dữ liệu trang Vinpearl Resort & Spa Hạ Long
// (https://vinpearl.com/vi/hotels/vinpearl-resort-spa-ha-long/rooms).
//
// Chỉ ghi DỮ LIỆU (DML), KHÔNG đổi cấu trúc CSDL.
//
// Chạy trong thư mục backend:
//   node db/seed/seedVinpearlHaLong.js --dry-run
//   node db/seed/seedVinpearlHaLong.js
//
// Tùy chọn:
//   --dry-run              Chạy trong transaction rồi ROLLBACK; không tải ảnh.
//   --no-images            Không chèn ảnh phòng/khách sạn.
//   --no-download          Không tải ảnh, lưu URL CDN vào cột *_link.
//   --force                Xoá dữ liệu khách sạn KS00000003 cũ rồi nạp lại.
//   --emit-sql=<đường dẫn> Chỉ sinh file SQL các câu INSERT (vẫn ROLLBACK, không ghi CSDL).
//   --help                 In hướng dẫn.
//
// Lưu ý:
// - Ảnh thuộc bản quyền Vinpearl, CHỈ dùng cho môi trường test nội bộ.
// - Giá phòng là giá mô phỏng theo giá công bố trên trang nguồn (xem JSON).
// - Phòng được ghi thẳng trạng thái `TTDP03` (Đã duyệt) nên không phải gửi duyệt.
// - Mật khẩu tài khoản khách sạn lấy từ `SEED_KS_PASSWORD`, mặc định là mật khẩu dev
//   đã ghi trong AGENTS.md §6.1; script chỉ in email, KHÔNG in mật khẩu/hash.

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const db = require('../../src/config/db');

const DATA_FILE = path.join(__dirname, 'data', 'vinpearl-ha-long.json');
const IMAGE_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'seed', 'vinpearl-ha-long');
const IMAGE_URL_PATH = '/uploads/seed/vinpearl-ha-long';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // BE-UP-02: 5MB/ảnh
const MAX_TEN = 50;
const NDV_MA = 'NDV_2537'; // "Dịch vụ cho thuê lưu trú"
const TTDP_DA_DUYET = 'TTDP03';
const PASSWORD_DEFAULT = '1QAZ2wsx?'; // mật khẩu dev, xem AGENTS.md §6.1
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const TOTAL_PHONG = 90;

function parseArgs(argv) {
  const options = {
    dryRun: false,
    images: true,
    download: true,
    force: false,
    emitSql: null,
    help: false,
  };

  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--no-images') options.images = false;
    else if (arg === '--no-download') options.download = false;
    else if (arg === '--force') options.force = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--emit-sql=')) options.emitSql = arg.slice('--emit-sql='.length).trim();
    else throw new Error(`Tham số không hỗ trợ: ${arg}`);
  }

  if (options.emitSql === '') throw new Error('--emit-sql cần đường dẫn file');
  if (options.emitSql) options.dryRun = true; // sinh SQL thì không ghi CSDL

  return options;
}

function printHelp() {
  console.log(`Cách dùng: node db/seed/seedVinpearlHaLong.js [tùy chọn]

  --dry-run               Chạy thử rồi ROLLBACK, không ghi CSDL, không tải ảnh
  --no-images             Không chèn ảnh phòng/khách sạn
  --no-download           Lưu URL CDN thay vì tải ảnh về máy
  --force                 Xoá dữ liệu KS00000003 cũ rồi nạp lại
  --emit-sql=<đường dẫn>  Sinh file SQL các câu INSERT rồi ROLLBACK
  --help                  In hướng dẫn này`);
}

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function assertLength(value, max, label) {
  if (typeof value !== 'string' || value.length > max) {
    throw new Error(`${label} không hợp lệ hoặc dài quá ${max} ký tự: "${value}"`);
  }
}

function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Bộ sinh mã tuần tự PREFIX + số, dựa trên mã lớn nhất đang có. */
function createCodeGenerator(runner) {
  const cache = new Map();

  return async function nextCode(table, column, prefix, width) {
    const key = `${table}.${column}:${prefix}`;
    if (!cache.has(key)) {
      // table/column là hằng số nội bộ, không lấy từ input người dùng.
      const { rows } = await runner.query(
        `SELECT ${column} AS code FROM ${table} WHERE ${column} LIKE $1`,
        [`${prefix}%`]
      );
      let max = 0;
      for (const row of rows) {
        const match = String(row.code).match(/^([A-Z]+)(\d+)$/);
        if (match && match[1] === prefix) {
          max = Math.max(max, Number(match[2]));
        }
      }
      cache.set(key, max);
    }

    const next = cache.get(key) + 1;
    cache.set(key, next);
    return `${prefix}${String(next).padStart(width, '0')}`;
  };
}

/** `dia_chi.dc_ma` dùng dạng `DC_<số>` nên sinh riêng. */
async function nextDiaChiCode(runner) {
  const { rows } = await runner.query("SELECT dc_ma FROM dia_chi WHERE dc_ma ~ '^DC_[0-9]+$'");
  let max = 0;
  for (const row of rows) {
    max = Math.max(max, Number(row.dc_ma.slice(3)));
  }
  return `DC_${max + 1}`;
}

/**
 * Bọc `client.query`: mọi câu INSERT được ghi lại khi cần sinh file SQL.
 * Vẫn chạy thật trong transaction để bộ sinh mã đọc được dữ liệu hiện có.
 */
function createRunner(client, emitSql) {
  const inserts = [];
  return {
    inserts,
    async query(text, values = []) {
      const result = await client.query(text, values);
      if (emitSql && /^\s*INSERT\s/i.test(text)) inserts.push({ text, values });
      return result;
    },
  };
}

function toSqlLiteral(value) {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : 'NULL';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  const text = String(value);
  // Không đưa hash mật khẩu vào file SQL được Git theo dõi.
  if (/^\$2[aby]\$/.test(text)) return "'<bcrypt-hash>'";
  return `'${text.replace(/'/g, "''")}'`;
}

function renderSql(text, values = []) {
  return text.replace(/\$(\d+)/g, (match, index) => {
    const i = Number(index) - 1;
    if (i < 0 || i >= values.length) return match;
    return toSqlLiteral(values[i]);
  });
}

function writeSqlFile(filePath, runner, data) {
  const header = `-- 043_du_lieu_vinpearl_ha_long.sql
-- Mục đích: nạp khách sạn ${data.hotel.ksMa} "${data.hotel.name}" + ${data.roomTypes.length} hạng phòng
--           + ${TOTAL_PHONG} phòng + ảnh + tiện nghi + giá 5 khung giờ + trạng thái duyệt ${TTDP_DA_DUYET}.
-- Sinh tự động bởi: node db/seed/seedVinpearlHaLong.js --emit-sql=<file này>
-- Lưu ý:
--   * Chỉ là DML, không có DDL.
--   * ks_hashpass để placeholder; muốn tài khoản đăng nhập được thì chạy script seed
--     (script sinh hash bcrypt từ mật khẩu dev, xem AGENTS.md §6.1).
--   * Dọn dẹp: 044_don_dep_vinpearl_ha_long.sql
--   * File này chỉ chứa câu INSERT: nếu KS00000003 đã có dữ liệu thì chạy
--     044_don_dep_vinpearl_ha_long.sql trước, hoặc dùng
--     node db/seed/seedVinpearlHaLong.js --force.
BEGIN;
`;
  const body = runner.inserts
    .map(({ text, values }) => `${renderSql(text.trim(), values)};`)
    .join('\n');
  const footer = '\nCOMMIT;\n';
  fs.writeFileSync(filePath, `${header}\n${body}${footer}`, 'utf8');
}

/** Xoá đúng phạm vi khách sạn seed (dùng cho --force). */
async function clearHotel(runner, ksMa) {
  const { rows } = await runner.query(
    `SELECT p.phong_ma
       FROM phong p
       JOIN tang t ON t.tang_stt = p.tang_stt
       JOIN khu k ON k.khu_ma = t.khu_ma
      WHERE k.ks_ma = $1`,
    [ksMa]
  );
  const phongMas = rows.map((row) => row.phong_ma);

  const hotel = await runner.query('SELECT dc_ma FROM khachsan WHERE ks_ma = $1', [ksMa]);
  const dcMa = hotel.rows[0]?.dc_ma ?? null;

  if (phongMas.length) {
    await runner.query('DELETE FROM phong_da_dat WHERE phong_ma = ANY($1::varchar[])', [phongMas]);
    await runner.query('DELETE FROM phong_ton_ngay WHERE phong_ma = ANY($1::varchar[])', [phongMas]);
    await runner.query('DELETE FROM chitiethd_phong WHERE phong_ma = ANY($1::varchar[])', [phongMas]);
    await runner.query('DELETE FROM phong WHERE phong_ma = ANY($1::varchar[])', [phongMas]);
  }

  await runner.query(
    'DELETE FROM dichvuks_khu WHERE khu_ma IN (SELECT khu_ma FROM khu WHERE ks_ma = $1)',
    [ksMa]
  );
  await runner.query('DELETE FROM tang WHERE khu_ma IN (SELECT khu_ma FROM khu WHERE ks_ma = $1)', [ksMa]);
  await runner.query('DELETE FROM khu WHERE ks_ma = $1', [ksMa]);
  await runner.query('DELETE FROM danhmucphong WHERE ks_ma = $1', [ksMa]);
  await runner.query('DELETE FROM phong_khung_gio WHERE ks_ma = $1', [ksMa]);
  await runner.query('DELETE FROM hinhanhkhachsan WHERE ks_ma = $1', [ksMa]);
  await runner.query('DELETE FROM khachsan WHERE ks_ma = $1', [ksMa]);
  if (dcMa) await runner.query('DELETE FROM dia_chi WHERE dc_ma = $1', [dcMa]);

  return phongMas.length;
}

async function downloadOne(url, fileName) {
  const dest = path.join(IMAGE_DIR, fileName);
  const link = `${IMAGE_URL_PATH}/${fileName}`;

  try {
    const size = (await fsp.stat(dest)).size;
    if (size > 0) return link;
  } catch {
    // chưa có file
  }

  const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'image/*' } });
  if (!res.ok) throw new Error(`Tải ảnh thất bại (HTTP ${res.status}): ${url}`);

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.startsWith('image/')) {
    throw new Error(`URL không trả về ảnh (${contentType}): ${url}`);
  }

  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new Error(`Ảnh vượt ${MAX_IMAGE_BYTES} byte (BE-UP-02): ${buffer.length} byte - ${url}`);
  }

  await fsp.writeFile(dest, buffer);
  return link;
}

async function prepareImages(data, options) {
  const roomLinks = new Map();
  if (!options.images) return { room: roomLinks, hotel: [] };

  if (!options.download) {
    for (const type of data.roomTypes) roomLinks.set(type.slug, [...type.images]);
    return { room: roomLinks, hotel: [...data.hotel.images] };
  }

  await fsp.mkdir(IMAGE_DIR, { recursive: true });

  for (const type of data.roomTypes) {
    const links = [];
    for (const [index, url] of type.images.entries()) {
      const ext = (path.extname(new URL(url).pathname) || '.jpg').toLowerCase();
      links.push(await downloadOne(url, `${type.slug}-${pad2(index + 1)}${ext}`));
    }
    roomLinks.set(type.slug, links);
  }

  const hotelImages = [];
  for (const [index, url] of data.hotel.images.entries()) {
    const ext = (path.extname(new URL(url).pathname) || '.jpg').toLowerCase();
    hotelImages.push(await downloadOne(url, `hotel-${pad2(index + 1)}${ext}`));
  }

  return { room: roomLinks, hotel: hotelImages };
}

function validateData(data) {
  assertLength(data.hotel.name, MAX_TEN, 'Tên khách sạn');
  assertLength(data.hotel.addressText, 1000, 'Địa chỉ khách sạn');
  assertLength(data.zone.name, MAX_TEN, 'Tên khu');

  const floorNames = new Set(data.floors.map((floor) => floor.name));
  if (floorNames.size !== data.floors.length) {
    throw new Error('Tầng bị trùng tên trong JSON');
  }

  const total = data.roomTypes.reduce((sum, type) => sum + type.roomCount, 0);
  if (total !== TOTAL_PHONG) {
    throw new Error(`Tổng số phòng trong JSON là ${total}, hợp đồng là ${TOTAL_PHONG}`);
  }

  for (const type of data.roomTypes) {
    assertLength(type.name, MAX_TEN, `Tên hạng phòng (${type.slug})`);
    if (!floorNames.has(type.floor)) {
      throw new Error(`Hạng "${type.name}" trỏ tới tầng "${type.floor}" không có trong JSON`);
    }
    if (type.roomCount < 1) {
      throw new Error(`Hạng "${type.name}" phải có ít nhất 1 phòng`);
    }
    for (const slot of data.timeSlots) {
      const price = type.prices?.[slot.name];
      if (!Number.isFinite(price) || price <= 0) {
        throw new Error(`Hạng "${type.name}" thiếu giá cho khung "${slot.name}"`);
      }
    }
  }
}

async function seed(runner, data, options, images, password) {
  const nextCode = createCodeGenerator(runner);
  const stats = {
    hotel: 0,
    zone: 0,
    floors: 0,
    roomTypes: 0,
    rooms: 0,
    representatives: 0,
    hotelImages: 0,
    roomImages: 0,
    amenities: 0,
    prices: 0,
    statuses: 0,
  };

  const today = new Date();
  const ngayBatDau = toDateString(today);
  const ngayKetThuc = toDateString(addDays(today, data.priceDays || 180));

  const ksMa = data.hotel.ksMa || (await nextCode('khachsan', 'ks_ma', 'KS', 8));
  const totalRooms = data.roomTypes.reduce((sum, type) => sum + type.roomCount, 0);

  const existed = await runner.query('SELECT 1 FROM khachsan WHERE ks_ma = $1', [ksMa]);
  if (existed.rowCount) {
    if (!options.force) {
      throw new Error(`Khách sạn ${ksMa} đã có dữ liệu. Chạy lại với --force để xoá và nạp lại.`);
    }
    const removed = await clearHotel(runner, ksMa);
    console.log(`--force: đã xoá ${removed} phòng của ${ksMa} và dữ liệu liên quan.`);
  }

  // Sinh mã SAU khi dọn (--force) để mã khu/địa chỉ không bị nhảy số.
  const khuMa = await nextCode('khu', 'khu_ma', 'KHU', 7);
  const dcMa = await nextDiaChiCode(runner);

  // Địa chỉ
  await runner.query('INSERT INTO dia_chi (dc_ma, dc_mota, dc_gps, xa_ma) VALUES ($1, $2, NULL, $3)', [
    dcMa,
    data.hotel.addressText,
    data.hotel.xaMa,
  ]);

  // Khách sạn + tài khoản đăng nhập
  const hash = bcrypt.hashSync(password, 10);
  await runner.query(
    `INSERT INTO khachsan
       (ks_ma, ks_ten, ks_sdt, ks_ts_tang, ks_ts_phong, ks_danhgia,
        ks_email, ks_hashpass, ks_theodoi, dc_ma)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9)`,
    [
      ksMa,
      data.hotel.name,
      data.hotel.phone,
      data.floors.length,
      totalRooms,
      data.hotel.rating ?? null,
      data.hotel.email,
      hash,
      dcMa,
    ]
  );
  stats.hotel = 1;

  // Khu
  await runner.query('INSERT INTO khu (khu_ma, khu_ten, khu_mota, ks_ma) VALUES ($1, $2, $3, $4)', [
    khuMa,
    data.zone.name,
    data.zone.description || null,
    ksMa,
  ]);
  stats.zone = 1;

  // Tầng
  const floorMap = new Map();
  for (const floor of data.floors) {
    const tangMa = await nextCode('tang', 'tang_stt', 'TANG', 6);
    await runner.query('INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ($1, $2, $3, $4)', [
      tangMa,
      floor.name,
      khuMa,
      floor.order,
    ]);
    floorMap.set(floor.name, { ...floor, tang_stt: tangMa });
    stats.floors += 1;
  }

  // Khung giờ của khách sạn
  const slotMap = new Map();
  for (const slot of data.timeSlots) {
    const kgMa = await nextCode('phong_khung_gio', 'kg_ma', 'KG', 8);
    await runner.query(
      `INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ($1, $2, $3, $4, $5)`,
      [kgMa, slot.name, slot.checkin, slot.checkout, ksMa]
    );
    slotMap.set(slot.name, kgMa);
  }

  // Ảnh khách sạn
  for (const [index, link] of images.hotel.entries()) {
    const haksMa = await nextCode('hinhanhkhachsan', 'haks_ma', 'HKS', 7);
    await runner.query(
      `INSERT INTO hinhanhkhachsan
         (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [haksMa, link, index === 0, `Ảnh khách sạn ${index + 1}`, index + 1, ksMa]
    );
    stats.hotelImages += 1;
  }

  const counters = new Map();

  for (const [typeIndex, type] of data.roomTypes.entries()) {
    const floor = floorMap.get(type.floor);
    const dmpMa = await nextCode('danhmucphong', 'dmp_ma', 'DMP', 7);
    await runner.query(
      `INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, dmp_danhgia, ks_ma)
       VALUES ($1, $2, $3, NULL, NULL, $4)`,
      [dmpMa, type.name, type.description || null, ksMa]
    );
    stats.roomTypes += 1;

    const nhomPhongMa = `GRP${Date.now()}${pad2(typeIndex)}`;
    const links = images.room.get(type.slug) || [];

    for (let i = 0; i < type.roomCount; i += 1) {
      const phongMa = await nextCode('phong', 'phong_ma', 'P', 7);
      const isDaiDien = i === 0;

      let phongSo = null;
      let phongTen = type.name;
      if (!isDaiDien) {
        const seq = (counters.get(type.floor) || 0) + 1;
        counters.set(type.floor, seq);
        phongSo = `${floor.prefix}.${floor.index}${pad2(seq)}`;
        phongTen = phongSo;
      }

      await runner.query(
        `INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ($1, $2, $3, $4, $5, 0, 0, 0, $6, $7, $8, $9, $10, $11)`,
        [
          phongMa,
          phongTen,
          phongSo,
          type.capacity,
          type.area,
          floor.tang_stt,
          dmpMa,
          type.lpMa,
          NDV_MA,
          isDaiDien,
          nhomPhongMa,
        ]
      );

      stats.rooms += 1;
      if (isDaiDien) stats.representatives += 1;

      // Trạng thái: ghi thẳng "Đã duyệt" → khách thấy ngay, không phải gửi duyệt.
      await runner.query(
        'INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, thoigian) VALUES ($1, $2, now())',
        [phongMa, TTDP_DA_DUYET]
      );
      stats.statuses += 1;

      if (!isDaiDien) continue;

      // Ảnh phòng chỉ gắn cho phòng đại diện; phòng vật lý dựa vào nhóm.
      for (const [index, link] of links.entries()) {
        const haphongMa = await nextCode('hinhanhphong', 'haphong_ma', 'HP', 7);
        await runner.query(
          `INSERT INTO hinhanhphong
             (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [haphongMa, link, index === 0, index, `${type.name} - ảnh ${index + 1}`, phongMa]
        );
        stats.roomImages += 1;
      }

      // Tiện nghi phòng
      const amenityCodes =
        type.lpMa === 'EXE_SUI' || type.lpMa === 'PRES_SUI'
          ? [...data.amenities, ...data.suiteAmenities]
          : [...data.amenities];
      for (const [index, tnMa] of amenityCodes.entries()) {
        const phaMa = `PHA${crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 7)}`;
        await runner.query(
          `INSERT INTO tiennghi_phong
             (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota, pha_sothutu, tn_sothutu)
           VALUES ($1, $2, $3, NULL, FALSE, NULL, 0, $4)`,
          [tnMa, phongMa, phaMa, index]
        );
        stats.amenities += 1;
      }

      // Giá 5 khung giờ, trần bán = số phòng vật lý của hạng
      for (const slot of data.timeSlots) {
        await runner.query(
          `INSERT INTO gia_phong
             (phong_ma, kg_ma, gp_giathue, gp_ten_dot, gp_ngaybatdau, gp_ngayketthuc,
              so_luong, gp_thoidiem)
           VALUES ($1, $2, $3, 'MẶC ĐỊNH', $4, $5, $6, CURRENT_DATE)`,
          [phongMa, slotMap.get(slot.name), type.prices[slot.name], ngayBatDau, ngayKetThuc, type.roomCount]
        );
        stats.prices += 1;
      }
    }
  }

  return { ksMa, khuMa, dcMa, stats };
}

async function main() {
  const options = parseArgs(process.argv);
  if (options.help) {
    printHelp();
    return;
  }

  const data = readData();
  validateData(data);

  const password = process.env.SEED_KS_PASSWORD || PASSWORD_DEFAULT;
  const totalRooms = data.roomTypes.reduce((sum, type) => sum + type.roomCount, 0);

  console.log(
    `Dữ liệu: ${data.roomTypes.length} hạng phòng, ${totalRooms} phòng, ` +
      `${data.timeSlots.length} khung giờ, ${data.floors.length} tầng.`
  );
  console.log(`Khách sạn đích: ${data.hotel.ksMa} - ${data.hotel.name} (${data.hotel.email})`);

  const images = options.dryRun
    ? await prepareImages(data, { ...options, download: false })
    : await prepareImages(data, options);

  const client = await db.connect();
  let stats = null;
  let scope = null;

  try {
    await client.query('BEGIN');
    const runner = createRunner(client, options.emitSql);
    const result = await seed(runner, data, options, images, password);
    stats = result.stats;
    scope = result;

    if (options.emitSql) {
      writeSqlFile(options.emitSql, runner, data);
      await client.query('ROLLBACK');
      console.log(`\nĐã ghi file SQL: ${options.emitSql}`);
      console.log('Đã ROLLBACK, database không thay đổi.');
    } else if (options.dryRun) {
      await client.query('ROLLBACK');
      console.log('\n[DRY-RUN] Đã ROLLBACK, database không thay đổi.');
    } else {
      await client.query('COMMIT');
      console.log('\nĐã COMMIT dữ liệu.');
    }
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\nLỖI, đã ROLLBACK:', error.message);
    if (error.detail) console.error('Chi tiết:', error.detail);
    process.exitCode = 1;
    return;
  } finally {
    client.release();
    await db.pool.end();
  }

  console.log('\n===== KẾT QUẢ =====');
  console.log(`Khách sạn:      ${scope.ksMa} (khu ${scope.khuMa}, địa chỉ ${scope.dcMa})`);
  console.log(`Hạng phòng:     ${stats.roomTypes}`);
  console.log(`Phòng đại diện: ${stats.representatives}`);
  console.log(`Phòng vật lý:   ${stats.rooms - stats.representatives}`);
  console.log(`Tổng phòng:     ${stats.rooms}`);
  console.log(`Ảnh khách sạn:  ${stats.hotelImages}`);
  console.log(`Ảnh phòng:      ${stats.roomImages}`);
  console.log(`Tiện nghi:      ${stats.amenities}`);
  console.log(`Dòng giá:       ${stats.prices}`);
  console.log(`Trạng thái:     ${stats.statuses} (tất cả ${TTDP_DA_DUYET})`);
}

main().catch((error) => {
  console.error('LỖI:', error.message);
  process.exitCode = 1;
});
