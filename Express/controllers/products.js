const db = require('../utils/db');

exports.getAddProduct = (req, res, next) => {
  res.render('add-product', { pageTitle: 'Add Product'});
};


exports.postAddProduct = (req, res, next) => {
    const {title, description, price} = req.body;
    //add products to the DB
    db.query('INSERT INTO products (title, description, price) VALUES ($1, $2, $3)', [title, description, price])
      .then(() => {
        console.log('Product added successfully');
        res.redirect('/');
      })
      .catch(err => {
        console.error('Error adding product:', err);
        res.status(500).send('Internal Server Error');
      });
};

exports.getProducts = (req, res, next) => {
    db.query('SELECT * FROM products')
      .then(result => {
        console.log('Products fetched successfully', result.rows);
        res.render('shop', { pageTitle: 'Shop', products: result.rows });
      })
      .catch(err => {
        console.error('Error fetching products:', err);
        res.status(500).send('Internal Server Error');
      });
};  

exports.getProduct = (req, res, next) => {
  const productId = req.params.productId;
  db.query('SELECT * FROM products WHERE id = $1', [productId])
    .then(result => {
      const product = result.rows[0];
      if (product) {
        res.render('product-detail', { pageTitle: product.title, product: product });
      } else {
        res.status(404).render('404', { pageTitle: 'Product Not Found' });
      }
    })
    .catch(err => {
      console.error('Error fetching product:', err);
      res.status(500).send('Internal Server Error');
    });
};