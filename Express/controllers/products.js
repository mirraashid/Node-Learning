const products = [];

exports.getAddProduct = (req, res, next) => {
  res.render('add-product', { pageTitle: 'Add Product'});
};


exports.postAddProduct = (req, res, next) => {
  products.push({ title: req.body.title, id: Math.random().toString() });
  res.redirect('/');
};

exports.getProducts = (req, res, next) => {
  res.render('shop', { pageTitle: 'Shop', products: products });
};  

exports.getProduct = (req, res, next) => {
  const productId = req.params.productId;
  const product = products.find(p => p.id === productId);
  if (product) {
    res.render('product-detail', { pageTitle: product.title, product: product });
  } else {
    res.status(404).render('404', { pageTitle: 'Product Not Found' });
  }
};