-- Tự sinh bởi backend/db/seed/downloadVinpearlImages.js
-- Thời điểm: 2026-12-13T03:58:47.877Z
-- Đổi link ảnh Vinpearl từ URL CDN sang file trong backend/public/uploads.
-- Chạy file này bằng psql hoặc công cụ CSDL của bạn.

BEGIN;

-- Ảnh khách sạn
UPDATE hinhanhkhachsan
   SET haks_link = CASE haks_link
     WHEN 'https://statics.vinpearl.com/VH1PQ_Facade3_1772702770.jpg' THEN '/uploads/seed/vinpearl/hotel/01-vh1pq-facade3-1772702770-5880e6.jpg'
     WHEN 'https://statics.vinpearl.com/VH1PQ_Lobby1%20(1)_1772702850.jpg' THEN '/uploads/seed/vinpearl/hotel/02-vh1pq-lobby1-1-1772702850-1aae8c.jpg'
     WHEN 'https://statics.vinpearl.com/Pool%20Bar%202026%20(1)_1773132793.jpg' THEN '/uploads/seed/vinpearl/hotel/03-pool-bar-2026-1-1773132793-568128.jpg'
     WHEN 'https://statics.vinpearl.com/phong-studio-vinholidays-phu-quoc-1_1772702915.jpg' THEN '/uploads/seed/vinpearl/hotel/04-phong-studio-vinholidays-phu-quoc-1-1772-7be1d9.jpg'
     WHEN 'https://statics.vinpearl.com/VH1PQ_Standard%20Room3_1772702962.jpg' THEN '/uploads/seed/vinpearl/hotel/05-vh1pq-standard-room3-1772702962-d8452b.jpg'
     WHEN 'https://statics.vinpearl.com/VH1PQ_Suite%20Room11_1772703098.jpg' THEN '/uploads/seed/vinpearl/hotel/06-vh1pq-suite-room11-1772703098-1ed0dc.jpg'
     WHEN 'https://statics.vinpearl.com/z7602628714783_c26bbc1bc5b73d905b6e13830c1edca0_1773044651.jpg' THEN '/uploads/seed/vinpearl/hotel/07-z7602628714783-c26bbc1bc5b73d905b6e13830-a49139.jpg'
     WHEN 'https://statics.vinpearl.com/vinholidays-fiesta-phu-quoc-banner-gallery_1679989840.jpg' THEN '/uploads/seed/vinpearl/hotel/08-vinholidays-fiesta-phu-quoc-banner-galle-bb2849.jpg'
     ELSE haks_link
   END
 WHERE haks_link IN ('https://statics.vinpearl.com/VH1PQ_Facade3_1772702770.jpg', 'https://statics.vinpearl.com/VH1PQ_Lobby1%20(1)_1772702850.jpg', 'https://statics.vinpearl.com/Pool%20Bar%202026%20(1)_1773132793.jpg', 'https://statics.vinpearl.com/phong-studio-vinholidays-phu-quoc-1_1772702915.jpg', 'https://statics.vinpearl.com/VH1PQ_Standard%20Room3_1772702962.jpg', 'https://statics.vinpearl.com/VH1PQ_Suite%20Room11_1772703098.jpg', 'https://statics.vinpearl.com/z7602628714783_c26bbc1bc5b73d905b6e13830c1edca0_1773044651.jpg', 'https://statics.vinpearl.com/vinholidays-fiesta-phu-quoc-banner-gallery_1679989840.jpg')
   AND ks_ma IN (SELECT ks_ma FROM khachsan WHERE ks_email = 'seed.vinpearl@example.local');

