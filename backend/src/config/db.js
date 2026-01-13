const { Pool } = require('pg');
require('dotenv').config(); // Просто вызываем без лишних путей

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: Number(process.env.DB_PORT),
  options: '-c search_path=vet_clinic,public'
});

// Добавим проверку события подключения
pool.connect((err, client, release) => {
  if (err) {
    return console.error('❌ Ошибка подключения к базе:', err.stack);
  }
  console.log('✅ База данных успешно подключена!');
  release();
});

module.exports = {
  query: (text, params) => pool.query(text, params),
};