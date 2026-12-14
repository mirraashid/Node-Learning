const db = require('../utils/db');

exports.getAddProduct = (req, res, next) => {
  res.render('add-product', { pageTitle: 'Add Product'});
};


exports.postAddProduct = async (req, res, next) => {
        const {title, description, price} = req.body;

        //add products to the DB
        try {
            await db.products.create({
            data: {
                title,
                description,
                price: Number(price), // convert if coming from form/JSON as a string
                quantity: 1, // default quantity, can be modified later
            },
            });

            console.log('Product added successfully');
            res.redirect('/');
        } catch (err) {
            console.error('Error adding product:', err);
            res.status(500).send('Internal Server Error');
        }
};

exports.getProducts = async (req, res, next) => {
    try {
        const products = await db.products.findMany();
        console.log('Products fetched successfully', products);
        res.render('shop', { pageTitle: 'Shop', products });
    } catch (err) {
        console.error('Error fetching products:', err);
        res.status(500).send('Internal Server Error');
    }
};  

exports.getProduct = async (req, res, next) => {
  const productId = req.params.productId;
  try {
    const product = await db.products.findUnique({
      where: { id: Number(productId) },
    });

    if (product) {
      res.render('product-detail', { pageTitle: product.title, product });
    } else {
      res.status(404).render('404', { pageTitle: 'Product Not Found' });
    }   
  } catch (err) {
    console.error('Error fetching product:', err);
    res.status(500).send('Internal Server Error');
  }
};