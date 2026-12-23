import { inject, Injectable } from '@angular/core';
import { Api } from './api';

const LATO_MASSIMO = 1280;
const QUALITA = 0.72;
const IN_MEMORIA = 80;

/** Le foto richiedono il token, quindi non basta un <img src>: si scaricano e si tengono in memoria le ultime usate. */
@Injectable({ providedIn: 'root' })
export class FotoCache {
  private readonly api = inject(Api);
  private readonly url = new Map<string, Promise<string>>();

  leggi(id: string): Promise<string> {
    const esistente = this.url.get(id);
    if (esistente) {
      this.url.delete(id); // rimessa in fondo: la piu' vecchia resta la prima
      this.url.set(id, esistente);
      return esistente;
    }
    const nuova = this.api.scaricaFoto(id).then((b) => URL.createObjectURL(b));
    nuova.catch(() => this.url.delete(id));
    this.url.set(id, nuova);
    if (this.url.size > IN_MEMORIA) {
      const [vecchia, promessa] = this.url.entries().next().value!;
      this.url.delete(vecchia);
      void promessa.then((u) => URL.revokeObjectURL(u)).catch(() => undefined);
    }
    return nuova;
  }
}

/** Ridimensiona e comprime sul dispositivo, rispettando l'orientamento della fotocamera. */
export async function comprimi(file: File): Promise<Blob> {
  let immagine: ImageBitmap;
  try {
    immagine = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`«${file.name}» non si può aprire: prova con una foto JPEG o PNG.`);
  }
  const scala = Math.min(1, LATO_MASSIMO / Math.max(immagine.width, immagine.height));
  const tela = document.createElement('canvas');
  tela.width = Math.max(1, Math.round(immagine.width * scala));
  tela.height = Math.max(1, Math.round(immagine.height * scala));
  const ctx = tela.getContext('2d')!;
  ctx.fillStyle = '#fff'; // il JPEG non ha trasparenza
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(immagine, 0, 0, tela.width, tela.height);
  immagine.close();
  return new Promise((ok, no) =>
    tela.toBlob((b) => (b ? ok(b) : no(new Error(`Non riesco a comprimere «${file.name}».`))), 'image/jpeg', QUALITA),
  );
}
