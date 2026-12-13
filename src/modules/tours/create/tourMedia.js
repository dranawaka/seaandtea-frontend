export function prepareTourImage(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth;
      const height = image.naturalHeight;
      const scale = Math.min(1, 1600 / Math.max(width, height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width * scale));
      canvas.height = Math.max(1, Math.round(height * scale));
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        URL.revokeObjectURL(objectUrl);
        if (!blob) {
          reject(new Error('Could not compress that photo'));
          return;
        }
        const compressed = new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
        resolve({
          file: compressed,
          width,
          height,
          tooSmall: width < 1200 || height < 800,
          portrait: height > width
        });
      }, 'image/jpeg', 0.82);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read that photo'));
    };
    image.src = objectUrl;
  });
}

export function readImageSize(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve({
      width: image.naturalWidth,
      height: image.naturalHeight,
      tooSmall: image.naturalWidth < 1200 || image.naturalHeight < 800,
      portrait: image.naturalHeight > image.naturalWidth,
      unchecked: false
    });
    image.onerror = () => resolve({ unchecked: true, tooSmall: false, portrait: false });
    image.src = url;
  });
}
