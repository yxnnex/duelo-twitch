// ==========================================
// ARRANQUE UNIFICADO: un solo servicio de Render con los dos bots
//   duelo.js -> bot s2kyli (trivia, duelos, clima, raids, panel /admin)
//   lurk.js  -> bot de saludos (online, follows, panel /lurk)
// Si uno falla al arrancar, el otro sigue funcionando.
// ==========================================
const express = require('express');

const PORT = process.env.PORT || 10000;

// Que un error suelto en un bot no tire abajo al otro
process.on('unhandledRejection', (e) => console.error('[PROCESO] Promesa rechazada sin manejar:', e));
process.on('uncaughtException', (e) => console.error('[PROCESO] Error sin capturar:', e));

// Carga un archivo con variables de entorno distintas (los dos bots usan los mismos nombres)
function cargarConEnv(archivo, cambios) {
  const guardado = {};
  for (const [k, v] of Object.entries(cambios)) {
    guardado[k] = process.env[k];
    if (v === undefined || v === '') delete process.env[k];
    else process.env[k] = v;
  }
  try {
    return require(archivo);
  } finally {
    for (const [k, v] of Object.entries(guardado)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
}

const principal = express();
principal.set('trust proxy', 1);

let activos = 0;

// 1) Bot s2kyli: usa las variables que ya tenías en el servicio duelo-twitch
try {
  principal.use(cargarConEnv('./duelo.js', {}));
  activos++;
  console.log('[ARRANQUE] Bot s2kyli (duelo) cargado');
} catch (e) {
  console.error('[ARRANQUE] No pude cargar el bot s2kyli:', e.message);
}

// 2) Bot de saludos (lurk): sus variables llevan el prefijo LURK_
try {
  principal.use(cargarConEnv('./lurk.js', {
    TWITCH_USERNAME: process.env.LURK_TWITCH_USERNAME,
    TWITCH_OAUTH: process.env.LURK_TWITCH_OAUTH,
    TWITCH_CLIENT_ID: process.env.LURK_TWITCH_CLIENT_ID || process.env.TWITCH_CLIENT_ID,
    ADMIN_PASSWORD: process.env.LURK_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD
  }));
  activos++;
  console.log('[ARRANQUE] Bot de saludos (lurk) cargado');
} catch (e) {
  console.error('[ARRANQUE] No pude cargar el bot de saludos (lurk):', e.message);
}

if (!activos) {
  console.error('❌ No arrancó ningún bot, revisá las variables de entorno');
  process.exit(1);
}

principal.listen(PORT, () => console.log(`Servidor escuchando en el puerto ${PORT}`));
