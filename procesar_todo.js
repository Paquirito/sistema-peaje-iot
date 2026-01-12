const axios = require('axios');
const fs = require('fs');
const path = require('path');

const UPLOADS_DIR = path.join(__dirname, 'uploads');

async function procesarCarpeta() {
    const archivos = fs.readdirSync(UPLOADS_DIR).filter(file => file.endsWith('.jpg'));
    
    console.log(`--- Iniciando procesamiento de ${archivos.length} imágenes ---`);

    for (const archivo of archivos) {
        const filePath = path.join(UPLOADS_DIR, archivo);
        const imagenBuffer = fs.readFileSync(filePath);

        try {
            const response = await axios.post('http://localhost:3000/upload', imagenBuffer, {
                headers: { 'Content-Type': 'image/jpeg' }
            });
            
            // Si el resultado es un símbolo extraño o vacío
            if (response.data.includes("€") || response.data.length < 2) {
                console.log(`[!] Archivo ${archivo}: Foto no clara / Carácter no reconocido.`);
            } else {
                console.log(`[OK] Archivo ${archivo}: ${response.data}`);
            }
        } catch (error) {
            console.error(`Error en ${archivo}: ${error.message}`);
        }
    }
    console.log("--- Procesamiento finalizado ---");
}

procesarCarpeta();