// db/seed/seedVinpearl.js
//
// Nạp dữ liệu test từ VinHolidays Fiesta Phú Quốc (dữ liệu công khai đã lấy sẵn
// trong data/vinpearl-fiesta-phu-quoc.json) vào database.
//
// Chạy trong thư mục backend:
//   node db/seed/seedVinpearl.js --dry-run
//   node db/seed/seedVinpearl.js
//
// Tùy chọn:
//   --dry-run                 Chạy toàn bộ trong transaction rồi ROLLBACK, không ghi dữ liệu.
//   --rooms-per-type=<n>      Số phòng cho mỗi hạng (mặc định lấy từ JSON, 20).
//                             Hạng cuối là nhóm demo: 1 đại diện + tối đa 3 phòng con.
//   --floors=<n>              Số tầng tạo cho khách sạn (mặc định lấy từ JSON, 8).
//   --password=<chuỗi>        Mật khẩu tài khoản khách sạn test (mặc định Test@12345).
//   --no-images               Không chèn ảnh khách sạn/phòng.
//   --no-amenities            Không chèn tiện nghi phòng.
//   --no-prices               Không chèn khung giờ + giá phòng mô phỏng.
//   --help                    In hướng dẫn.
//
// Lưu ý:
// - Chỉ xóa/tạo lại khách sạn có email seed trong JSON (mặc định
//   seed.vinpearl@example.local). Không đụng khách sạn khác.
// - Màn hình phòng lấy ảnh từ `tiennghi_phong.pha_link`, không đọc `hinhanhphong`;
//   ảnh của hạng phòng được gắn vào tiện nghi ở `photoAmenity` (mặc định TNP020).
// - Ảnh dùng file nội bộ nếu đã chạy downloadVinpearlImages.js (có manifest),
//   ngược lại lưu URL CDN. Chỉ dùng nội bộ để test.
// - Giá phòng là giá MÔ PHỎNG, không phải giá thật của Vinpearl.

const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const db = require('../../src/config/db');

const DATA_FILE = path.join(__dirname, 'data', 'vinpearl-fiesta-phu-quoc.json');
const IMAGE_MANIFEST_FILE = path.join(__dirname, 'data', 'vinpearl-images.manifest.json');
const NDV_MA = 'NDV_2537'; // "Dịch vụ cho thuê lưu trú"
// Giao diện lấy ảnh phòng từ `tiennghi_phong.pha_link` (nhóm theo tiện nghi),
// không đọc bảng `hinhanhphong`. Vì vậy ảnh phòng được gắn vào tiện nghi này.
const DEFAULT_PHOTO_AMENITY = 'TNP020'; // "Ban công / Cửa sổ Panorama"
const PASSWORD_DEFAULT = 'Test@12345';
const PRICE_DAYS = 7;

function parseArgs(argv) {
  const options = {
    dryRun: false,
    roomsPerType: null,
    floors: null,
    password: PASSWORD_DEFAULT,
    images: true,
    amenities: true,
    prices: true,
    help: false,
  };

  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--no-images') options.images = false;
    else if (arg === '--no-amenities') options.amenities = false;
    else if (arg === '--no-prices') options.prices = false;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--rooms-per-type=')) {
      options.roomsPerType = Number(arg.split('=')[1]);
    } else if (arg.startsWith('--floors=')) {
      options.floors = Number(arg.split('=')[1]);
    } else if (arg.startsWith('--password=')) {
      options.password = arg.slice('--password='.length);
    } else {
      throw new Error(`Tham số không hỗ trợ: ${arg}`);
    }
  }

  if (options.roomsPerType !== null && (!Number.isInteger(options.roomsPerType) || options.roomsPerType < 1)) {
    throw new Error('--rooms-per-type phải là số nguyên >= 1');
  }
  if (options.floors !== null && (!Number.isInteger(options.floors) || options.floors < 1)) {
    throw new Error('--floors phải là số nguyên >= 1');
  }
  if (!options.password) {
    throw new Error('--password không được rỗng');
  }

  return options;
}

