// importamos jsonwebtoken para generar token de autenticacion de usuario: ↓
import jwt from "jsonwebtoken";
// importamos dotenv para cargar la variable de entorno de .env: ↓
import dotenv from "dotenv";
dotenv.config();
async function verificarSesion(req, res, next) {
  // Evita que el navegador o cachés intermedias guarden la vista privada
  res.set({
    "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
    Pragma: "no-cache",
    Expires: "0",
    "Surrogate-Control": "no-store",
  });

  let token = req.cookies?.JWT;
  let tieneSesion = Boolean(req.session && req.session.idUsuario);

  // Si no hay cookie JWT o el token ya expiró/es inválido, limpiamos y redirigimos a /login
  if (!token) {
    return res.redirect("/login");
  }

  try {
    let decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.usuarioToken = decoded;

    // Si además usas sesión en servidor, verifica que exista idUsuario
    if (!tieneSesion) {
      res.clearCookie("JWT", { path: "/", httpOnly: true, sameSite: "lax" });
      return res.redirect("/login");
    }

    return next();
  } catch (error) {
    res.clearCookie("JWT", { path: "/", httpOnly: true, sameSite: "lax" });
    return res.redirect("/login");
  }
}

export let methods = {
  verificarSesion,
};
