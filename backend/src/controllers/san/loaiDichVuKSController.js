const loaiDichVuKSService = require('../../services/san/loaiDichVuKSService');

const Controller = {
    getAll: async (req, res) => {
        try {
            res.json(await loaiDichVuKSService.getAll());
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },
    create: async (req, res) => {
        try {
            res.status(201).json(await loaiDichVuKSService.create(req.body));
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },
    update: async (req, res) => {
        try {
            res.json(await loaiDichVuKSService.update(req.params.id, req.body));
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    },
    delete: async (req, res) => {
        try {
            await loaiDichVuKSService.delete(req.params.id);
            res.json({ message: "Xóa thành công" });
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    }
};

module.exports = Controller;