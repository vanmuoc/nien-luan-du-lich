// src/controllers/webhookSepayController.js
const WebhookSepayService = require('../services/shared/webhookSepayService');

/**
 * Webhook chuyển khoản của SePay (UC-KH-THANHTOAN-01 §4).
 *
 * Route này nằm **trước** `express.json()` và nhận body thô dạng Buffer để kiểm chữa
 * HMAC trên đúng từng byte SePay đã ký. Controller không đọc/ghi CSDL (BE-CT-01).
 */
const WebhookSepayController = {
  /** POST /api/webhook/sepay/ks/:ksMa/:nhgMa */
  nhan: async (req, res, next) => {
    try {
      const { status, body } = await WebhookSepayService.nhanWebhook({
        ksMa: req.params.ksMa,
        nhgMa: req.params.nhgMa,
        rawBody: req.body,
        headers: req.headers,
      });
      return res.status(status).json(body);
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = WebhookSepayController;
