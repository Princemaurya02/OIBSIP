require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Ingredient, Pizza } = require('./models');

const data = {
  base: [['Classic hand-tossed', 60], ['Thin crust', 50], ['Cheese burst', 90], ['Whole wheat', 70], ['Multigrain', 80]],
  sauce: [['Marinara', 20], ['Pesto', 35], ['Garlic cream', 30], ['Spicy arrabbiata', 25], ['Smoky barbecue', 30]],
  cheese: [['Mozzarella', 50], ['Cheddar', 45], ['Parmesan', 60], ['Vegan cashew', 70]],
  veg: [['Onion', 10], ['Capsicum', 15], ['Mushroom', 20], ['Black olives', 20], ['Sweet corn', 15], ['Tomato', 10], ['Jalapeño', 15], ['Paneer', 40]],
};

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const by = {};
  for (const [category, list] of Object.entries(data))
    for (const [name, price] of list) {
      by[name] = await Ingredient.findOneAndUpdate({ category, name }, { $setOnInsert: { qty: 100, threshold: 20 }, price }, { upsert: true, new: true });
    }
  const menu = [
    ['Margherita', 'Simple, bright and cheesy', 'Classic hand-tossed', 'Marinara', 'Mozzarella', ['Tomato']],
    ['Garden Pesto', 'Pesto with a pile of vegetables', 'Thin crust', 'Pesto', 'Parmesan', ['Mushroom', 'Capsicum', 'Black olives']],
    ['Spicy Paneer', 'Heat and paneer on a cheese-burst base', 'Cheese burst', 'Spicy arrabbiata', 'Cheddar', ['Paneer', 'Jalapeño', 'Onion']],
    ['Corn & Cream', 'Sweet corn on garlic cream', 'Whole wheat', 'Garlic cream', 'Mozzarella', ['Sweet corn', 'Capsicum']],
    ['Smoky Barbecue', 'Barbecue sauce with paneer and onion', 'Multigrain', 'Smoky barbecue', 'Cheddar', ['Paneer', 'Onion']],
    ['Vegan Bloom', 'Cashew cheese and roasted veg', 'Thin crust', 'Marinara', 'Vegan cashew', ['Mushroom', 'Tomato', 'Capsicum']],
  ];
  for (const [name, description, b, s, c, v] of menu)
    await Pizza.findOneAndUpdate({ name }, { description, base: by[b], sauce: by[s], cheese: by[c], veggies: v.map((n) => by[n]) }, { upsert: true });

  const email = process.env.ADMIN_EMAIL.toLowerCase();
  if (!(await User.findOne({ email })))
    await User.create({ name: 'Admin', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: 'admin', verified: true });
  console.log('Seeded. Admin:', email);
  process.exit(0);
})();
