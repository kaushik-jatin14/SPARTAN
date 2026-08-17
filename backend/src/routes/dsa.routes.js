'use strict';

const express = require('express');
const { dsaDemoController } = require('../controllers/dsa.controller');

const router = express.Router();

router.get('/dsa/demo', dsaDemoController);

module.exports = router;
