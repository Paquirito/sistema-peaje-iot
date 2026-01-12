from flask import Flask, request, jsonify
import base64
import os
from io import BytesIO
from PIL import Image
import easyocr

app = Flask(__name__)

# Directorio temporal para guardar imágenes
TEMP_DIR = 'temp'
if not os.path.exists(TEMP_DIR):
    os.makedirs(TEMP_DIR)

# Inicializar lector OCR (solo una vez al inicio)
# Usamos español e inglés, gpu=False para usar solo CPU
reader = easyocr.Reader(['es', 'en'], gpu=False)

@app.route('/ocr', methods=['POST'])
def ocr():
    try:
        # Obtener datos del request
        data = request.get_json()

        if not data or 'image' not in data:
            return jsonify({'error': 'No se proporcionó imagen en el body'}), 400

        # Decodificar imagen base64
        image_base64 = data['image']

        # Remover el prefijo data:image si existe
        if ',' in image_base64:
            image_base64 = image_base64.split(',')[1]

        # Decodificar base64
        image_data = base64.b64decode(image_base64)

        # Guardar imagen temporalmente
        image_path = os.path.join(TEMP_DIR, 'temp_image.png')
        with open(image_path, 'wb') as f:
            f.write(image_data)

        # Aquí llamarás a tu script de OCR
        # Por ahora devuelvo un placeholder
        resultado_ocr = procesar_ocr(image_path)

        # Limpiar archivo temporal
        if os.path.exists(image_path):
            os.remove(image_path)

        return jsonify({'resultado': resultado_ocr}), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500

def procesar_ocr(image_path):
    """
    Procesa la imagen usando EasyOCR
    Retorna el texto extraído de la imagen
    """
    try:
        # Realizar OCR en la imagen
        resultado = reader.readtext(image_path)

        # Extraer solo el texto de los resultados
        # EasyOCR retorna: [[bbox, texto, confianza], ...]
        texto_extraido = ' '.join([deteccion[1] for deteccion in resultado])

        return texto_extraido if texto_extraido else "No se detectó texto en la imagen"

    except Exception as e:
        return f"Error al procesar OCR: {str(e)}"

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
