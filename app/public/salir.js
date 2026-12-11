document.getElementById("cerrarSesion")?.addEventListener("click", async function (e) {
  e.preventDefault();
  try {
    await fetch("/api/salir", {
      method: "POST",
      credentials: "include",
    });
  } finally {
    localStorage.removeItem("token");
    localStorage.removeItem("jwt");
    sessionStorage.clear();
    window.location.replace("/");
  }
});
