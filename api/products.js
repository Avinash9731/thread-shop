const { read, productToApi, send } = require('../lib/db');
module.exports = async (req, res) => {
  try {
    const { doc } = await read(['products']);
    const list = doc.products.filter((p) => p.active).sort((a, b) => a.sort - b.sort || a.id - b.id).map(productToApi);
    send(res, 200, { products: list });
  } catch (e) {
    console.error(e);
    send(res, 500, { error: 'Store is not ready yet.' });
  }
};
