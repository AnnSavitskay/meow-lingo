async function request(url, options) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new Error('Cannot reach the Meow-Lingo server. Is it still running?');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status}).`);
  return data;
}

export const postJSON = (url, body) => request(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export const getJSON = (url) => request(url);

export const postAudio = (url, samples) => request(url, {
  method: 'POST',
  headers: { 'Content-Type': 'application/octet-stream' },
  body: samples.buffer,
});
