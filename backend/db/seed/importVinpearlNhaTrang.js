// db/seed/importVinpearlNhaTrang.js
//
// Nạp 9 hạng phòng + ảnh của Vinpearl Beachfront Nha Trang
// (https://vinpearl.com/vi/hotels/vinpearl-beachfront-nha-trang/rooms)
// vào một khách sạn đã có trong CSDL — KHÔNG tạo khách sạn/khu/tầng.
//
// Chỉ nạp: tên hạng phòng, diện tích, sức chứa, loại phòng, danh mục phòng, ảnh.
// KHÔNG nạp: tiện nghi, giá phòng, trạng thái duyệt.
//
// Chạy trong thư mục backend:
//   node db/seed/importVinpearlNhaTrang.js --dry-run
//   node db/seed/importVinpearlNhaTrang.js
//
// Tùy chọn:
//   --dry-run              Chạy trong transaction rồi ROLLBACK; không tải ảnh.
//   --hotel=<KS_Ma>        Ghi đè khách sạn đích (mặc định lấy từ JSON: KS0000002).
//   --khu=<tên khu>        Ghi đè khu (mặc định lấy từ JSON: "Khu A").
//   --children=<n>         Số phòng vật lý cho mỗi hạng (mặc định lấy từ JSON: 3).
//   --no-images            Không chèn ảnh phòng.
//   --no-download          Không tải ảnh về, lưu URL CDN vào `haphong_link`.
//   --force                Xoá các nhóm phòng đã nạp trước đó (theo 9 tên hạng) rồi nạp lại.
//   --skip-verify          Bỏ qua kiểm tra sha256 danh sách URL ảnh trong JSON.
//   --help                 In hướng dẫn.
//
// Lưu ý:
// - Ảnh thuộc bản quyền Vinpearl, CHỈ dùng cho môi trường test nội bộ.
// - `phong_ten` do trigger `trg_check_duplicate_room_name` giữ duy nhất trong khách sạn
//   ⇒ mỗi hạng là một nhóm: 1 phòng đại diện (tên hạng, không có số phòng) + n phòng
//   vật lý mang số phòng dạng AA.101.
// - Ảnh chỉ gắn cho phòng đại diện; phòng vật lý đọc ké ảnh theo `nhom_phong_ma`
//   (`hinhAnhPhongModel`), nên gallery của cả nhóm vẫn đủ ảnh.
// - Không ghi dòng trạng thái ⇒ các phòng mới hiện "Chưa gửi duyệt".

const crypto = require('crypto');
const fsp = require('fs/promises');
const path = require('path');

const db = require('../../src/config/db');

const DATA_FILE = path.join(__dirname, 'data', 'vinpearl-nha-trang.json');
const IMAGE_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'seed', 'vinpearl-nha-trang');
const IMAGE_URL_PATH = '/uploads/seed/vinpearl-nha-trang';
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // BE-UP-02: 5MB/ảnh
const MAX_PHONG_TEN = 50;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function parseArgs(argv) {
  const options = {
    dryRun: false,
    hotel: null,
    khu: null,
    children: null,
    images: true,
    download: true,
    force: false,
    verify: true,
    help: false,
  };

  for (const arg of argv.slice(2)) {
    if (arg === '--dry-run') options.dryRun = true;
    else if (arg === '--no-images') options.images = false;
    else if (arg === '--no-download') options.download = false;
    else if (arg === '--force') options.force = true;
    else if (arg === '--skip-verify') options.verify = false;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('--hotel=')) options.hotel = arg.slice('--hotel='.length).trim();
    else if (arg.startsWith('--khu=')) options.khu = arg.slice('--khu='.length).trim();
    else if (arg.startsWith('--children=')) options.children = Number(arg.split('=')[1]);
    else throw new Error(`Tham số không hỗ trợ: ${arg}`);
  }

  if (options.children !== null && (!Number.isInteger(options.children) || options.children < 0)) {
    throw new Error('--children phải là số nguyên >= 0');
  }
  if (options.hotel === '') throw new Error('--hotel không được rỗng');
  if (options.khu === '') throw new Error('--khu không được rỗng');

  return options;
}

