// 1. Al cargar la página: TRAER el correo registrado (GET)
document.addEventListener("DOMContentLoaded", async () => {
  try {
    let res = await fetch("/api/perfilUsuario"); // Petición GET
    let dato = await res.json();
    if (dato.ok && dato.usuario) {
      document.getElementById("correo").value = dato.usuario.Correo;
    }
  } catch (error) {
    console.error("Error al cargar el correo:", error);
  }
});
// 2. Al enviar el formulario: GUARDAR el nuevo correo (PATCH)
document.getElementById("cambioDeCorreo").addEventListener("submit", async (e) => {
  e.preventDefault();
  let res2 = await fetch("/api/actualizarCorreo", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      correoNuevo: e.target.querySelector("[id=correoNuevo]").value.trim().toLowerCase(),
      contrasenaActual: e.target.querySelector("[id=contrasenaActual]").value,
    }),
  });
  let resultado = await res2.json();
  if (resultado.status === "ok") {
    alert(resultado.message);
    if (resultado.redirect) {
      window.location.href = resultado.redirect;
    }
  } else {
    // Aquí muestras la alerta cuanto es true: ↓
    alert(resultado.message); // Esto abrirá una alerta de diálogo
    //setingresar(resultado.message); // Esto abrirá una alerta de diálogo
    //alert(resultado.message || resultado.error);
  }
});
// 3. Al enviar el formulario: GUARDAR la nueva contraseña (PATCH)
document.getElementById("cambioContrasena").addEventListener("submit", async (e) => {
  e.preventDefault();
  let res2 = await fetch("/api/actualizarContrasena", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      passwordActual: e.target.querySelector("[id=passwordActual]").value,
      passwordNueva: e.target.querySelector("[id=passwordNueva]").value,
      contrasenaConfirmar: e.target.querySelector("[id=contrasenaConfirmar]").value,
    }),
  });
  let resultado = await res2.json();
  if (resultado.status === "ok") {
    alert(resultado.message);
    if (resultado.redirect) {
      window.location.href = resultado.redirect;
    }
  } else {
    // Aquí muestras la alerta cuanto es true: ↓
    //alert(resultado.message); // Esto abrirá una alerta de diálogo
    //setingresar(resultado.message); // Esto abrirá una alerta de diálogo
    alert(resultado.message || resultado.error);
  }
});
