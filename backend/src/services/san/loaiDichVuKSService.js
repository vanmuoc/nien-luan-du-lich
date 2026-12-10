const LoaiDichVuKSModel = require('../../models/san/loaiDichVuKSModel');

const loaiDichVuKSService = {
    getAll: async () => {
        return await LoaiDichVuKSModel.getAll();
    },

    create: async (data) => {
        const allItems = await LoaiDichVuKSModel.getAll();
        
        // Mã mặc định nếu danh sách trống
        let newMa = 'LDVKS01'; 

        if (allItems.length > 0) {
            let maxNumber = 0;

            allItems.forEach(item => {
                // Hỗ trợ cả chữ hoa và chữ thường
                const idString = item.ldvks_ma || item.LDVKS_Ma; 
                
                if (idString) {
                    // Tách lấy phần số
                    const numberPart = parseInt(idString.replace(/\D/g, ''), 10);
                    
                    if (!isNaN(numberPart) && numberPart > maxNumber) {
                        maxNumber = numberPart;
                    }
                }
            });

            // Tính toán mã tiếp theo
            const nextNumber = maxNumber + 1;
            newMa = `LDVKS${nextNumber.toString().padStart(2, '0')}`;
        }

        // Gắn mã mới vào dữ liệu
        const newData = {
            ...data,
            ldvks_ma: newMa
        };

        return await LoaiDichVuKSModel.create(newData);
    },

    update: async (id, data) => {
        const existing = await LoaiDichVuKSModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy loại dịch vụ này!');
        return await LoaiDichVuKSModel.update(id, data);
    },

    delete: async (id) => {
        const existing = await LoaiDichVuKSModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy loại dịch vụ để xóa!');
        return await LoaiDichVuKSModel.delete(id);
    }
};

module.exports = loaiDichVuKSService;