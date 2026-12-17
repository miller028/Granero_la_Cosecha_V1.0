// Importamos la funcion de conexion a la base de datos: ↓
import { conectar } from "../baseDeDatos/conexion.js";
import { error } from "console";
// importamos bcrypt para encriptar la contraseña: ↓
import bcrypt from "bcryptjs";
// importamos jsonwebtoken para generar token de autenticacion de usuario: ↓
import jsonwebtoken from "jsonwebtoken";
// importamos dotenv para cargar la variable de entorno de .env: ↓
import dotenv from "dotenv";
dotenv.config();
async function ingresar(req, res) {
  console.log(req.body);
  let correo = req.body.correo;
  let contrasena = String(req.body.contrasena || "");
  // Validacion de campos no vacios: ↓
  if (!correo || !contrasena) {
    // Mensaje de error si los campos estan vacios que se envia al frontend: ↓
    return res.status(400).json({
      success: false,
      message: "Los campos de Correo y Contraseña estan vacios",
    });
  }
  // Si los campos no estan vacios: ↓
  async function iniciarProceso() {
    try {
      // 1. Obtenemos la conexión abierta usando await:↓
      let conexion = await conectar();
      // 2. Realiza la consulta si el correo ya existe en la tabla USUARIOS: ↓
      let query =
        "SELECT  u.Id_usuario, u.Nombres, u.Correo, u.Contraseña AS password, u.id_rol, u.Estado, u.Cambiar_clave, r.Nombre AS rol FROM usuarios u INNER JOIN roles r ON u.id_rol = r.id_rol WHERE u.Correo = ?";
      let [resultado] = await conexion.execute(query, [correo]);
      await conexion.end(); // Se cierra la conexion a MySQL
      //3.  Validacion si el correo existe: ↓
      if (resultado.length > 0) {
        //5. Guardamos el resultado en una nueva variable: ↓
        let usuarioEncontrado = resultado[0].password;
        let idUsuario = resultado[0].Id_usuario; // Captura del Id del usuario
        let idRol = resultado[0].id_rol; // Captura del Id rol del usuario
        let estadoUsuario = resultado[0].Estado; // Captura del Estado del usuario
        let cambiarClave = resultado[0].Cambiar_clave; // Captura del Estado de cambiar clave
        console.log("El Id del usuario es: " + idUsuario);
        console.log("El Id del rol de usuario es: " + idRol);
        console.log("El Estado del usuario es: " + estadoUsuario);
        // 4. Validar si el empleado esta activo (estado = 1):
        if (Number(estadoUsuario) !== 1) {
          return res.status(403).json({
            success: false,
            message: "Tu cuenta se encuentra inactiva. Comunícate con el administrador.",
          });
        }
        //6. Validar contraseñas iguales: ↓
        let contrasenaValida = await bcrypt.compare(contrasena, usuarioEncontrado);
        if (!contrasenaValida) {
          return res.status(400).json({
            success: false,
            message: "La contraseña es incorrecta.",
          });
        } else {
          // GUARDAS EL ID EN LA SESIÓN AQUÍ
          req.session.idUsuario = idUsuario;
          // 2. Guardas el  id, nombres, id_rol, rol y cambiar_clave para el saludo en las vistas
          req.session.usuario = {
            id: idUsuario,
            Nombres: resultado[0].Nombres,
            id_rol: idRol,
            rol: resultado[0].rol,
            Cambiar_clave: cambiarClave,
          };
          // 💡 Añade este console.log aquí mismo para verificar en la terminal:
          console.log("--> ¡ID sesion guardado exitosamente en la sesión:", req.session.idUsuario);
          console.log("--> ¡Id guardado exitosamente en la sesión:", req.session.usuario.id);
          console.log("--> ¡Nombres guardados exitosamente en la sesión:", req.session.usuario.Nombres);
          console.log("--> ¡Id rol guardado exitosamente en la sesión:", req.session.usuario.id_rol);
          console.log("--> ¡Rol exitosamente en la sesión:", req.session.usuario.rol);
          console.log("--> ¡Cambiar_clave guardado exitosamente el estado:", req.session.usuario.Cambiar_clave);
          //8. Autenticacion mediante tokens: ↓
          let generarToken = jsonwebtoken.sign({ id: idUsuario, correo: correo, id_rol: idRol }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_TIEMPO_DE_EXPIRACION });
          // 9. Creacion de una cookies JWT: ↓
          let cookieOpcion = {
            expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRACION * 1000), // 24*60*100 es igual a 1 dia
            path: "/",
            httpOnly: true,
          };
          // Muestra la cookie por termila de VSC:↓
          console.log(generarToken);
          res.cookie("JWT", generarToken, cookieOpcion);

          //Definir redireccion segun primer ingreso o rol asignado:
          let rutaDestino = "/usuario"; // Cajero (2) y Bodeguero (3)
          if (Number(cambiarClave) === 1) {
            rutaDestino = "/configuracion"; // Obliga cambio de clave provisional
          } else if (Number(idRol) === 1) {
            rutaDestino = "/admin"; // Panel de Administrador
          }
          return res.status(200).json({
            status: "ok",
            message: "¡Inicio de sesión exitoso!",
            redirect: rutaDestino,
          });
          /*return res.status(200).json({
            status: "Ok",
            message: "¡Inicio de sesión exitoso!",
            redirect: "/admin",
            //token: token,
          });*/
        }
      }
      //4. Si no existe el correo en la base de datos: ↓
      return res.status(404).json({
        success: false,
        message: `error durante login → correo ${correo} no existe. `,
      });
      //8. Cerramos la conexión cuando se termine de usarla: ↓
      //await conexion.end();
    } catch (error) {
      console.error("Error en el servidor:", error);
      return res.status(500).json({
        success: false,
        message: "Error interno en el servidor.",
      });
    }
  }
  //9. Ejecutamos la función principal
  iniciarProceso();
}
export let methods = {
  ingresar,
};
