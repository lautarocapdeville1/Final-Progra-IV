import path from 'path';
import express from 'express';
import { entregarTokenCsrf, protegerCsrf } from './middleware/csrf';
import config from './config';
import { rutaNoEncontrada, manejadorErrores } from './middleware/errores';
import authRoutes from './routes/auth.routes';
import productosRoutes from './routes/productos.routes';
import pedidosRoutes from './routes/pedidos.routes';
import reportesRoutes from './routes/reportes.routes';
import comentariosRoutes from './routes/comentarios.routes';
import adminRoutes from './routes/admin.routes';
import debugRoutes from './routes/debug.routes';
import helmet from 'helmet';
import { middlewareGraphql } from './graphql/servidor';


const app = express();

// CORREGIDO (VUL-25): helmet agrega las cabeceras de seguridad estándar
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        objectSrc: ["'none'"],
      },
    },
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// Archivos subidos por el panel de administración.
app.use('/uploads', express.static(config.uploadsDir));

// Sitio web estático
app.use(express.static(path.join(__dirname, 'public')));

// --- GraphQL ----------------------------------------------------------------
// Toda la API vive en POST /graphql. Cualquier otro método responde 405: así
// una mutación nunca se puede disparar con un GET (un link o una imagen).
app.post('/graphql', middlewareGraphql());
app.all('/graphql', (req, res) => {
  res.set('Allow', 'POST').status(405).json({
    errors: [{ message: 'Usá POST /graphql.', extensions: { code: 'METHOD_NOT_ALLOWED' } }],
  });
});

// --- API --------------------------------------------------------------------
app.get('/api/salud', (req, res) => {
  res.json({ ok: true, servicio: 'cafeteria-origen', hora: new Date().toISOString() });
});


app.get('/api/csrf-token', entregarTokenCsrf);
app.use('/api', protegerCsrf);

app.use('/api/auth', authRoutes);

app.use('/api/productos', productosRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/reportes', reportesRoutes);
app.use('/api/comentarios', comentariosRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/_diagnostico', debugRoutes);

app.use('/api', rutaNoEncontrada);

app.use(manejadorErrores);

export default app;
