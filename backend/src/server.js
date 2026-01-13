const express = require('express');
const cors = require('cors');
const petRoutes = require('./routes/petRoutes'); // Путь к файлу роутов
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());

// Регистрируем роуты
app.use('/api/pets', petRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Сервер работает на порту ${PORT}`);
});