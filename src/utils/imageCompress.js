/**
 * Comprime cualquier imagen en el navegador usando <canvas> antes de subirla
 * para acelerar la subida, ahorrar espacio en Drive y reducir el consumo móvil.
 */
export function compressImageToJpeg(file, maxWidth = 1280, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen no válida'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve({
          name: `${(file.name || 'ticket').replace(/\.[^.]+$/, '')}.jpg`,
          mimeType: 'image/jpeg',
          dataUrl,
          base64: dataUrl.split(',')[1] || '',
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
