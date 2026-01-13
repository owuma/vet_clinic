const API_BASE = 'http://localhost:5000/api/pets';

async function fetchStats() {
    try {
        const res = await fetch(`${API_BASE}/stats`);
        const data = await res.json();
        document.getElementById('stats').innerHTML = `
            <span>Всего питомцев: <b>${data.total_pets}</b></span> | 
            <span>Врачей: <b>${data.total_doctors}</b></span> | 
            <a href="upcoming.html" class="stats-link">
                Предстоящих приемов: <b>${data.upcoming_appointments}</b>
            </a>
        `;
    } catch (err) {
        console.error('Ошибка статистики:', err);
    }
}

async function fetchPets() {
    try {
        const res = await fetch(API_BASE);
        let pets = await res.json();

        // Сортировка для группировки
        pets.sort((a, b) => a.owner_full_name.localeCompare(b.owner_full_name));

        const tbody = document.getElementById('petsBody');
        tbody.innerHTML = '';

        let currentOwner = null;

        pets.forEach(pet => {
        // Если имя владельца почему-то пустое, выводим заглушку
        const ownerName = pet.owner_full_name || "Неизвестный владелец";

        // Группировка
        if (ownerName !== currentOwner) {
            currentOwner = ownerName;
            const groupRow = document.createElement('tr');
            groupRow.className = 'owner-group-row';
            groupRow.innerHTML = `
                <td colspan="5" style="background-color: #f8f9fa; font-weight: bold; border-left: 4px solid #4f46e5;">
                    <div style="display: flex; justify-content: space-between; align-items: center; width: 100%;">
                        <span>👤 Владелец: ${ownerName}</span>
                        <button onclick="viewOwnerHistory(${pet.owner_id})" class="btn-action" style="background: #6366f1;">
                            📜 История приемов
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(groupRow);
        }

        // Строка питомца
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${pet.pet_id}</td>
            <td style="font-weight: 600;">${pet.pet_name}</td>
            <td>${pet.breed || '—'}</td>
            <td><span class="kind-badge">${pet.kind_name}</span></td>
            <td>
                <button onclick="bookAppointment(${pet.pet_id}, '${pet.pet_name}')" class="btn-action">
                    📅 Записать
                </button>
            </td>
        `;
        tbody.appendChild(row);
    });
    } catch (err) {
        console.error('Ошибка загрузки питомцев:', err);
    }
}

// Эту функцию обязательно выносим отдельно, чтобы она была доступна глобально
function bookAppointment(petId, petName) {
    window.location.href = `add-appointment.html?pet_id=${petId}&pet_name=${encodeURIComponent(petName)}`;
}

// Запуск при загрузке
window.onload = () => {
    fetchStats();
    fetchPets();
};
function viewOwnerHistory(ownerId) {
    window.location.href = `appointments.html?owner_id=${ownerId}`;
}
function filterPets() {
    const input = document.getElementById('ownerSearch');
    const filter = input.value.toLowerCase();
    const tbody = document.getElementById('petsBody');
    const rows = tbody.getElementsByTagName('tr');
    
    let currentOwnerRow = null;
    let hasVisiblePets = false;

    for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        
        // Если это строка с именем владельца
        if (row.classList.contains('owner-group-row')) {
            currentOwnerRow = row;
            const ownerName = row.innerText.toLowerCase();
            
            // Проверяем, совпадает ли имя владельца с поиском
            if (ownerName.includes(filter)) {
                row.style.display = "";
                hasVisiblePets = true; // Будем показывать всех его питомцев
            } else {
                row.style.display = "none";
                hasVisiblePets = false;
            }
        } 
        // Если это строка с питомцем
        else {
            // Если владелец подошел под поиск, показываем питомца, иначе скрываем
            row.style.display = hasVisiblePets ? "" : "none";
        }
    }
}