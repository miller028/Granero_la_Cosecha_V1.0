let permitirRoles = (...rolesPermitidos) => {
  return (req, res, next) => {
    let usuario = req.session?.usuario || req.user;
    if (!usuario) {
      if (req.originalUrl.startsWith("/api/")) {
        return res.status(401).json({ mensaje: "Sesión no iniciada o expirada." });
      }
      return res.redirect("/");
    }
    if (!rolesPermitidos.includes(Number(usuario.id_rol))) {
      if (req.originalUrl.startsWith("/api/")) {
        return res.status(403).json({ mensaje: "Acceso denegado: no tienes permisos para esta acción." });
      }
      let rutaInicio = Number(usuario.id_rol) === 1 ? "/admin" : "/usuario";
      return res.status(403).render("usuario/sinPermiso", {
        usuario,
        mensaje: "No tienes permisos para acceder a este módulo.",
        rutaInicio,
      });
    }
    next();
  };
};
export let methods = {
  permitirRoles,
};
