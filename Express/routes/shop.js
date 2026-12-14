
const express = require('express');

const router = express.Router();

const productController = require('../controllers/products');

router.get('/', productController.getProducts);

router.get('/products/:productId', productController.getProduct);

module.exports = router;