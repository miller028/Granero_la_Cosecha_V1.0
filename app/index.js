import session from "express-session"; // <-- 1. Importa express-session aquí
import express from "express";
//fix para __dirname:
import path from "path";
import { fileURLToPath } from "url";
let __dirname = path.dirname(fileURLToPath(import.meta.url));
//Importarmos los controladores: ↓
import { methods as authentication } from "./controladores/autenticacionIngresoSescion.js";
import { methods as recuperacionContrasena } from "./controladores/recuperacionPassword.js";
import { methods as ingresar } from "./controladores/ingresoSistema.js";
import { methods as listar } from "./controladores/listarUsuarios.js";
import { methods as datosPerfilesUsuarios } from "./controladores/datosPerfilesUsuarios.js";
import { methods as mostrarDatosDeUsuario } from "./controladores/mostrarDatosDeUsuario.js";
import { methods as fotosUsuario } from "./controladores/fotosUsuario.js";
import { methods as actualizar } from "./controladores/cambiarCorreoUsuario.js";
import { methods as actualizarContrasena } from "./controladores/cambiarContrasenaUsuario.js";
import { methods as salir } from "./controladores/cerrarSesion.js";
import { methods as autenticacionMiddleware } from "./controladores/verificarSesion.js";
import { methods as verificarRol } from "./controladores/verificarRol.js";
import cookieParser from "cookie-parser";
import jwt from "jsonwebtoken";

//Servidor:
let app = express();
app.set("port", 4000);
app.listen(app.get("port"), "0.0.0.0", () => {
  console.log("Servidor corriendo en puerto", app.get("port"));
});

// Configuracion:
app.use(express.json());
app.use(cookieParser());
app.set("view engine", "ejs"); // Paginas para renderizar.
app.set("views", path.join(__dirname, "views"));
app.use(express.static(__dirname + "/public"));
app.use(express.static(__dirname + "/estilos"));
app.use(express.static(__dirname + "/bootstrap"));
app.use("/fontawesome", express.static(__dirname + "/fontawesomev6.7.2"));
app.use("/jqueryv4.0", express.static(__dirname + "/jqueryv4.0"));
app.use("/dataTables", express.static(__dirname + "/dataTables"));
app.use(
  session({
    secret: "clave_secreta_para_tu_proyecto",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false },
  }),
);
app.use("/fotosUsuario", fotosUsuario.servirFotos);
app.use((req, res, next) => {
  res.locals.usuario = req.session.usuario || null;
  next();
});
//Rutas: ↓
app.get("/", (req, res) => res.sendFile(__dirname + "/paginas/login.html")); // Formulario principal
app.get("/registro", (req, res) => res.sendFile(__dirname + "/paginas/registrologin.html")); // Formulario de registro
app.get("/recuperarPassword", (req, res) => res.sendFile(__dirname + "/paginas/recuperarPassword.html")); // Formulario de recuperacion de contraseña
// Funciónes Middleware para verificar el token de la cookie: ↓
function verificarToken(req, res, next) {
  let token = req.cookies.JWT; // Lee la cookie que guardas al iniciar sesión
  if (!token) {
    return res.redirect("/"); // Si no hay token, redirige al login
  }
  try {
    let verificado = jwt.verify(token, process.env.JWT_SECRET);
    req.user = verificado;
    next(); // Token válido, permite avanzar
  } catch (error) {
    console.log("Error detallado al verificar token:", error.message);
    return res.redirect("/"); // Token falso o expirado, al login
  }
}
// Renderizados de pagina de rol administrador: ↓
app.get("/admin", verificarToken, verificarRol.permitirRoles(1), (req, res) => {
  res.render("administrador/principal", { usuario: req.session.usuario });
}); // Pagina de rol Administrador
app.get("/usuariosRegistrados", verificarToken, verificarRol.permitirRoles(1), (req, res) => {
  res.render("administrador/usuariosRegistrados", { usuario: req.session.usuario });
}); // Pagina de Usuarios registrados
app.get("/usuario", verificarToken, (req, res) => {
  res.render("usuario/usuario", { usuario: req.session.usuario });
}); // Pagina de rol de usuario
app.get("/configuracion", autenticacionMiddleware.verificarSesion, verificarRol.permitirRoles(1, 2, 3), (req, res) => {
  res.render("usuario/configSeguridad");
}); // Formulario de configuracion

// Metodos de peticiones a node js: ↓
app.post("/api/login", ingresar.ingresar);
app.post("/api/registro", authentication.registroSistema);
app.post("/api/recuperarPassword", recuperacionContrasena.recuperacionContrasena);
app.get("/api/usuarios", listar.listarUsuarios);
app.post("/api/perfilUsuario", autenticacionMiddleware.verificarSesion, fotosUsuario.actualizar.single("foto"), datosPerfilesUsuarios.datosPerfilesUsuarios);
app.get("/editarPerfil", autenticacionMiddleware.verificarSesion, verificarRol.permitirRoles(1, 2, 3), mostrarDatosDeUsuario.mostrarPerfil); // Formulario de editar perfil
app.get("/api/perfilUsuario", datosPerfilesUsuarios.obtenerCorreoUsuario); // Muestra el correo del usuario y el formulario
app.patch("/api/actualizarCorreo", autenticacionMiddleware.verificarSesion, actualizar.cambiarCorreoUsuario);
app.patch("/api/actualizarContrasena", autenticacionMiddleware.verificarSesion, actualizarContrasena.cambiarContrasenaUsuario);
app.post("/api/salir", salir.cerrarSesion); // Al darle clic en salir, muesta el formulario de login.
