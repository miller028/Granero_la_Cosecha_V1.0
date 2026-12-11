async function cerrarSesion(req, res) {
  let limpiarYResponder = () => {
    // Elimina la cookie "JWT" que se creó al autenticar en ingresoSistema.js
    // Se pasan los mismos atributos clave (path, httpOnly, sameSite) para que el navegador la borre: ↓
    res.clearCookie("JWT", { path: "/" });
    // Elimina también la cookie de sesión por defecto de express-session ("connect.sid"): ↓
    res.clearCookie("connect.sid", { path: "/" });
    res.set({
      "Cache-Control": "no-store, no-cache, must-revalidate, private",
      Pragma: "no-cache",
      Expires: "0",
    });
    // Responde en JSON con estado 200 y la ruta "/login" para que salir.js redirija al usuario: ↓
    return res.status(200).json({
      status: "ok",
      message: "Sesión cerrada correctamente",
      redirect: "/",
    });
  };
  // Si existe una sesión activa en el servidor (req.session), primero la destruye: ↓
  if (req.session) {
    return req.session.destroy((err) => {
      // Si ocurre algún error al destruir la sesión, se registra en consola sin bloquear el cierre: ↓
      if (err) {
        console.error("Error al destruir la sesión:", err);
      }
      // Una vez destruida (o tras intentar destruirla), limpia cookies y envía la respuesta: ↓
      return limpiarYResponder();
    });
  }
  // Si no había req.session activa, limpia cookies y responde directamente: ↓
  return limpiarYResponder();
}
export let methods = {
  cerrarSesion,
};
