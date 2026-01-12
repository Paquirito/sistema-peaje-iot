// Aplicación del Dashboard - Integración con Firebase y Node.js
const firebaseConfig = {
    databaseURL: "https://peaje-4fbfb-default-rtdb.firebaseio.com/"
};

// Inicializar Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

class DashboardApp {
    constructor() {
        this.inicializarEventos();
        this.conectarFirebaseRealtime();
    }

    inicializarEventos() {
        const procesarBtn = document.getElementById('procesarBtn');
        const imagenInput = document.getElementById('imagen');
        if (procesarBtn) {
            // El botón ahora procesa la imagen sin alterar los contadores de la DB
            procesarBtn.addEventListener('click', () => this.procesarVehiculo());
        }
        if (imagenInput) {
            imagenInput.addEventListener('change', (e) => this.previewImagen(e));
        }
    }

    // Monitor en tiempo real de la planta (Sincronización Telemática)
    conectarFirebaseRealtime() {
        db.ref('vehiculos').on('value', (snapshot) => {
            this.renderizarHistorialGeneral(snapshot.val());
        });
    }

    previewImagen(event) {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const preview = document.getElementById('preview');
                if (preview) {
                    preview.src = e.target.result;
                    preview.style.display = 'block';
                }
            };
            reader.readAsDataURL(file);
        }
    }

    async procesarVehiculo() {
        const imagenInput = document.getElementById('imagen');
        const procesarBtn = document.getElementById('procesarBtn');

        if (!imagenInput.files[0]) {
            this.mostrarResultado('Por favor seleccione una imagen de la carpeta...', 'error');
            return;
        }

        try {
            procesarBtn.disabled = true;
            procesarBtn.innerHTML = '<span>⏳</span> Verificando Registro...';

            const file = imagenInput.files[0];
            
            // PST: Enviamos x-solo-consulta en 'true'. 
            // Esto le indica al servidor que NO incremente el saldo ni las pasadas.
            const response = await fetch('/upload', {
                method: 'POST',
                headers: { 
                    'Content-Type': 'image/jpeg',
                    'x-solo-consulta': 'true' 
                },
                body: file
            });

            const textoRespuesta = await response.text();

            if (response.ok && textoRespuesta.includes("OK")) {
                const placaDetectada = textoRespuesta.split(':')[1];
                this.mostrarResultado(`✓ Datos de registro obtenidos: ${placaDetectada}`, 'success');
                
                // Actualiza el panel inferior con los datos actuales de la DB
                this.actualizarPanelAuditoria(placaDetectada);
            } else {
                // Manejo de error 404 u otros mensajes del servidor
                this.mostrarResultado(`✗ ${textoRespuesta}`, 'error');
            }
        } catch (error) {
            this.mostrarResultado('Error de conexión con el servidor local', 'error');
        } finally {
            procesarBtn.disabled = false;
            procesarBtn.innerHTML = 'Procesar Registro';
        }
    }

    // Sistemas de Control: Auditoría de la variable de estado actual (valor_total_pagar)
    actualizarPanelAuditoria(placa) {
        db.ref(`vehiculos/${placa}`).once('value', (snapshot) => {
            const vehiculo = snapshot.val();
            const tbody = document.getElementById('descuentosBody');
            if (!vehiculo || !tbody) return;

            const fechaStr = this.formatearFecha(vehiculo.ultimo_paso);
            
            // Sincronización con la nueva clave 'valor_total_pagar'
            const totalAPagar = parseFloat(vehiculo.valor_total_pagar || vehiculo.saldo_total || 0);
            
            const esFrecuente = vehiculo.pasadas > 3;
            const tipoTarifa = esFrecuente ? "Tarifa Frecuente" : "Tarifa Base";

            tbody.innerHTML = `
                <tr style="background: #f0fdf4; border-left: 5px solid #48bb78;">
                    <td><strong>${placa}</strong></td>
                    <td>${fechaStr}</td>
                    <td>${vehiculo.pasadas} pasadas registradas</td>
                    <td>${tipoTarifa}</td>
                    <td style="font-weight: bold; color: #2d3748;">
                        $${totalAPagar.toFixed(2)}
                    </td>
                </tr>
            `;
        });
    }

    // Historial General: Refleja los cambios acumulados de la base de datos
    renderizarHistorialGeneral(data) {
        const tbody = document.getElementById('historialBody');
        if (!tbody || !data) return;
        tbody.innerHTML = '';

        for (let id in data) {
            const v = data[id];
            const fecha = this.formatearFecha(v.ultimo_paso);
            
            // Lectura de la variable de salida del sistema (costo acumulado)
            const cobro = parseFloat(v.valor_total_pagar || v.saldo_total || 0);

            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${id}</strong></td>
                <td>${fecha}</td>
                <td>${v.pasadas} pasadas</td>
                <td>$${cobro.toFixed(2)}</td>
            `;
            tbody.appendChild(row);
        }
    }

    formatearFecha(fechaStr) {
        try {
            const fecha = new Date(fechaStr);
            if (isNaN(fecha)) return fechaStr;
            return fecha.toLocaleString('es-EC', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit', second: '2-digit'
            });
        } catch (e) { return fechaStr; }
    }

    mostrarResultado(mensaje, tipo) {
        const resDiv = document.getElementById('resultado');
        const resTxt = document.getElementById('resultadoTexto');
        if (resDiv && resTxt) {
            resDiv.style.display = 'block';
            resDiv.className = `resultado show ${tipo}`;
            resTxt.textContent = mensaje;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => { new DashboardApp(); });