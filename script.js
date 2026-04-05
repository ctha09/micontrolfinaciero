document.addEventListener('DOMContentLoaded', () => {
    let transactions = JSON.parse(localStorage.getItem('finance_v9_final')) || [];
    let viewDate = new Date(); // Hoy

    const dateInput = document.getElementById('date-input');
    const listEl = document.getElementById('list');
    
    // Configurar Gráficos
    const lineCtx = document.getElementById('lineChart').getContext('2d');
    let lineChart = new Chart(lineCtx, {
        type: 'line',
        data: { labels: [], datasets: [{ label: 'Flujo de Caja', data: [], borderColor: '#6366f1', tension: 0.4, fill: true }] },
        options: { responsive: true, maintainAspectRatio: false }
    });

    const pieCtx = document.getElementById('pieChart').getContext('2d');
    let pieChart = new Chart(pieCtx, {
        type: 'doughnut',
        data: { labels: ['Ingresos', 'Egresos', 'FCI'], datasets: [{ data: [0,0,0], backgroundColor: ['#10b981', '#f43f5e', '#6366f1'] }] },
        options: { responsive: true, maintainAspectRatio: false }
    });

    // --- NAVEGACIÓN ---
    window.changeDay = (delta) => {
        viewDate.setDate(viewDate.getDate() + delta);
        updateDateUI();
    };

    window.changeMonth = (delta) => {
        viewDate.setMonth(viewDate.getMonth() + delta);
        updateDateUI();
    };

    dateInput.addEventListener('change', (e) => {
        viewDate = new Date(e.target.value + "T12:00:00");
        updateDateUI();
    });

    function updateDateUI() {
        dateInput.value = viewDate.toISOString().split('T')[0];
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        document.getElementById('current-date-display').innerText = viewDate.toLocaleDateString('es-ES', options);
        render();
    }

    // --- LÓGICA DE CÁLCULO ---
    function render() {
        // 1. Balance Global (Toda la historia)
        let totalGlobal = 0;
        transactions.forEach(t => {
            if (t.cat === "Ingresos" || t.cat === "FCI") totalGlobal += t.amt;
            else totalGlobal -= t.amt;
        });

        // 2. Balance Mensual (Cierra cada mes)
        const monthData = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getMonth() === viewDate.getMonth() && d.getFullYear() === viewDate.getFullYear();
        });

        let balanceMensual = 0;
        let pieData = { Ingresos: 0, Egresos: 0, FCI: 0 };
        monthData.forEach(t => {
            if (t.cat === "Ingresos" || t.cat === "FCI") balanceMensual += t.amt;
            else balanceMensual -= t.amt;
            pieData[t.cat] += t.amt;
        });

        // 3. Movimientos del Día Seleccionado
        const dayData = transactions.filter(t => {
            const d = new Date(t.date);
            return d.getDate() === viewDate.getDate() && 
                   d.getMonth() === viewDate.getMonth() && 
                   d.getFullYear() === viewDate.getFullYear();
        });

        let incDay = 0, expDay = 0;
        listEl.innerHTML = '';
        dayData.forEach(t => {
            if(t.cat === 'Egresos') expDay += t.amt;
            else incDay += t.amt;

            const div = document.createElement('div');
            div.className = 't-item';
            div.innerHTML = `
                <div><strong>${t.desc}</strong><small style="display:block; color:var(--text-muted)">${t.cat}</small></div>
                <div style="display:flex; align-items:center; gap:12px;">
                    <span class="amt-badge ${t.cat==='Egresos'?'exp':'inc'}">$${t.amt.toLocaleString()}</span>
                    <button class="delete-btn" onclick="deleteItem('${t.id}')">🗑️</button>
                </div>`;
            listEl.prepend(div);
        });

        // Actualizar Textos
        document.getElementById('kpi-total-global').innerText = `$${totalGlobal.toLocaleString()}`;
        document.getElementById('kpi-balance-month').innerText = `$${balanceMensual.toLocaleString()}`;
        document.getElementById('kpi-in').innerText = `$${incDay.toLocaleString()}`;
        document.getElementById('kpi-out').innerText = `$${expDay.toLocaleString()}`;

        // Actualizar Gráficos
        pieChart.data.datasets[0].data = [pieData.Ingresos, pieData.Egresos, pieData.FCI];
        pieChart.update();

        lineChart.data.labels = monthData.map(t => t.desc);
        let runningBal = 0;
        lineChart.data.datasets[0].data = monthData.map(t => {
            runningBal += (t.cat === 'Egresos' ? -t.amt : t.amt);
            return runningBal;
        });
        lineChart.update();

        localStorage.setItem('finance_v9_final', JSON.stringify(transactions));
    }

    // --- ACCIONES ---
    document.getElementById('addBtn').onclick = () => {
        const desc = document.getElementById('desc').value;
        const amt = parseFloat(document.getElementById('amt').value);
        const cat = document.getElementById('cat').value;

        if(!desc || isNaN(amt)) return alert("Completa los datos");

        transactions.push({
            id: Date.now().toString(),
            desc, amt, cat,
            date: new Date(viewDate)
        });

        document.getElementById('desc').value = '';
        document.getElementById('amt').value = '';
        render();
    };

    window.deleteItem = (id) => {
        if(confirm("¿Eliminar este registro?")) {
            transactions = transactions.filter(t => t.id !== id);
            render();
        }
    };

    document.getElementById('clearBtn').onclick = () => {
        if(confirm("¡ATENCIÓN! Se borrarán todos los datos históricos. ¿Continuar?")) {
            transactions = [];
            render();
        }
    };

    // Iniciar
    updateDateUI();
});

function toggleTheme() {
    const html = document.documentElement;
    const current = html.getAttribute('data-theme');
    const next = current === 'dark' ? 'light' : 'dark';
    html.setAttribute('data-theme', next);
    document.getElementById('themeBtn').innerText = next === 'dark' ? '🌙' : '☀️';
}