-- Ảnh phòng (áp dụng cho mọi phòng đang dùng các URL này)
UPDATE hinhanhphong
   SET haphong_link = CASE haphong_link
     WHEN 'https://booking-static.vinpearl.com/room_types/fea9cbc65e3d4e83b6c66186cad1f868_1_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/01-fea9cbc65e3d4e83b6c66186cad1f868-1-optim-2b656b.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/57bbe7e98f6b4132871e2fe3384fc57c_2_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/02-57bbe7e98f6b4132871e2fe3384fc57c-2-optim-3fc7c5.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/5285021fc92d49239b8317c339d7151a_3_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/03-5285021fc92d49239b8317c339d7151a-3-optim-823c6e.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/f9cd5a02e41b4a3bb1073b66f86b1f28_b00dffcdb5094c1481b6fa5cdf82840f_Screenshot_1.png' THEN '/uploads/seed/vinpearl/rooms/04-f9cd5a02e41b4a3bb1073b66f86b1f28-b00dffc-f74a00.png'
     WHEN 'https://booking-static.vinpearl.com/room_types/bc8091ab93e94f74a4324e4a0b57a543_5a540d77452a45f58cee7cb387d8f752_a64d76e54bde46de968101f2627c716c_1_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/05-bc8091ab93e94f74a4324e4a0b57a543-5a540d7-238050.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/1a87ed9c0c6d4c378fee9c82b6c0faa0_de4e183d854943c196c09dbeebb1907a_c4854530ffb943c3972fbda5c92607ff_1_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/06-1a87ed9c0c6d4c378fee9c82b6c0faa0-de4e183-4d2a0b.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/f6cdae55133d47a28013d739a8317adb_IMG_0670.jpg' THEN '/uploads/seed/vinpearl/rooms/07-f6cdae55133d47a28013d739a8317adb-img-067-490309.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/1007356e5e714030b6c1ac44ae684c92_IMG_0669.jpg' THEN '/uploads/seed/vinpearl/rooms/08-1007356e5e714030b6c1ac44ae684c92-img-066-e28d66.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/b64ee473bf5443b4a47db87f9d6e9f5c_VH1PQ_Standard%20Room4.jpg' THEN '/uploads/seed/vinpearl/rooms/09-b64ee473bf5443b4a47db87f9d6e9f5c-vh1pq-s-2a9c57.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/c914c1199a0445dbaf78b0a863ca69c9_Standard%20Pool%20view%202.jpg' THEN '/uploads/seed/vinpearl/rooms/10-c914c1199a0445dbaf78b0a863ca69c9-standar-db799d.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/6b12e99237ba4c9ca7ebb43cb5ac6a38_Standard%20Pool%20view.jpg' THEN '/uploads/seed/vinpearl/rooms/11-6b12e99237ba4c9ca7ebb43cb5ac6a38-standar-df3b1e.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/433a60cc09d94e6588ce153791369829_VH1PQ_King%20Pool.jpg' THEN '/uploads/seed/vinpearl/rooms/12-433a60cc09d94e6588ce153791369829-vh1pq-k-ebee7e.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/c4854530ffb943c3972fbda5c92607ff_1_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/13-c4854530ffb943c3972fbda5c92607ff-1-optim-ff534f.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/1e458c73e6be454587ec82dce6aa2c6e_2_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/14-1e458c73e6be454587ec82dce6aa2c6e-2-optim-5f30e3.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/65497bbcf1224a568ef6bfb2247bf37d_3_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/15-65497bbcf1224a568ef6bfb2247bf37d-3-optim-bf4fb9.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/b00dffcdb5094c1481b6fa5cdf82840f_Screenshot_1.png' THEN '/uploads/seed/vinpearl/rooms/16-b00dffcdb5094c1481b6fa5cdf82840f-screens-eda766.png'
     WHEN 'https://booking-static.vinpearl.com/room_types/501649e2e6b04d7ab4536e40674cfe31_VH1PQ_Standard%20Room6.jpg' THEN '/uploads/seed/vinpearl/rooms/17-501649e2e6b04d7ab4536e40674cfe31-vh1pq-s-f689aa.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/1228756e8f604b5db28ca713e78d222b_65497bbcf1224a568ef6bfb2247bf37d_3_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/18-1228756e8f604b5db28ca713e78d222b-65497bb-22e866.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/52759c43f0d34982b151b824473fb7c5_2_optimized%201.jpg' THEN '/uploads/seed/vinpearl/rooms/19-52759c43f0d34982b151b824473fb7c5-2-optim-126936.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/829c3ccc43e7483fae1e247c8dbfa192_VH1PQ_Standard%20Room6.jpg' THEN '/uploads/seed/vinpearl/rooms/20-829c3ccc43e7483fae1e247c8dbfa192-vh1pq-s-be7fa0.jpg'
     WHEN 'https://booking-static.vinpearl.com/room_types/4b50047498fc418f9ce763fe97ee91ce_IMG_0677.jpg' THEN '/uploads/seed/vinpearl/rooms/21-4b50047498fc418f9ce763fe97ee91ce-img-067-8635c5.jpg'
     ELSE haphong_link
   END
 WHERE haphong_link IN ('https://booking-static.vinpearl.com/room_types/fea9cbc65e3d4e83b6c66186cad1f868_1_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/57bbe7e98f6b4132871e2fe3384fc57c_2_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/5285021fc92d49239b8317c339d7151a_3_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/f9cd5a02e41b4a3bb1073b66f86b1f28_b00dffcdb5094c1481b6fa5cdf82840f_Screenshot_1.png', 'https://booking-static.vinpearl.com/room_types/bc8091ab93e94f74a4324e4a0b57a543_5a540d77452a45f58cee7cb387d8f752_a64d76e54bde46de968101f2627c716c_1_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/1a87ed9c0c6d4c378fee9c82b6c0faa0_de4e183d854943c196c09dbeebb1907a_c4854530ffb943c3972fbda5c92607ff_1_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/f6cdae55133d47a28013d739a8317adb_IMG_0670.jpg', 'https://booking-static.vinpearl.com/room_types/1007356e5e714030b6c1ac44ae684c92_IMG_0669.jpg', 'https://booking-static.vinpearl.com/room_types/b64ee473bf5443b4a47db87f9d6e9f5c_VH1PQ_Standard%20Room4.jpg', 'https://booking-static.vinpearl.com/room_types/c914c1199a0445dbaf78b0a863ca69c9_Standard%20Pool%20view%202.jpg', 'https://booking-static.vinpearl.com/room_types/6b12e99237ba4c9ca7ebb43cb5ac6a38_Standard%20Pool%20view.jpg', 'https://booking-static.vinpearl.com/room_types/433a60cc09d94e6588ce153791369829_VH1PQ_King%20Pool.jpg', 'https://booking-static.vinpearl.com/room_types/c4854530ffb943c3972fbda5c92607ff_1_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/1e458c73e6be454587ec82dce6aa2c6e_2_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/65497bbcf1224a568ef6bfb2247bf37d_3_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/b00dffcdb5094c1481b6fa5cdf82840f_Screenshot_1.png', 'https://booking-static.vinpearl.com/room_types/501649e2e6b04d7ab4536e40674cfe31_VH1PQ_Standard%20Room6.jpg', 'https://booking-static.vinpearl.com/room_types/1228756e8f604b5db28ca713e78d222b_65497bbcf1224a568ef6bfb2247bf37d_3_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/52759c43f0d34982b151b824473fb7c5_2_optimized%201.jpg', 'https://booking-static.vinpearl.com/room_types/829c3ccc43e7483fae1e247c8dbfa192_VH1PQ_Standard%20Room6.jpg', 'https://booking-static.vinpearl.com/room_types/4b50047498fc418f9ce763fe97ee91ce_IMG_0677.jpg')
   AND phong_ma IN (
     SELECT p.phong_ma
       FROM phong p
       JOIN tang t ON t.tang_stt = p.tang_stt
       JOIN khu k ON k.khu_ma = t.khu_ma
       JOIN khachsan ks ON ks.ks_ma = k.ks_ma
      WHERE ks.ks_email = 'seed.vinpearl@example.local'
   );

COMMIT;
