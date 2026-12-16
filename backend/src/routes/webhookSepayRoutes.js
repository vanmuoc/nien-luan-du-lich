// src/routes/webhookSepayRoutes.js
const express = require('express');
const WebhookSepayController = require('../controllers/webhookSepayController');
const { validateParam } = require('../middlewares/validate');
const { validateKsMa, validateNhgMa } = require('../validators/khachsan/taiKhoanNhanTienValidator');

/**
 * Webhook công khai của SePay (không token — SePay xác thực bằng HMAC).
 *
 * Router này **phải** được mount trước `app.use(express.json())` trong `server.js` và tự
 * đọc body thô: chữ ký được ký trên `{timestamp}.{raw_body}` nên không được parse lại.
 */
const router = express.Router();

router.post(
  '/sepay/ks/:ksMa/:nhgMa',
  express.raw({ type: '*/*', limit: '1mb' }),
  validateParam('ksMa', validateKsMa),
  validateParam('nhgMa', validateNhgMa),
  WebhookSepayController.nhan
);

module.exports = router;
