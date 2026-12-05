import bcrypt from "bcryptjs";
import { conectar } from "../baseDeDatos/conexion.js";
import { methods as enviarCorreo } from "./enviarCorreoSes.js";
async function cambiarCorreoUsuario(req, res) {
  console.log(req.body);
  let correoNuevo = req.body.correoNuevo;
  let contrasenaActual = req.body.contrasenaActual;
  //1.  Validacion de campos vacios: ↓
  let camposVacios = [correoNuevo, contrasenaActual].some(
    (campo) => !campo || String(campo).trim() === "",
  );
  if (camposVacios) {
    return res.status(400).json({ error: "Todos los campos son obligatorios" });
  }
  // 3. Actualizar correo nuevo en tabla usuario en la tabla usuarios MySQL: ↓
  async function iniciarProceso() {
    try {
      // 4. Se invoca al Id_usuario de la tabla usuaios: ↓
      let idUsuario = req.session.idUsuario;
      if (!idUsuario) {
        return res
          .status(401)
          .json({ status: "error", message: "No hay sesión activa" });
      }
      // 5. Obtenemos la conexión abierta usando await:↓
      let conexion = await conectar();
      // Consultar el usuario actual para verificar su contraseña: ↓
      let [usuarios] = await conexion.execute(
        "SELECT Correo, Contraseña FROM usuarios WHERE Id_usuario = ?",
        [idUsuario],
      );
      if (usuarios.length > 0) {
        let usuario = usuarios[0];
        // Evitar actualización innecesaria si escribió el mismo correo
        if (usuario.Correo.toLowerCase() === correoNuevo) {
          await conexion.end();
          return res.status(400).json({
            status: "error",
            message: "El nuevo correo debe ser diferente al actual",
          });
        }
        // 4. Comparar la contraseña ingresada con el hash guardado en MySQL
        let contrasenaValida = await bcrypt.compare(
          contrasenaActual,
          usuario.Contraseña,
        );
        if (!contrasenaValida) {
          await conexion.end();
          return res.status(401).json({
            status: "error",
            message: "La contraseña actual es incorrecta",
          });
        }
        // 5. Verificar que el nuevo correo no esté registrado por otro usuario
        let [correoExistente] = await conexion.execute(
          "SELECT Id_usuario FROM usuarios WHERE Correo = ? AND Id_usuario != ?",
          [correoNuevo, idUsuario],
        );
        if (correoExistente.length > 0) {
          await conexion.end();
          return res.status(409).json({
            status: "error",
            message: "Ese correo electrónico ya existe",
          });
        }
        // 6. Actualizar el correo en la tabla usuarios
        await conexion.execute(
          "UPDATE usuarios SET Correo = ?, Fecha_modificacion = (UTC_TIMESTAMP() - INTERVAL 5 HOUR) WHERE Id_usuario = ?",
          [correoNuevo, idUsuario],
        );
        await conexion.end();
        // Enviar correo de confirmación con Amazon SES
        try {
          await enviarCorreo.enviarCorreo({
            para: correoNuevo,
            asunto: "Confirmación de cambio de correo electrónico",
            html: `
          <h3>Actualización de seguridad</h3>
          <p>Tu correo electrónico de acceso ha Granero la cosecha V1.0 sido actualizado correctamente a <strong>${correoNuevo}</strong>.</p>
          <p>Si no realizaste este cambio, comunícate con soporte de inmediato.</p>
        `,
            textoPlano: `Tu correo electrónico de acceso ha sido actualizado a ${correoNuevo}.`,
          });
          console.log(
            "Correo de confirmación enviado por Amazon SES a:",
            correoNuevo,
          );
        } catch (errorCorreo) {
          console.error(
            "El correo se actualizó en BD, pero falló el envío por SES:",
            errorCorreo,
          );
        }
        return res.status(200).json({
          status: "ok",
          message: "Correo electrónico actualizado con éxito",
        });
      }
      // 7. Cerramos la conexión cuando termines de usarla: ↓
      await conexion.end();
    } catch (error) {
      console.error("Error al actualizar el correo:", error);
      return res.status(500).json({
        status: "error",
        message: "Error interno del servidor",
      });
    }
  }
  // Ejecutamos la función principal
  iniciarProceso();
}
export let methods = {
  cambiarCorreoUsuario,
};