function printHelp() {
  console.log(`Cách dùng: node db/seed/seedVinpearl.js [tùy chọn]

  --dry-run                 Chạy thử rồi ROLLBACK, không ghi dữ liệu
  --rooms-per-type=<n>      Số phòng mỗi hạng (mặc định 20); hạng cuối là
                            nhóm demo 1 đại diện + tối đa 3 phòng con
  --floors=<n>              Số tầng (mặc định 8)
  --password=<chuỗi>        Mật khẩu tài khoản test (mặc định Test@12345)
  --no-images               Bỏ qua ảnh
  --no-amenities            Bỏ qua tiện nghi phòng
  --no-prices               Bỏ qua giá phòng mô phỏng
  --help                    In hướng dẫn này`);
}

/** Bộ sinh mã tuần tự dạng PREFIX + số, dựa trên mã lớn nhất đang có. */
function createCodeGenerator(client) {
  const cache = new Map();

  return async function nextCode(table, column, prefix, width) {
    const key = `${table}.${column}:${prefix}`;
    if (!cache.has(key)) {
      // table/column là hằng số nội bộ, không lấy từ input người dùng.
      const { rows } = await client.query(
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

function assertLength(value, max, label) {
  if (value.length > max) {
    throw new Error(`${label} dài ${value.length} ký tự, vượt giới hạn ${max}: "${value}"`);
  }
}

/** Xóa dữ liệu của khách sạn seed cũ (nếu có) theo email, không đụng khách sạn khác. */
async function clearSeedHotel(client, email) {
  const { rows } = await client.query(
    'SELECT ks_ma, dc_ma FROM khachsan WHERE ks_email = $1',
    [email]
  );
  if (!rows.length) return 0;

  const ROOM_IDS = `SELECT p.phong_ma
                      FROM phong p
                      JOIN tang t ON t.tang_stt = p.tang_stt
                      JOIN khu k ON k.khu_ma = t.khu_ma
                     WHERE k.ks_ma = $1`;

  for (const row of rows) {
    const ksMa = row.ks_ma;

    await client.query(`DELETE FROM chi_tiet_tt_duyet_phong WHERE phong_ma IN (${ROOM_IDS})`, [ksMa]);
    await client.query(`DELETE FROM gia_phong WHERE phong_ma IN (${ROOM_IDS})`, [ksMa]);
    await client.query(`DELETE FROM tiennghi_phong WHERE phong_ma IN (${ROOM_IDS})`, [ksMa]);
    await client.query(`DELETE FROM hinhanhphong WHERE phong_ma IN (${ROOM_IDS})`, [ksMa]);
    await client.query(`DELETE FROM phong WHERE phong_ma IN (${ROOM_IDS})`, [ksMa]);
    await client.query(
      'DELETE FROM tang WHERE khu_ma IN (SELECT khu_ma FROM khu WHERE ks_ma = $1)',
      [ksMa]
    );
    await client.query('DELETE FROM khu WHERE ks_ma = $1', [ksMa]);
    await client.query('DELETE FROM hinhanhkhachsan WHERE ks_ma = $1', [ksMa]);
    await client.query('DELETE FROM danhmucphong WHERE ks_ma = $1', [ksMa]);
    await client.query('DELETE FROM phong_khung_gio WHERE ks_ma = $1', [ksMa]);
    await client.query('DELETE FROM khachsan WHERE ks_ma = $1', [ksMa]);
    if (row.dc_ma) {
      await client.query('DELETE FROM dia_chi WHERE dc_ma = $1', [row.dc_ma]);
    }
  }

  return rows.length;
}

function addDays(date, days) {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function toDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Ảnh đã tải về bằng downloadVinpearlImages.js thì dùng đường dẫn nội bộ,
 * chưa tải thì giữ URL gốc.
 */
function loadLocalImages() {
  if (!fs.existsSync(IMAGE_MANIFEST_FILE)) return new Map();
  const manifest = JSON.parse(fs.readFileSync(IMAGE_MANIFEST_FILE, 'utf8'));
  return new Map(manifest.images.map((image) => [image.url, image.path]));
}

async function seed(client, data, options) {
  const nextCode = createCodeGenerator(client);
  const localImages = loadLocalImages();
  const imageLink = (url) => localImages.get(url) || url;
  const stats = {
    hotel: 0,
    zone: 0,
    floors: 0,
    roomTypes: 0,
    rooms: 0,
    hotelImages: 0,
    roomImages: 0,
    roomPhotos: 0,
    amenities: 0,
    prices: 0,
    statuses: 0,
  };

  const roomsPerType = options.roomsPerType ?? data.roomsPerType ?? 20;
  const floors = options.floors ?? data.floors ?? 8;

  // Mô hình phòng:
  // - Các hạng đầu: phòng tạo kiểu "hàng loạt" ⇒ độc lập, mỗi phòng có
  //   trạng thái + tiện nghi riêng (`nhom_phong_ma = NULL`).
  // - Hạng cuối: nhóm demo "đại diện + phòng con" ⇒ chỉ đại diện có trạng thái
  //   và tiện nghi; phòng con cùng tầng kế thừa khi đọc.
  const demoChildren = Math.max(Math.min(roomsPerType - 1, 3), 0);
  const independentTypes = Math.max(data.roomTypes.length - 1, 0);
  const totalRooms =
    roomsPerType * independentTypes + (data.roomTypes.length ? 1 + demoChildren : 0);

  const removed = await clearSeedHotel(client, data.hotel.email);
  if (removed) {
    console.log(`Đã xóa ${removed} khách sạn seed cũ (email ${data.hotel.email}).`);
  }

  const ksMa = await nextCode('khachsan', 'ks_ma', 'KS', 7);
  const dcMa = await nextCode('dia_chi', 'dc_ma', 'DC', 7);
  const khuMa = await nextCode('khu', 'khu_ma', 'KHU', 7);

  assertLength(data.hotel.name, 50, 'Tên khách sạn');
  assertLength(data.zone.name, 50, 'Tên khu');
  assertLength(data.hotel.addressText, 1000, 'Địa chỉ');

  // Địa chỉ
  await client.query(
    'INSERT INTO dia_chi (dc_ma, dc_mota, dc_gps, xa_ma) VALUES ($1, $2, $3, $4)',
    [dcMa, data.hotel.addressText, null, data.hotel.xaMa]
  );

  // Khách sạn + tài khoản đăng nhập
  const hash = bcrypt.hashSync(options.password, 10);
  await client.query(
    `INSERT INTO khachsan
       (ks_ma, ks_ten, ks_sdt, ks_ts_tang, ks_ts_phong, ks_danhgia,
        ks_email, ks_hashpass, ks_theodoi, dc_ma)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 0, $9)`,
    [
      ksMa,
      data.hotel.name,
      data.hotel.phone,
      floors,
      totalRooms,
      data.hotel.rating,
      data.hotel.email,
      hash,
      dcMa,
    ]
  );
  stats.hotel = 1;

  // Khu
  await client.query(
    'INSERT INTO khu (khu_ma, khu_ten, khu_mota, ks_ma) VALUES ($1, $2, $3, $4)',
    [khuMa, data.zone.name, data.hotel.description || data.zone.description || null, ksMa]
  );
  stats.zone = 1;

  // Tầng
  const floorCodes = [];
  for (let i = 1; i <= floors; i += 1) {
    const tangMa = await nextCode('tang', 'tang_stt', 'TANG', 6);
    const tangTen = `Tầng ${String(i).padStart(2, '0')}`;
    await client.query(
      'INSERT INTO tang (tang_stt, tang_ten, khu_ma, thu_tu) VALUES ($1, $2, $3, $4)',
      [tangMa, tangTen, khuMa, i]
    );
    floorCodes.push(tangMa);
    stats.floors += 1;
  }

  // Ảnh khách sạn
  if (options.images) {
    for (let i = 0; i < data.hotel.images.length; i += 1) {
      const haksMa = await nextCode('hinhanhkhachsan', 'haks_ma', 'HKS', 7);
      await client.query(
        `INSERT INTO hinhanhkhachsan
           (haks_ma, haks_link, haks_anhchinh, haks_mota, haks_sothutu, ks_ma)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [haksMa, imageLink(data.hotel.images[i]), i === 0, 'Ảnh khách sạn', i + 1, ksMa]
      );
      stats.hotelImages += 1;
    }
  }

  // Khung giờ + giá phòng mô phỏng
  let kgMa = null;
  if (options.prices) {
    kgMa = await nextCode('phong_khung_gio', 'kg_ma', 'KG', 8);
    await client.query(
      `INSERT INTO phong_khung_gio (kg_ma, kg_ten, kg_checkin, kg_checkout, ks_ma)
       VALUES ($1, $2, $3, $4, $5)`,
      [kgMa, 'Tiêu chuẩn 14:00 - 12:00', '14:00', '12:00', ksMa]
    );
  }

  // Tiện nghi: lấy tên thật từ bảng tien_nghi
  const amenityNames = new Map();
  if (options.amenities && data.amenities.length) {
    const { rows } = await client.query(
      'SELECT tn_ma, tn_ten FROM tien_nghi WHERE tn_ma = ANY($1)',
      [data.amenities]
    );
    for (const row of rows) amenityNames.set(row.tn_ma, row.tn_ten);
    if (amenityNames.size !== data.amenities.length) {
      console.warn(
        `Cảnh báo: ${data.amenities.length - amenityNames.size} mã tiện nghi không có trong bảng tien_nghi, sẽ bỏ qua.`
      );
    }
    const photoAmenity = data.photoAmenity || DEFAULT_PHOTO_AMENITY;
    if (options.images && !amenityNames.has(photoAmenity)) {
      console.warn(
        `Cảnh báo: tiện nghi chứa ảnh phòng (${photoAmenity}) không nằm trong danh sách tiện nghi, phòng sẽ không có ảnh.`
      );
    }
  }

  const today = new Date();
  let roomIndex = 0;

  for (let typeIndex = 0; typeIndex < data.roomTypes.length; typeIndex += 1) {
    const type = data.roomTypes[typeIndex];
    assertLength(type.name, 50, 'Tên hạng phòng');
    const dmpMa = await nextCode('danhmucphong', 'dmp_ma', 'DMP', 7);

    await client.query(
      `INSERT INTO danhmucphong (dmp_ma, dmp_ten, dmp_mota, dmp_icon, ks_ma)
       VALUES ($1, $2, $3, NULL, $4)`,
      [dmpMa, type.name, type.description || null, ksMa]
    );
    stats.roomTypes += 1;

    const isDemoType = typeIndex === data.roomTypes.length - 1;
    const nhomPhongMa = isDemoType ? `GRP${Date.now()}` : null;
    const typeRoomCount = isDemoType ? 1 + demoChildren : roomsPerType;

    for (let i = 0; i < typeRoomCount; i += 1) {
      const phongMa = await nextCode('phong', 'phong_ma', 'P', 7);
      const phongTen = `${type.name} ${String(i + 1).padStart(2, '0')}`;
      assertLength(phongTen, 50, 'Tên phòng');

      const isDaiDien = isDemoType && i === 0;
      // Nhóm demo nằm trọn trên tầng đầu để thấy rõ đại diện + phòng con.
      const tangMa = isDemoType
        ? floorCodes[0]
        : floorCodes[roomIndex % floorCodes.length];

      await client.query(
        `INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ($1, $2, $3, $4, 0, 0, 0, $5, $6, $7, $8, $9, $10)`,
        [
          phongMa,
          phongTen,
          phongTen,
          type.capacity,
          tangMa,
          dmpMa,
          type.lpMa,
          NDV_MA,
          isDaiDien,
          nhomPhongMa,
        ]
      );
      stats.rooms += 1;

      // Ảnh phòng
      if (options.images && type.images.length) {
        for (let imgIndex = 0; imgIndex < type.images.length; imgIndex += 1) {
          const haphongMa = await nextCode('hinhanhphong', 'haphong_ma', 'HP', 7);
          await client.query(
            `INSERT INTO hinhanhphong
               (haphong_ma, haphong_link, haphong_anhchinh, haphong_mota, phong_ma)
             VALUES ($1, $2, $3, $4, $5)`,
            [haphongMa, imageLink(type.images[imgIndex]), imgIndex === 0, 'Ảnh phòng', phongMa]
          );
          stats.roomImages += 1;
        }
      }

      // Tiện nghi phòng: phòng độc lập và phòng đại diện giữ bản ghi riêng;
      // phòng con đọc ké tiện nghi của phòng đại diện. Riêng tiện nghi
      // `photoAmenity` nhận thêm ảnh của hạng phòng, vì giao diện lấy gallery
      // ảnh từ `tiennghi_phong.pha_link`.
      if ((!nhomPhongMa || isDaiDien) && options.amenities && amenityNames.size) {
        const photoAmenity = data.photoAmenity || DEFAULT_PHOTO_AMENITY;
        let order = 0;
        for (const [tnMa, tnTen] of amenityNames) {
          const photos =
            options.images && tnMa === photoAmenity && type.images.length
              ? type.images
              : [null];

          for (let photoIndex = 0; photoIndex < photos.length; photoIndex += 1) {
            const phaMa = await nextCode('tiennghi_phong', 'pha_ma', 'PHA', 7);
            const link = photos[photoIndex] ? imageLink(photos[photoIndex]) : null;
            await client.query(
              `INSERT INTO tiennghi_phong
                 (tn_ma, phong_ma, pha_ma, pha_link, pha_anhchinh, pha_mota,
                  pha_sothutu, tn_sothutu)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
              [
                tnMa,
                phongMa,
                phaMa,
                link,
                Boolean(link) && photoIndex === 0,
                link ? `Ảnh phòng ${type.name}` : tnTen,
                link ? photoIndex : order,
                order,
              ]
            );
            stats.amenities += 1;
            if (link) stats.roomPhotos += 1;
          }

          order += 1;
        }
      }

      // Giá mô phỏng 7 ngày tới
      if (options.prices && kgMa) {
        for (let day = 0; day < PRICE_DAYS; day += 1) {
          const ngay = toDateString(addDays(today, day));
          await client.query(
            `INSERT INTO gia_phong
               (gp_thoidiem, gp_giathue, phong_ma, kg_ma, gp_ten_dot,
                gp_ngaybatdau, gp_ngayketthuc, so_luong)
             VALUES ($1, $2, $3, $4, $5, $6, $7, 1)`,
            [
              ngay,
              type.mockPricePerNight,
              phongMa,
              kgMa,
              'Giá mô phỏng (seed)',
              ngay,
              ngay,
            ]
          );
          stats.prices += 1;
        }
      }

      // Trạng thái duyệt: phòng độc lập và phòng đại diện có bản ghi;
      // phòng con kế thừa trạng thái của đại diện.
      if (!nhomPhongMa || isDaiDien) {
        await client.query(
          `INSERT INTO chi_tiet_tt_duyet_phong (phong_ma, ttdp_ma, yeu_cau_ks)
           VALUES ($1, 'TTDP01', $2)`,
          [phongMa, 'Dữ liệu seed để test']
        );
        stats.statuses += 1;
      }

      roomIndex += 1;
    }
  }

  return { stats, ksMa, email: data.hotel.email };
}

async function main() {
  const options = parseArgs(process.argv);
  if (options.help) {
    printHelp();
    return;
  }

  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const client = await db.connect();

  try {
    await client.query('BEGIN');
    const result = await seed(client, data, options);

    if (options.dryRun) {
      await client.query('ROLLBACK');
      console.log('\n[DRY-RUN] Đã ROLLBACK, database không thay đổi.');
    } else {
      await client.query('COMMIT');
      console.log('\nĐã COMMIT dữ liệu seed.');
    }

    console.log('\n===== KẾT QUẢ =====');
    console.log(`Khách sạn:      ${data.hotel.name} (${result.ksMa})`);
    console.log(`Khu:            ${result.stats.zone}`);
    console.log(`Tầng:           ${result.stats.floors}`);
    console.log(`Hạng phòng:     ${result.stats.roomTypes}`);
    console.log(`Phòng:          ${result.stats.rooms}`);
    console.log(`Ảnh khách sạn:  ${result.stats.hotelImages}`);
    console.log(`Ảnh phòng:      ${result.stats.roomImages}`);
    console.log(`Ảnh gắn tiện nghi: ${result.stats.roomPhotos}`);
    console.log(`Tiện nghi phòng:${result.stats.amenities}`);
    console.log(`Giá phòng:      ${result.stats.prices}`);
    console.log(`Trạng thái duyệt: ${result.stats.statuses}`);
    console.log(`\nTài khoản test: ${result.email}`);
    console.log(`Mật khẩu test:  ${options.password}`);
    console.log('\nLưu ý: ảnh dùng file nội bộ nếu đã tải (manifest), ngược lại dùng URL CDN; giá phòng là giá mô phỏng để test.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('\nLỖI, đã ROLLBACK:', error.message);
    if (error.detail) console.error('Chi tiết:', error.detail);
    process.exitCode = 1;
  } finally {
    client.release();
    await db.pool.end();
  }
}

main().catch((error) => {
  console.error('LỖI:', error.message);
  process.exitCode = 1;
});