function printHelp() {
  console.log(`Cách dùng: node db/seed/importVinpearlNhaTrang.js [tùy chọn]

  --dry-run              Chạy thử rồi ROLLBACK, không ghi CSDL, không tải ảnh
  --hotel=<KS_Ma>        Khách sạn đích (mặc định từ JSON: KS0000002)
  --khu=<ten>            Khu chứa phòng (mặc định từ JSON: "Khu A")
  --children=<n>         Số phòng vật lý mỗi hạng (mặc định từ JSON: 3)
  --no-images            Không chèn ảnh phòng
  --no-download          Lưu URL CDN thay vì tải ảnh về máy
  --force                Xoá nhóm phòng đã nạp trước đó rồi nạp lại
  --skip-verify          Bỏ qua kiểm tra sha256 danh sách URL ảnh
  --help                 In hướng dẫn này`);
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
        const match = String(row.code).match(/^([A-Z_]+)(\d+)$/);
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

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** "AA-1" → { prefix: 'AA', index: '1' }; tên tầng khác dạng thì dùng số thứ tự. */
function parseFloorCode(tangTen, order) {
  const match = String(tangTen).match(/^(.+?)[-_. ]?(\d+)$/);
  if (match) return { prefix: match[1].toUpperCase(), index: match[2] };
  return { prefix: String(tangTen).toUpperCase(), index: String(order) };
}

function readData() {
  const raw = require(DATA_FILE); // eslint-disable-line global-require
  return raw;
}

function verifyImageList(data, enabled) {
  const urls = data.roomTypes.flatMap((type) => type.images);
  const unique = [...new Set(urls)].sort();
  const declared = data.source.uniqueImages;

  if (urls.length !== unique.length) {
    throw new Error(`JSON có ảnh trùng: ${urls.length} dòng nhưng chỉ ${unique.length} URL khác nhau`);
  }
  if (declared && declared !== unique.length) {
    throw new Error(`JSON khai báo ${declared} ảnh nhưng có ${unique.length} URL`);
  }
  if (!enabled) return unique.length;

  const actual = crypto.createHash('sha256').update(unique.join('\n')).digest('hex');
  if (data.source.urlHash && actual !== data.source.urlHash) {
    throw new Error(
      `sha256 danh sách URL không khớp JSON.\n  JSON: ${data.source.urlHash}\n  Thực: ${actual}`
    );
  }
  return unique.length;
}

/** Khách sạn + khu + tầng đích phải có sẵn — script không tạo mới. */
async function resolveTarget(client, data, options) {
  const ksMa = options.hotel || data.target.ksMa;
  const khuTen = options.khu || data.target.khuTen;

  const hotel = await client.query('SELECT ks_ma, ks_ten FROM khachsan WHERE ks_ma = $1', [ksMa]);
  if (!hotel.rows.length) {
    throw new Error(`Không tìm thấy khách sạn "${ksMa}" — script không tự tạo khách sạn`);
  }

  const khu = await client.query(
    'SELECT khu_ma, khu_ten FROM khu WHERE ks_ma = $1 AND lower(khu_ten) = lower($2)',
    [ksMa, khuTen]
  );
  if (!khu.rows.length) {
    throw new Error(`Không tìm thấy khu "${khuTen}" trong khách sạn ${ksMa}`);
  }

  const floorNames = data.target.floors || [];
  if (!floorNames.length) throw new Error('JSON thiếu danh sách tầng (target.floors)');

  const floors = new Map();
  for (const [index, name] of floorNames.entries()) {
    const row = await client.query(
      'SELECT tang_stt, tang_ten FROM tang WHERE khu_ma = $1 AND lower(tang_ten) = lower($2)',
      [khu.rows[0].khu_ma, name]
    );
    if (!row.rows.length) {
      throw new Error(`Không tìm thấy tầng "${name}" trong khu "${khu.rows[0].khu_ten}"`);
    }
    floors.set(name, { ...row.rows[0], ...parseFloorCode(row.rows[0].tang_ten, index + 1) });
  }

  return { ksMa, ksTen: hotel.rows[0].ks_ten, khu: khu.rows[0], floors };
}

async function assertCatalogs(client, data) {
  for (const type of data.roomTypes) {
    const lp = await client.query('SELECT 1 FROM loaiphong WHERE lp_ma = $1', [type.lpMa]);
    if (!lp.rows.length) throw new Error(`Không có loại phòng "${type.lpMa}" (hạng: ${type.name})`);

    if (type.dmpMa) {
      const dmp = await client.query('SELECT 1 FROM danhmucphong WHERE dmp_ma = $1', [type.dmpMa]);
      if (!dmp.rows.length) {
        throw new Error(`Không có danh mục phòng "${type.dmpMa}" (hạng: ${type.name})`);
      }
    }
    if (!data.target.ndvMa) throw new Error('JSON thiếu target.ndvMa');
  }
}

/** Xoá nhóm phòng của 9 hạng (chỉ trong khách sạn đích) khi chạy `--force`. */
async function clearExisting(client, ksMa, names) {
  const found = await client.query(
    `SELECT p.phong_ma, p.nhom_phong_ma
       FROM phong p
       JOIN tang t ON t.tang_stt = p.tang_stt
       JOIN khu k ON k.khu_ma = t.khu_ma
      WHERE k.ks_ma = $1 AND p.phong_ten = ANY($2::varchar[])`,
    [ksMa, names]
  );
  if (!found.rows.length) return 0;

  const directIds = found.rows.map((row) => row.phong_ma);
  const groups = [...new Set(found.rows.map((row) => row.nhom_phong_ma).filter(Boolean))];

  const members = groups.length
    ? await client.query('SELECT phong_ma FROM phong WHERE nhom_phong_ma = ANY($1::varchar[])', [groups])
    : { rows: [] };
  const ids = [...new Set([...directIds, ...members.rows.map((row) => row.phong_ma)])];

  // Thứ tự xoá theo khoá ngoại trỏ tới `phong`.
  for (const table of [
    'danhgiaphong',
    'phong_ton_ngay',
    'phong_da_dat',
    'chitiethd_phong',
    'chi_tiet_tt_phong',
    'chi_tiet_tt_duyet_phong',
    'gia_phong',
    'tiennghi_phong',
    'hinhanhphong',
  ]) {
    await client.query(`DELETE FROM ${table} WHERE phong_ma = ANY($1::varchar[])`, [ids]);
  }
  await client.query('DELETE FROM phong WHERE phong_ma = ANY($1::varchar[])', [ids]);

  return ids.length;
}

/** Lập kế hoạch phòng: đại diện + phòng vật lý, đánh số AA.101 theo tầng. */
function buildPlan(data, options, target) {
  const children = options.children ?? data.target.childrenPerType ?? 3;
  const counters = new Map();
  const plan = [];

  for (const type of data.roomTypes) {
    const floor = target.floors.get(type.floor);
    if (!floor) throw new Error(`Hạng "${type.name}" trỏ tới tầng "${type.floor}" không có trong JSON`);

    const rooms = [{ ten: type.name, so: null, isDaiDien: true }];
    for (let i = 0; i < children; i += 1) {
      const seq = (counters.get(type.floor) || 0) + 1;
      counters.set(type.floor, seq);
      const so = `${floor.prefix}.${floor.index}${pad2(seq)}`;
      rooms.push({ ten: so, so, isDaiDien: false });
    }

    plan.push({ type, floor, rooms });
  }

  return plan;
}

async function downloadImages(client, data, options) {
  const result = new Map();
  if (!options.images) return result;
  // --no-download: vẫn chèn ảnh nhưng giữ URL CDN thay vì file nội bộ.
  if (!options.download) {
    for (const type of data.roomTypes) result.set(type.slug, type.images);
    return result;
  }

  await fsp.mkdir(IMAGE_DIR, { recursive: true });

  for (const type of data.roomTypes) {
    const links = [];
    for (const [index, url] of type.images.entries()) {
      const ext = (path.extname(new URL(url).pathname) || '.jpg').toLowerCase();
      const file = `${type.slug}-${pad2(index + 1)}${ext}`;
      const dest = path.join(IMAGE_DIR, file);
      const link = `${IMAGE_URL_PATH}/${file}`;

      let size = 0;
      try {
        size = (await fsp.stat(dest)).size;
      } catch {
        size = 0;
      }

      if (size > 0 && !options.force) {
        links.push(link);
        continue;
      }

      const res = await fetch(url, { headers: { 'user-agent': USER_AGENT, accept: 'image/*' } });
      if (!res.ok) throw new Error(`Tải ảnh thất bại (HTTP ${res.status}): ${url}`);

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.startsWith('image/')) {
        throw new Error(`URL không trả về ảnh (${contentType}): ${url}`);
      }

      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length > MAX_IMAGE_BYTES) {
        throw new Error(
          `Ảnh vượt ${MAX_IMAGE_BYTES} byte (BE-UP-02): ${buffer.length} byte — ${url}`
        );
      }

      await fsp.writeFile(dest, buffer);
      links.push(link);
    }
    result.set(type.slug, links);
  }

  return result;
}

