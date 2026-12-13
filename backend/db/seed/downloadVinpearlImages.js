// db/seed/downloadVinpearlImages.js
//
// Tải toàn bộ ảnh đang dùng trong bộ dữ liệu seed Vinpearl về thư mục tĩnh của backend
// (backend/public/uploads/seed/vinpearl/...), rồi sinh file SQL đổi link ảnh trong CSDL
// từ URL CDN sang đường dẫn nội bộ.
//
// Script này CHỈ tải file và sinh file SQL. Không ghi vào CSDL.
// Người dùng tự chạy file SQL sau khi kiểm tra.
//
// Chạy trong thư mục backend:
//   node db/seed/downloadVinpearlImages.js
//   node db/seed/downloadVinpearlImages.js --force
//
// Tùy chọn:
//   --force    Tải lại cả ảnh đã có.

const fs = require('fs');
const fsp = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const DATA_FILE = path.join(__dirname, 'data', 'vinpearl-fiesta-phu-quoc.json');
const MANIFEST_FILE = path.join(__dirname, 'data', 'vinpearl-images.manifest.json');
const SQL_FILE = path.join(__dirname, 'update_image_links.sql');
const UPLOAD_ROOT = path.join(__dirname, '../../public/uploads/seed/vinpearl');
const MAX_WARN_BYTES = 5 * 1024 * 1024; // BE-UP-02: 5MB/ảnh

function parseArgs(argv) {
  return { force: argv.includes('--force') };
}

function slugify(text, max = 40) {
  const slug = String(text)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return (slug || 'image').slice(0, max).replace(/-+$/g, '');
}

function extensionOf(url, contentType) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  const ext = path.extname(pathname).toLowerCase();
  if (/^\.(jpe?g|png|webp|gif)$/.test(ext)) return ext === '.jpeg' ? '.jpg' : ext;
  if (contentType === 'image/png') return '.png';
  if (contentType === 'image/webp') return '.webp';
  if (contentType === 'image/gif') return '.gif';
  return '.jpg';
}

function hashOf(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 6);
}

/** Gom URL ảnh theo mục đích sử dụng. */
function collectImages(data) {
  const hotel = [];
  const rooms = [];

  for (const url of data.hotel.images) hotel.push(url);
  for (const room of data.roomTypes) {
    for (const url of room.images) rooms.push(url);
  }

  return { hotel: [...new Set(hotel)], rooms: [...new Set(rooms)] };
}

async function downloadOne(url, folder, index, force) {
  const response = await fetch(url, {
    headers: {
      'user-agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    },
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} khi tải ${url}`);
  }

  const contentType = (response.headers.get('content-type') || '').split(';')[0].trim();
  if (!contentType.startsWith('image/')) {
    throw new Error(`Không phải ảnh (${contentType || 'không rõ'}): ${url}`);
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = extensionOf(url, contentType);
  const urlPath = decodeURIComponent(new URL(url).pathname);
  const baseName = slugify(path.basename(urlPath, path.extname(urlPath)));
  const fileName = `${String(index + 1).padStart(2, '0')}-${baseName}-${hashOf(url)}${ext}`;
  const dir = path.join(UPLOAD_ROOT, folder);
  const filePath = path.join(dir, fileName);
  const publicPath = `/uploads/seed/vinpearl/${folder}/${fileName}`;

  await fsp.mkdir(dir, { recursive: true });

  let bytes = buffer.length;
  const existed = fs.existsSync(filePath);
  if (!existed || force) {
    await fsp.writeFile(filePath, buffer);
  } else {
    bytes = fs.statSync(filePath).size;
  }

  return {
    url,
    path: publicPath,
    bytes,
    contentType,
    downloaded: !existed || force,
  };
}

function buildSql(data, manifest) {
  const byUrl = new Map(manifest.images.map((image) => [image.url, image.path]));
  const seedEmail = String(data.hotel.email).replace(/'/g, "''");

  const hotelUrls = data.hotel.images.filter((url) => byUrl.has(url));
  const roomUrls = [...new Set(data.roomTypes.flatMap((room) => room.images))].filter((url) =>
    byUrl.has(url)
  );

  const lines = [
    '-- Tự sinh bởi backend/db/seed/downloadVinpearlImages.js',
    `-- Thời điểm: ${new Date().toISOString()}`,
    '-- Đổi link ảnh Vinpearl từ URL CDN sang file trong backend/public/uploads.',
    '-- Chạy file này bằng psql hoặc công cụ CSDL của bạn.',
    '',
    'BEGIN;',
    '',
  ];

  if (hotelUrls.length) {
    lines.push('-- Ảnh khách sạn');
    lines.push('UPDATE hinhanhkhachsan');
    lines.push('   SET haks_link = CASE haks_link');
    for (const url of hotelUrls) {
      lines.push(`     WHEN '${url.replace(/'/g, "''")}' THEN '${byUrl.get(url)}'`);
    }
    lines.push('     ELSE haks_link');
    lines.push('   END');
    lines.push(
      ` WHERE haks_link IN (${hotelUrls.map((url) => `'${url.replace(/'/g, "''")}'`).join(', ')})`
    );
    lines.push(
      `   AND ks_ma IN (SELECT ks_ma FROM khachsan WHERE ks_email = '${seedEmail}');`
    );
    lines.push('');
  }

  if (roomUrls.length) {
    lines.push('-- Ảnh phòng (áp dụng cho mọi phòng đang dùng các URL này)');
    lines.push('UPDATE hinhanhphong');
    lines.push('   SET haphong_link = CASE haphong_link');
    for (const url of roomUrls) {
      lines.push(`     WHEN '${url.replace(/'/g, "''")}' THEN '${byUrl.get(url)}'`);
    }
    lines.push('     ELSE haphong_link');
    lines.push('   END');
    lines.push(
      ` WHERE haphong_link IN (${roomUrls.map((url) => `'${url.replace(/'/g, "''")}'`).join(', ')})`
    );
    lines.push('   AND phong_ma IN (');
    lines.push('     SELECT p.phong_ma');
    lines.push('       FROM phong p');
    lines.push('       JOIN tang t ON t.tang_stt = p.tang_stt');
    lines.push('       JOIN khu k ON k.khu_ma = t.khu_ma');
    lines.push('       JOIN khachsan ks ON ks.ks_ma = k.ks_ma');
    lines.push(`      WHERE ks.ks_email = '${seedEmail}'`);
    lines.push('   );');
    lines.push('');
  }

  lines.push('COMMIT;', '');

  return { sql: lines.join('\n'), hotelUrls, roomUrls };
}

