const express = require('express');
const controller = require('./certificateController');

const router = express.Router();

// Certificate catalog routes
router.get('/certificates/search', controller.searchCertificates);
router.get('/certificates', controller.getCertificates);
router.get('/certificates/:id', controller.getCertificateById);

// User certificate tracking & renewal routes
router.get('/user-certificates/expiring', controller.getExpiringCertificates);
router.get('/user-certificates', controller.getUserCertificates);
router.post('/user-certificates', controller.addUserCertificate);
router.delete('/user-certificates/:id', controller.deleteUserCertificate);

module.exports = router;
