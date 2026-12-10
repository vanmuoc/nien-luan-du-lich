const TrangThaiLichTrinhModel = require('../../models/san/trangThaiLichTrinhModel');
const fs = require('fs'); 
const path = require('path'); 

const TrangThaiLichTrinhService = {
    getAll: async () => {
        return await TrangThaiLichTrinhModel.getAll();
    },

    getById: async (id) => {
        const item = await TrangThaiLichTrinhModel.getById(id);
        if (!item) throw new Error('Không tìm thấy trạng thái lịch trình này!');
        return item;
    },

    create: async (data) => {
        const allItems = await TrangThaiLichTrinhModel.getAll();
        let newMa = 'TTLT01'; 

        if (allItems.length > 0) {
            let maxNumber = 0;
            allItems.forEach(item => {
                const idString = item.TTLT_Ma || item.ttlt_ma; 
                if (idString) {
                    const numberPart = parseInt(idString.replace(/\D/g, ''), 10);
                    if (!isNaN(numberPart) && numberPart > maxNumber) {
                        maxNumber = numberPart;
                    }
                }
            });
            const nextNumber = maxNumber + 1;
            newMa = `TTLT${nextNumber.toString().padStart(2, '0')}`;
        }

        const newData = {
            TTLT_Ma: newMa,
            TTLT_Ten: data.TTLT_Ten,
            TTLT_MoTa: data.TTLT_MoTa || null,
            TTLT_Icon: data.TTLT_Icon || null
        };

        return await TrangThaiLichTrinhModel.create(newData);
    },

    update: async (id, data) => {
        const existing = await TrangThaiLichTrinhModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy trạng thái lịch trình để cập nhật!');
        
        // =====================================================================
        // XỬ LÝ ẢNH KHI CẬP NHẬT
        // =====================================================================
        // - Nếu có ảnh mới (data.TTLT_Icon) VÀ ảnh cũ trong DB tồn tại (existing.ttlt_icon) 
        // VÀ đường dẫn 2 ảnh KHÁC NHAU -> Tức là người dùng đã chọn ảnh mới.
        if (data.TTLT_Icon && existing.ttlt_icon && data.TTLT_Icon !== existing.ttlt_icon) {
            try {
                // Lấy tên file từ đường dẫn cũ (VD: icon-123.png)
                const fileName = path.basename(existing.ttlt_icon);
                // Trỏ tới đường dẫn vật lý của file
                const filePath = path.join(__dirname, '../../public/uploads/icons', fileName);
                
                // Nếu file tồn tại trên ổ cứng thì tiến hành xóa
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`[UPDATE] Đã xóa ảnh cũ: ${fileName}`);
                }
            } catch (error) {
                console.error("Lỗi khi xóa ảnh cũ:", error);
            }
        }

        // Chuẩn bị dữ liệu để cập nhật
        const updateData = {
            TTLT_Ten: data.TTLT_Ten,
            TTLT_MoTa: data.TTLT_MoTa || null,
            // ĐÂY LÀ ĐIỂM MẤU CHỐT:
            // Nếu có ảnh mới (data.TTLT_Icon) -> Lấy ảnh mới.
            // Nếu không có ảnh mới (undefined) -> Giữ lại ảnh cũ (existing.ttlt_icon).
            TTLT_Icon: data.TTLT_Icon || existing.ttlt_icon || null
        };

        return await TrangThaiLichTrinhModel.update(id, updateData);
    },

    delete: async (id) => {
        const existing = await TrangThaiLichTrinhModel.getById(id);
        if (!existing) throw new Error('Không tìm thấy trạng thái lịch trình để xóa!');
        
        // 1. Xóa bản ghi trong Database
        const deletedRecord = await TrangThaiLichTrinhModel.delete(id);

        // 2. Xóa file ảnh vật lý
        if (existing.ttlt_icon) {
            try {
                const fileName = path.basename(existing.ttlt_icon);
                const filePath = path.join(__dirname, '../../public/uploads/icons', fileName);
                
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                    console.log(`[DELETE] Đã xóa file ảnh: ${fileName}`);
                }
            } catch (error) {
                console.error("Lỗi khi xóa file ảnh:", error);
            }
        }

        return deletedRecord;
    }
};

module.exports = TrangThaiLichTrinhService;