async function main() {
  const { force } = parseArgs(process.argv);
  const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  const groups = collectImages(data);

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: data.source,
    images: [],
  };

  let index = 0;
  for (const url of groups.hotel) {
    const item = await downloadOne(url, 'hotel', index, force);
    manifest.images.push({ ...item, usage: ['hotel'] });
    console.log(`${item.downloaded ? 'Đã tải' : 'Bỏ qua'} ${item.path} (${item.bytes} bytes)`);
    index += 1;
  }

  index = 0;
  for (const url of groups.rooms) {
    const item = await downloadOne(url, 'rooms', index, force);
    manifest.images.push({ ...item, usage: ['room'] });
    console.log(`${item.downloaded ? 'Đã tải' : 'Bỏ qua'} ${item.path} (${item.bytes} bytes)`);
    index += 1;
  }

  const { sql, hotelUrls, roomUrls } = buildSql(data, manifest);

  await fsp.writeFile(MANIFEST_FILE, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  await fsp.writeFile(SQL_FILE, sql, 'utf8');

  const totalBytes = manifest.images.reduce((sum, image) => sum + image.bytes, 0);
  const large = manifest.images.filter((image) => image.bytes > MAX_WARN_BYTES);

  console.log('\n===== KẾT QUẢ =====');
  console.log(`Ảnh khách sạn: ${groups.hotel.length}`);
  console.log(`Ảnh phòng:     ${groups.rooms.length}`);
  console.log(`Tổng file:     ${manifest.images.length}`);
  console.log(`Tổng dung lượng: ${(totalBytes / 1024 / 1024).toFixed(2)} MB`);
  console.log(`Manifest:      ${path.relative(process.cwd(), MANIFEST_FILE)}`);
  console.log(`SQL cập nhật:  ${path.relative(process.cwd(), SQL_FILE)}`);
  console.log(`\nSQL sẽ đổi ${hotelUrls.length} link ảnh khách sạn và ${roomUrls.length} link ảnh phòng.`);

  if (large.length) {
    console.log(`\nCảnh báo: ${large.length} ảnh lớn hơn 5MB (giới hạn upload của hệ thống):`);
    for (const image of large) console.log(`- ${image.path}: ${(image.bytes / 1024 / 1024).toFixed(2)} MB`);
  }

  console.log('\nChưa ghi CSDL. Chạy file SQL ở trên để cập nhật link ảnh.');
}

main().catch((error) => {
  console.error('LỖI:', error.message);
  process.exitCode = 1;
});