async function seed(client, data, options, target) {
  const nextCode = createCodeGenerator(client);
  const planned = buildPlan(data, options, target);
  const names = planned.map((item) => item.type.name);
  const stats = { roomTypes: 0, rooms: 0, representatives: 0, roomImages: 0 };

  const existing = await client.query(
    `SELECT p.phong_ten
       FROM phong p
       JOIN tang t ON t.tang_stt = p.tang_stt
       JOIN khu k ON k.khu_ma = t.khu_ma
      WHERE k.ks_ma = $1 AND p.phong_ten = ANY($2::varchar[])`,
    [target.ksMa, names]
  );
  if (existing.rows.length) {
    if (!options.force) {
      throw new Error(
        `Khách sạn ${target.ksMa} đã có phòng trùng tên [${existing.rows
          .map((row) => row.phong_ten)
          .join(', ')}]. Chạy lại với --force để xoá nhóm cũ và nạp lại.`
      );
    }
    const removed = await clearExisting(client, target.ksMa, names);
    console.log(`--force: đã xoá ${removed} phòng của 9 hạng cũ.`);
  }

  const imageLinks = options.dryRun
    ? options.images
      ? new Map(data.roomTypes.map((type) => [type.slug, type.images]))
      : new Map()
    : await downloadImages(client, data, options);

  for (const item of planned) {
    const { type, floor, rooms } = item;
    const nhomPhongMa = `GRP${Date.now()}${stats.roomTypes}`;
    assertLength(nhomPhongMa, 50, 'Mã nhóm phòng');
    assertLength(type.name, MAX_PHONG_TEN, `Tên hạng phòng "${type.name}"`);

    const links = imageLinks.get(type.slug) || [];

    for (const room of rooms) {
      const phongMa = await nextCode('phong', 'phong_ma', 'P', 7);
      assertLength(room.ten, MAX_PHONG_TEN, 'Tên phòng');

      await client.query(
        `INSERT INTO phong
           (phong_ma, phong_ten, phong_so, phong_succhua, phong_dientich, phong_luotthich,
            phong_luotxem, phong_luotmua, tang_stt, dmp_ma, lp_ma, ndv_ma,
            is_dai_dien, nhom_phong_ma)
         VALUES ($1, $2, $3, $4, $5, 0, 0, 0, $6, $7, $8, $9, $10, $11)`,
        [
          phongMa,
          room.ten,
          room.so,
          type.capacity ?? null,
          type.area ?? null,
          floor.tang_stt,
          type.dmpMa ?? null,
          type.lpMa,
          data.target.ndvMa,
          room.isDaiDien,
          nhomPhongMa,
        ]
      );
      stats.rooms += 1;
      if (room.isDaiDien) stats.representatives += 1;

      // Ảnh chỉ gắn cho phòng đại diện; phòng vật lý đọc ké theo nhóm.
      if (room.isDaiDien && options.images) {
        for (const [index, link] of links.entries()) {
          const haphongMa = await nextCode('hinhanhphong', 'haphong_ma', 'HP', 7);
          await client.query(
            `INSERT INTO hinhanhphong
               (haphong_ma, haphong_link, haphong_anhchinh, haphong_sothutu, haphong_mota, phong_ma)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [haphongMa, link, index === 0, index, `Ảnh phòng ${index + 1}`, phongMa]
          );
          stats.roomImages += 1;
        }
      }
    }

    stats.roomTypes += 1;
  }

  return stats;
}

async function main() {
  const options = parseArgs(process.argv);
  if (options.help) {
    printHelp();
    return;
  }

  const data = readData();
  const uniqueImages = verifyImageList(data, options.verify);
  console.log(`Dữ liệu: ${data.roomTypes.length} hạng phòng, ${uniqueImages} ảnh khác nhau.`);
  if (options.verify && data.source.urlHash) console.log('sha256 danh sách URL ảnh: khớp JSON.');

  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const target = await resolveTarget(client, data, options);
    await assertCatalogs(client, data);

    console.log(
      `Đích: ${target.ksMa} — ${target.ksTen} / ${target.khu.khu_ten} (${target.khu.khu_ma})`
    );

    const planned = buildPlan(data, options, target);
    console.log('\n===== KẾ HOẠCH =====');
    for (const item of planned) {
      const kids = item.rooms
        .filter((room) => !room.isDaiDien)
        .map((room) => room.so)
        .join(', ');
      console.log(
        `- ${item.type.name} | ${item.floor.tang_ten} | ${item.type.area} m² | ` +
          `${item.type.capacity} khách | ${item.type.lpMa}/${item.type.dmpMa} | ` +
          `${item.type.images.length} ảnh | phòng vật lý: ${kids || '(không)'}`
      );
    }
    console.log(
      `Tổng: ${planned.length} hạng, ${planned.reduce((sum, item) => sum + item.rooms.length, 0)} phòng.`
    );

    if (options.dryRun) {
      console.log('\n[DRY-RUN] Không tải ảnh, không ghi CSDL.');
    }

    const stats = await seed(client, data, options, target);

    if (options.dryRun) {
      await client.query('ROLLBACK');
      console.log('\n[DRY-RUN] Đã ROLLBACK, database không thay đổi.');
    } else {
      await client.query('COMMIT');
      console.log('\nĐã COMMIT dữ liệu.');
    }

    console.log('\n===== KẾT QUẢ =====');
    console.log(`Hạng phòng:     ${stats.roomTypes}`);
    console.log(`Phòng đại diện: ${stats.representatives}`);
    console.log(`Phòng vật lý:   ${stats.rooms - stats.representatives}`);
    console.log(`Tổng phòng:     ${stats.rooms}`);
    console.log(`Ảnh phòng:      ${stats.roomImages}`);
    console.log('Trạng thái duyệt: không tạo dòng nào (hiện "Chưa gửi duyệt").');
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
