'use strict';

const inventory = require('../engine/inventory');
const { HttpError } = require('../middleware/errorHandler');

/**
 * GET /api/inventory — list every registered asset in stable order.
 */
function listInventoryController(_req, res) {
  const assets = inventory.list();
  res.status(200).json({
    count: assets.length,
    assets,
  });
}

/**
 * POST /api/inventory — register a new asset.
 *
 * Body:
 *   {
 *     target:     string (required, 1..512 chars),
 *     type?:      string (optional, 1..128 chars; defaults to "Custom Registered Asset"),
 *     algorithms?: string[] (optional, defaults to [])
 *   }
 *
 * Response (201): the newly registered asset.
 * Errors:
 *   400 — invalid body
 *   409 — target already registered
 *   500 — unhandled (caught by central error handler)
 */
function addInventoryController(req, res, _next) {
  const result = inventory.validateAddInput(req.body);
  if (!result.ok) {
    throw new HttpError(400, result.error);
  }
  try {
    const created = inventory.add(result.value);
    res.status(201).json(created);
  } catch (err) {
    if (err instanceof RangeError) {
      throw new HttpError(409, err.message);
    }
    throw err;
  }
}

module.exports = { listInventoryController, addInventoryController };
