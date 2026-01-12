============================================================
       SISTEMA DE PEAJE IOT - ARQUITECTURA DISTRIBUIDA
============================================================

DESCRIPCIÓN:
Sistema de control de peaje inteligente que integra visión artificial 
(OCR), bases de datos en tiempo real (Firebase) y un dashboard web 
para monitoreo y control.

ARQUITECTURA:
1. MICROSERVICIO DE IA (Python/Flask):
   - Puerto: 5000
   - Función: Procesamiento de imagen y extracción de placa (OCR).
   - Archivo: app.py

2. SERVIDOR DE CONTROL (Node.js/Express):
   - Puerto: 3000
   - Función: Lógica de negocio, gestión de tarifas y comunicación con Firebase.
   - Archivo: index.js

3. BASE DE DATOS:
   - Plataforma: Firebase Realtime Database
   - Estructura: Nodos JSON por vehículo (vehiculos/{placa}).

============================================================
               GUÍA DE INICIO RÁPIDO
============================================================

REQUISITOS PREVIOS:
- Node.js instalado.
- Python 3.x instalado.
- Conexión a Internet (para Firebase).

PASO 1: INICIAR EL CEREBRO DE VISIÓN (TERMINAL 1)
   > cd ruta/del/proyecto
   > python app.py
   * Esperar mensaje: "Running on http://0.0.0.0:5000"

PASO 2: INICIAR EL SERVIDOR PRINCIPAL (TERMINAL 2)
   > cd ruta/del/proyecto
   > node index.js
   * Esperar mensaje: "SISTEMA DE PEAJE IOT - SERVIDOR ACTIVO"

PASO 3: ACCESO AL DASHBOARD
   - Abrir navegador y visitar: http://localhost:3000

============================================================