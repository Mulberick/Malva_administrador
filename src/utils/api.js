export async function fetchAllFromSheet(scriptUrl, pin) {
  const res = await fetch(
    `${scriptUrl}?action=getAll&pin=${encodeURIComponent(pin)}`
  );
  const data = await res.json();
  return data;
}

export async function postToSheet(scriptUrl, pin, payload) {
  if (!scriptUrl) {
    return { ok: true, localOnly: true };
  }
  const res = await fetch(scriptUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ ...payload, pin }),
  });
  const data = await res.json();
  if (data.authError) {
    const err = new Error('PIN incorrecto o no autorizado.');
    err.authError = true;
    throw err;
  }
  if (!data.ok) {
    throw new Error(data.error || 'Error al guardar en Google Sheet');
  }
  return data;
}

export async function uploadTicketPhotosToSheet(scriptUrl, pin, photos, ticketId = 'TK', fecha = '') {
  if (!photos || !photos.length) return '';
  if (!scriptUrl) {
    return photos.map((p) => p.dataUrl).join(', ');
  }
  const res = await postToSheet(scriptUrl, pin, {
    action: 'uploadTicketPhotos',
    ticketId: ticketId || 'TK',
    fecha,
    photos: photos.map((p) => ({
      name: p.name,
      mimeType: p.mimeType,
      base64: p.base64,
    })),
  });
  return (res.urls || []).join(', ');
}
