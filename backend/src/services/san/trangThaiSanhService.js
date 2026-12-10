const TrangThaiSanhModel = require('../../models/san/trangThaiSanhModel');

const TrangThaiSanhService = {
    getAll: async () => {
        return await TrangThaiSanhModel.getAll();
    },

    getById: async (id) => {
        const item = await TrangThaiSanhModel.getById(id);
        if (!item) throw new Error('Không tìm thấy trạng thái sảnh này!');
        return item;
    },

    // [XỬ LÝ CHÍNH] Tự động sinh mã khi thêm mới
    create: async (data) => {
        // 1. Lấy tất cả danh sách hiện tại
        const allItems = await TrangThaiSanhModel.getAll();
        
        // 2. Mặc định mã ban đầu nếu danh sách trống
        let newMa = 'TTS01'; 

        if (allItems.length > 0) {
            let maxNumber = 0;

            // 3. Quét qua danh sách để tìm con số lớn nhất
            allItems.forEach(item => {
                // Hỗ trợ cả trường hợp Postgres trả về chữ hoa hoặc chữ thường
                const idString = item.tts_ma || item.tts_ma; 
                
                if (idString) {
                    // Tách lấy phần số (VD: "TTD05" -> 5)
                    const numberPart = parseInt(idString.replace(/\D/g, ''), 10);
                    
                    // Cập nhật nếu tìm thấy số lớn hơn
                    if (!isNaN(numberPart) && numberPart > maxNumber) {
                        maxNumber = numberPart;
                    }
                }
            });

            // 4. Tính toán mã tiếp theo (VD: max là 5 -> 6 -> "TTD06")
            const nextNumber = maxNumber + 1;
            newMa = `TTS${nextNumber.toString().padStart(2, '0')}`;
        }

        // 5. Gắn mã mới vào dữ liệu và gửi xuống Model để lưu
        const newData = {
            ...data,
            tts_ma: newMa
        };

        return await TrangThaiSanhModel.create(newData);
    },

    update: async (id, data) => {
        const existing = await TrangThaiSanhModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy trạng thái sảnh để cập nhật!');
        return await TrangThaiSanhModel.update(id, data);
    },

    delete: async (id) => {
        const existing = await TrangThaiSanhModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy trạng thái sảnh để xóa!');
        return await TrangThaiSanhModel.delete(id);
    }
};
module.exports = TrangThaiSanhService;