'use strict';

const express = require('express');
const {
  listInventoryController,
  addInventoryController,
} = require('../controllers/inventory.controller');

const router = express.Router();

router.get('/inventory', listInventoryController);
router.post('/inventory', addInventoryController);

module.exports = router;
