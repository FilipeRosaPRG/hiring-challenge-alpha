import sqlite3 from 'sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import chalk from 'chalk';

// Configuração para usar __dirname em ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbDir = path.resolve(__dirname, '../data/sqlite');
const dbPath = path.join(dbDir, 'sample.db');

// Certificar-se de que o diretório existe
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
  console.log(chalk.green(`Created directory: ${dbDir}`));
}

// Criar ou conectar ao banco de dados
console.log(chalk.blue(`Creating database at: ${dbPath}`));
const db = new sqlite3.Database(dbPath);

// Criar tabelas e inserir dados
db.serialize(() => {
  // Criar tabela de produtos
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price REAL NOT NULL,
      stock INTEGER NOT NULL
    )
  `);

  // Criar tabela de clientes
  db.run(`
    CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      registration_date TEXT NOT NULL
    )
  `);

  // Criar tabela de pedidos
  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY,
      customer_id INTEGER NOT NULL,
      order_date TEXT NOT NULL,
      total_amount REAL NOT NULL,
      FOREIGN KEY (customer_id) REFERENCES customers (id)
    )
  `);

  // Limpar os dados existentes
  db.run('DELETE FROM orders');
  db.run('DELETE FROM customers');
  db.run('DELETE FROM products');

  // Inserir dados de exemplo na tabela de produtos
  const products = [
    { name: 'Laptop', category: 'Electronics', price: 999.99, stock: 45 },
    { name: 'Smartphone', category: 'Electronics', price: 499.99, stock: 120 },
    { name: 'Headphones', category: 'Audio', price: 149.99, stock: 75 },
    { name: 'Desk Chair', category: 'Furniture', price: 249.99, stock: 30 },
    { name: 'Coffee Maker', category: 'Appliances', price: 89.99, stock: 50 }
  ];
  
  const insertProductStmt = db.prepare('INSERT INTO products (name, category, price, stock) VALUES (?, ?, ?, ?)');
  products.forEach(product => {
    insertProductStmt.run(product.name, product.category, product.price, product.stock);
  });
  insertProductStmt.finalize();
  console.log(chalk.green(`Added ${products.length} products to database`));

  // Inserir dados de exemplo na tabela de clientes
  const customers = [
    { name: 'John Doe', email: 'john@example.com', registration_date: '2023-01-15' },
    { name: 'Jane Smith', email: 'jane@example.com', registration_date: '2023-02-20' },
    { name: 'Robert Johnson', email: 'robert@example.com', registration_date: '2023-03-10' },
    { name: 'Emily Davis', email: 'emily@example.com', registration_date: '2023-04-05' }
  ];
  
  const insertCustomerStmt = db.prepare('INSERT INTO customers (name, email, registration_date) VALUES (?, ?, ?)');
  customers.forEach(customer => {
    insertCustomerStmt.run(customer.name, customer.email, customer.registration_date);
  });
  insertCustomerStmt.finalize();
  console.log(chalk.green(`Added ${customers.length} customers to database`));

  // Inserir dados de exemplo na tabela de pedidos
  const orders = [
    { customer_id: 1, order_date: '2023-05-10', total_amount: 1149.98 },
    { customer_id: 2, order_date: '2023-06-15', total_amount: 499.99 },
    { customer_id: 3, order_date: '2023-07-20', total_amount: 339.98 },
    { customer_id: 4, order_date: '2023-08-25', total_amount: 249.99 },
    { customer_id: 1, order_date: '2023-09-30', total_amount: 89.99 }
  ];
  
  const insertOrderStmt = db.prepare('INSERT INTO orders (customer_id, order_date, total_amount) VALUES (?, ?, ?)');
  orders.forEach(order => {
    insertOrderStmt.run(order.customer_id, order.order_date, order.total_amount);
  });
  insertOrderStmt.finalize();
  console.log(chalk.green(`Added ${orders.length} orders to database`));

  console.log(chalk.blue('\nVerifying data...'));
  
  // Verificar dados inseridos
  db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
    if (err) {
      console.error(chalk.red('Error verifying products:'), err);
    } else {
      console.log(chalk.green(`Products count: ${row.count}`));
    }
  });
  
  db.get('SELECT COUNT(*) as count FROM customers', (err, row) => {
    if (err) {
      console.error(chalk.red('Error verifying customers:'), err);
    } else {
      console.log(chalk.green(`Customers count: ${row.count}`));
    }
  });
  
  db.get('SELECT COUNT(*) as count FROM orders', (err, row) => {
    if (err) {
      console.error(chalk.red('Error verifying orders:'), err);
    } else {
      console.log(chalk.green(`Orders count: ${row.count}`));
    }
  });
});

// Fechar a conexão com o banco de dados
setTimeout(() => {
  db.close(() => {
    console.log(chalk.blue('\nSample database created successfully!'));
    console.log(chalk.yellow('You can now run the agent with: npm start'));
  });
}, 1000);