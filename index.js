const express = require('express');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const admin = require('firebase-admin');

// 1. CONFIGURACIÓN E INICIALIZACIÓN
const serviceAccount = require("./key.json");

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  databaseURL: "https://peaje-4fbfb-default-rtdb.firebaseio.com/"
});

const db = admin.database();
const app = express();
const PORT = 3000;

// 2. MIDDLEWARES
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.raw({ type: 'image/jpeg', limit: '10mb' }));

const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR);

// 3. RUTAS
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// 4. RUTA DE CONTROL
app.post('/upload', async (req, res) => {
    if (!req.body || req.body.length === 0) {
        return res.status(400).send('Cuerpo de la petición vacío');
    }

    const esSoloConsulta = req.headers['x-solo-consulta'] === 'true';
    const fileName = `foto_${Date.now()}.jpg`;
    const filePath = path.join(UPLOADS_DIR, fileName);

    fs.writeFile(filePath, req.body, async (err) => {
        if (err) return res.status(500).send('Error al guardar archivo');

        try {
            const imageBase64 = req.body.toString('base64');
            const respuestaFlask = await axios.post('http://127.0.0.1:5000/ocr', { image: imageBase64 });
            
            // Limpieza básica del resultado OCR
            let idDetectado = respuestaFlask.data.resultado.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

            // --- [PST] DEBUGGING: VER QUÉ LEYÓ EXACTAMENTE EL OCR ---
            console.log(`>>> [OCR RAW] Texto detectado: "${idDetectado}"`);

            let idCarro = "";

            // --- LÓGICA DE IDENTIFICACIÓN MEJORADA ---
            // 1. KL3
            if (idDetectado.includes("KL3") || idDetectado.includes("KL") || idDetectado.includes("L3")) {
                idCarro = "KL3";
            } 
            // 2. PR1 (Prioridad ajustada y variantes)
            else if (idDetectado.includes("PR1") || idDetectado.includes("PR") || idDetectado.includes("P1") || idDetectado.includes("R1")) {
                idCarro = "PR1";
            } 
            // 3. JM2 (RESTRINGIDO: Eliminados "IM", "UM", "M2" que causaban falsos positivos)
            else if (idDetectado.includes("JM2") || idDetectado.includes("JM")) {
                idCarro = "JM2";
            }

            // Si después de los filtros estrictos no hay coincidencia:
            if (idCarro === "") {
                console.log(`[!] No se identificó vehículo válido. Enviando alerta.`);
                return res.status(200).send("Foto no clara");
            }

            // --- LÓGICA DE BASE DE DATOS ---
            const refVehiculo = db.ref(`vehiculos/${idCarro}`);

            if (esSoloConsulta) {
                console.log(`>>> [CONSULTA] Mostrando: ${idCarro}`);
                const snapshot = await refVehiculo.once('value');
                if (!snapshot.exists()) {
                    return res.status(404).send("Vehículo no registrado en Firebase");
                }
            } else {
                console.log(`>>> [REGISTRO] Procesando: ${idCarro}`);
                await refVehiculo.transaction((currentData) => {
                    if (currentData === null) {
                        return { 
                            pasadas: 1, 
                            ultimo_paso: new Date().toLocaleString(), 
                            valor_total_pagar: "1.50" 
                        };
                    } else {
                        const nuevasPasadas = (currentData.pasadas || 0) + 1;
                        let tarifa = nuevasPasadas > 3 ? 1.00 : 1.50;
                        let acumulado = parseFloat(currentData.valor_total_pagar || 0);
                        return {
                            pasadas: nuevasPasadas,
                            ultimo_paso: new Date().toLocaleString(),
                            valor_total_pagar: (acumulado + tarifa).toFixed(2)
                        };
                    }
                });
            }

            res.status(200).send(`OK:${idCarro}`);

        } catch (error) {
            console.error('Error:', error.message);
            res.status(500).send('Error interno');
        }
    });
});

app.listen(PORT, () => {
    console.log(`\n================================================`);
    console.log(`   SISTEMA DE PEAJE IOT - SERVIDOR ACTIVO`);
    console.log(`   LOGICA MEJORADA: Filtros estrictos activados`);
    console.log(`================================================\n`);
});