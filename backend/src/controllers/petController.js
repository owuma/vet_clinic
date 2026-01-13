const db = require('../config/db');

// Получить виды животных (нужно для выпадающего списка в форме)
exports.getKinds = async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM vet_clinic.pet_kind ORDER BY kind_name');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getAllPets = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                p.pet_id, 
                p.pet_name, 
                p.breed, 
                k.kind_name, 
                p.owner_id, 
                -- Четко указываем таблицу o для получения имени
                (o.first_name || ' ' || o.last_name) as owner_full_name
            FROM vet_clinic.pet p
            JOIN vet_clinic.pet_kind k ON p.kind_id = k.kind_id
            JOIN vet_clinic.owner o ON p.owner_id = o.owner_id
            ORDER BY owner_full_name, p.pet_name;
        `);
        res.json(result.rows);
    } catch (err) {
        console.error("Ошибка в getAllPets:", err.message);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
};

exports.registerFull = async (req, res) => {
    const { first_name, last_name, phone, pet_name, breed, kind_id } = req.body;
    try {
        await db.query('BEGIN');
        const ownerRes = await db.query(
            'INSERT INTO vet_clinic.owner (first_name, last_name, phone) VALUES ($1, $2, $3) RETURNING owner_id',
            [first_name, last_name, phone]
        );
        const newOwnerId = ownerRes.rows[0].owner_id;

        const petRes = await db.query(
            'INSERT INTO vet_clinic.pet (owner_id, kind_id, pet_name, breed) VALUES ($1, $2, $3, $4) RETURNING *',
            [newOwnerId, kind_id, pet_name, breed]
        );
        await db.query('COMMIT');
        res.status(201).json(petRes.rows[0]);
    } catch (err) {
        await db.query('ROLLBACK');
        res.status(500).json({ error: 'Ошибка регистрации: возможно, телефон уже есть в базе' });
    }
};

exports.getStats = async (req, res) => {
    try {
        const stats = await db.query(`
            SELECT 
                (SELECT COUNT(*) FROM vet_clinic.pet) as total_pets,
                (SELECT COUNT(*) FROM vet_clinic.veterinarian) as total_doctors,
                (SELECT COUNT(*) FROM vet_clinic.appointment WHERE appointment_date > NOW()) as upcoming_appointments
        `);
        res.json(stats.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getAllAppointments = async (req, res) => {
    try {
        const queryText = `
            SELECT a.appointment_id, a.appointment_date, a.reason, p.pet_name, v.last_name as vet_name
            FROM vet_clinic.appointment a
            JOIN vet_clinic.pet p ON a.pet_id = p.pet_id
            JOIN vet_clinic.veterinarian v ON a.vet_id = v.vet_id
            ORDER BY a.appointment_date DESC;
        `;
        const result = await db.query(queryText);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.createAppointment = async (req, res) => {
    const { pet_id, vet_id, appointment_date, reason } = req.body;
    
    try {
        // Вызываем хранимую функцию
        const result = await db.query(
            'SELECT vet_clinic.book_appointment($1, $2, $3, $4) as appointment_id',
            [pet_id, vet_id, appointment_date, reason]
        );
        
        res.status(201).json({ 
            message: 'Запись создана', 
            appointment_id: result.rows[0].appointment_id 
        });
        
    } catch (err) {
        console.error("Ошибка при записи через функцию:", err.message);
        
        // Если база данных выбросила нашу ошибку про занятое время
        if (err.message.includes('Это время уже занято')) {
            return res.status(409).json({ error: 'Извините, это время уже забронировано за другим питомцем.' });
        }
        
        res.status(500).json({ error: 'Ошибка сервера при создании записи.' });
    }
};
exports.getAllAppointments = async (req, res) => {
    const { owner_id } = req.query;
    try {
        // Проверьте, что названия таблиц (vet_clinic.owner и т.д.) 
        // точно совпадают с вашим SQL-файлом
        let queryText = `
            SELECT 
                a.appointment_id, 
                a.appointment_date, 
                a.reason, 
                p.pet_name, 
                v.last_name as vet_name,
                (o.first_name || ' ' || o.last_name) as owner_full_name
            FROM vet_clinic.appointment a
            INNER JOIN vet_clinic.pet p ON a.pet_id = p.pet_id
            INNER JOIN vet_clinic.veterinarian v ON a.vet_id = v.vet_id
            INNER JOIN vet_clinic.owner o ON p.owner_id = o.owner_id
        `;
        
        const values = [];
        if (owner_id && owner_id !== 'null') {
            queryText += ` WHERE o.owner_id = $1`;
            values.push(parseInt(owner_id));
        }

        queryText += ` ORDER BY a.appointment_date DESC`;
        
        const result = await db.query(queryText, values);
        res.json(result.rows);
    } catch (err) {
        // ЭТОТ ЛОГ ПОКАЖЕТ ОШИБКУ В ТЕРМИНАЛЕ СЕРВЕРА
        console.error("ОШИБКА В getAllAppointments:", err.message); 
        res.status(500).json({ error: "Ошибка базы данных: " + err.message });
    }
};
exports.getDoctors = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT v.vet_id, v.first_name, v.last_name, s.specialization_name
            FROM vet_clinic.veterinarian v
            JOIN vet_clinic.specialization s ON v.specialization_id = s.specialization_id
            ORDER BY s.specialization_name, v.last_name
        `);
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: 'Ошибка при получении списка врачей' });
    }
};
exports.getAllAppointments = async (req, res) => {
    const { owner_id } = req.query;
    try {
        let queryText = `
            SELECT a.appointment_id, a.appointment_date, a.reason, p.pet_name, v.last_name as vet_name
            FROM vet_clinic.appointment a
            JOIN vet_clinic.pet p ON a.pet_id = p.pet_id
            JOIN vet_clinic.veterinarian v ON a.vet_id = v.vet_id
            JOIN vet_clinic.owner o ON p.owner_id = o.owner_id
        `;
        
        const values = [];
        // Проверяем, что owner_id существует, не равен строке "undefined" и является числом
        if (owner_id && owner_id !== 'undefined' && !isNaN(parseInt(owner_id))) {
            queryText += ` WHERE o.owner_id = $1`;
            values.push(parseInt(owner_id));
        }

        queryText += ` ORDER BY a.appointment_date DESC`;
        
        const result = await db.query(queryText, values);
        res.json(result.rows);
    } catch (err) {
        console.error("КРИТИЧЕСКАЯ ОШИБКА SQL:", err.message);
        res.status(500).json({ error: err.message });
    }
};
// Функция для получения предстоящих приемов
exports.getUpcomingAppointments = async (req, res) => {
    try {
        const result = await db.query(`
            SELECT a.appointment_id, a.appointment_date, a.reason, p.pet_name, 
                   v.last_name as vet_name, (o.first_name || ' ' || o.last_name) as owner_full_name
            FROM vet_clinic.appointment a
            JOIN vet_clinic.pet p ON a.pet_id = p.pet_id
            JOIN vet_clinic.veterinarian v ON a.vet_id = v.vet_id
            JOIN vet_clinic.owner o ON p.owner_id = o.owner_id
            WHERE a.appointment_date >= NOW()
            ORDER BY a.appointment_date ASC
        `);
        res.json(result.rows);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Ошибка сервера при получении приемов' });
    }
};

// Функция для удаления приема (проверьте, есть ли она!)
exports.deleteAppointment = async (req, res) => {
    const { id } = req.params;
    try {
        await db.query('DELETE FROM vet_clinic.appointment WHERE appointment_id = $1', [id]);
        res.json({ message: 'Запись удалена' });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: 'Не удалось удалить запись' });
    }
};
exports.deleteAppointment = async (req, res) => {
    const { id } = req.params;
    try {
        const result = await db.query('DELETE FROM vet_clinic.appointment WHERE appointment_id = $1', [id]);
        
        if (result.rowCount === 0) {
            return res.status(404).json({ error: "Запись не найдена" });
        }
        
        res.json({ message: "Запись успешно отменена" });
    } catch (err) {
        console.error("Ошибка при удалении:", err.message);
        res.status(500).json({ error: "Ошибка сервера при удалении записи" });
    }
};
