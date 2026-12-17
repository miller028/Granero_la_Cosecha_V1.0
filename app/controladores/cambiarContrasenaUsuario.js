// Libreria para encriptar contraseñas:↓
import bcryptjs from "bcryptjs";
import { conectar } from "../baseDeDatos/conexion.js";
import { methods as enviarCorreo } from "./enviarCorreoSes.js";
async function cambiarContrasenaUsuario(req, res) {
  console.log(req.body);
  let passwordActual = String(req.body.passwordActual ?? "");
  let passwordNueva = String(req.body.passwordNueva ?? "");
  let contrasenaConfirmar = String(req.body.contrasenaConfirmar ?? "");
  //1.  Validacion de campos vacios: ↓
  let camposVacios = [passwordActual, passwordNueva, contrasenaConfirmar].some((campo) => campo.trim() == "");
  if (camposVacios) {
    return res.status(400).json({
      status: "error",
      message: "Los 3 campos de Cambio de contraseña son obligatorios",
    });
  }
  // 2. Validar que la nueva contraseña y su confirmación coincidan
  if (passwordNueva !== contrasenaConfirmar) {
    return res.status(400).json({
      status: "error",
      message: "La nueva contraseña y la confirmación no coinciden",
    });
  }
  // 3. Actualizar nueva contraseña en tabla usuarios MySQL: ↓
  async function iniciarProceso() {
    try {
      // 3. Se invoca al Id_usuario de la tabla usuaios: ↓
      let idUsuario = req.session.idUsuario;
      if (!idUsuario) {
        return res.status(401).json({ status: "error", message: "No hay sesión activa" });
      }
      // 4. Obtenemos la conexión abierta usando await:↓
      let conexion = await conectar();
      // Consultar el usuario actual para verificar su contraseña: ↓
      let [usuarios] = await conexion.execute("SELECT Correo, Contraseña FROM usuarios WHERE Id_usuario = ?", [idUsuario]);
      if (usuarios.length > 0) {
        let usuario = usuarios[0];
        let correoUsuario = usuario.Correo; // Aquí tienes el correo guardado en MySQ
        //5. Verificar que la contraseña actual ingresada coincida con la de MySQL
        let contrasenaValida = await bcryptjs.compare(passwordActual, usuario.Contraseña);
        if (!contrasenaValida) {
          await conexion.end();
          return res.status(401).json({
            status: "error",
            message: "La contraseña actual es incorrecta",
          });
        }
        //6. Evitar actualización si la nueva contraseña es igual a la actual
        let esMismaContrasena = await bcryptjs.compare(contrasenaConfirmar, usuario.Contraseña);
        if (esMismaContrasena) {
          await conexion.end();
          return res.status(400).json({
            status: "error",
            message: "La nueva contraseña debe ser diferente a la actual",
          });
        }
        //7. Encriptar la nueva contraseña solo después de pasar las validaciones
        let salt = await bcryptjs.genSalt(10);
        let nuevaContrasenaEncriptada = await bcryptjs.hash(contrasenaConfirmar, salt);
        // 8. Ejecutar el UPDATE en MySQL usando nuevaContrasenaEncriptad
        await conexion.execute("UPDATE usuarios SET Contraseña = ?, Cambiar_clave = 0, Fecha_modificacion = (UTC_TIMESTAMP() - INTERVAL 5 HOUR) WHERE Id_usuario = ?", [
          nuevaContrasenaEncriptada,
          idUsuario,
        ]);
        await conexion.end();
        // Actualizar la bandera en la sesión activa: ↓
        if (req.session.usuario) {
          req.session.usuario.Cambiar_clave = 0;
        }
        //9. Enviar correo de confirmación con Amazon SES: ↓
        try {
          await enviarCorreo.enviarCorreo({
            para: correoUsuario,
            asunto: "Confirmación de cambio de contraseña",
            html: `
                <h3>Actualización de seguridad</h3>
                <p>Tu Contraseña de acceso ha Granero la cosecha V1.0  ha sido actualizada correctamente a <strong>${contrasenaConfirmar}</strong>.</p>
                <p>Si no realizaste este cambio, comunícate con soporte de inmediato.</p>
                `,
            textoPlano: `Tu contraseña de acceso ha sido actualizada a ${contrasenaConfirmar}.`,
          });
          console.log("Correo de confirmación enviado por Amazon SES a:", correoUsuario);
        } catch (errorCorreo) {
          console.error("Fallo el envío por SES:", errorCorreo);
        }
        let rutaDestino = Number(req.session.usuario?.id_rol) === 1 ? "/admin" : "/usuario";
        return res.status(200).json({
          status: "ok",
          message: "Contraseña actualizada con éxito",
          redirect: rutaDestino,
        });
      }
      //8. Cerramos la conexión cuando termines de usarla: ↓
      await conexion.end();
    } catch (error) {
      console.error("Error al actualizar el contraseña:", error);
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
  cambiarContrasenaUsuario,
};
