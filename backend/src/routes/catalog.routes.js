'use strict';

const express = require('express');
const {
  listAlgorithmsController,
  getAlgorithmController,
} = require('../controllers/catalog.controller');

const router = express.Router();

router.get('/catalog/algorithms', listAlgorithmsController);
router.get('/catalog/algorithms/:name', getAlgorithmController);

module.exports = router;
