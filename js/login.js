const URL_API_LOGIN = "http://localhost:3000/api/login";
const formLogin = document.querySelector("#formLogin");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");

document.addEventListener("DOMContentLoaded", () => {
    if (localStorage.getItem("usuarioLogueado")) {
        redireccionarSegunRol();
    }
});

formLogin.addEventListener("submit", async (e) => {
    e.preventDefault();
    
    limpiarErrores();
    let esValido = true;

    if (emailInput.value.trim() === "") {
        emailInput.classList.add("is-invalid");
        esValido = false;
    }

    if (passwordInput.value.trim() === "") {
        passwordInput.classList.add("is-invalid");
        esValido = false;
    }

    if (!esValido) return;

    const credenciales = {
        email: emailInput.value.trim().toLowerCase(),
        password: passwordInput.value.trim()
    };

    try {
        const respuesta = await fetch(URL_API_LOGIN, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(credenciales)
        });

        if (respuesta.ok) {
            const datosSesion = await respuesta.json();
            
            localStorage.setItem("usuarioLogueado", JSON.stringify(datosSesion.usuario));
            localStorage.setItem("token", datosSesion.token);
            
            redireccionarSegunRol();
        } else {
            emailInput.classList.add("is-invalid");
            passwordInput.classList.add("is-invalid");
            
            const errorMsg = document.querySelector("#errorLogin");
            if (errorMsg) {
                errorMsg.textContent = "Credenciales incorrectas. Inténtalo de nuevo.";
                errorMsg.classList.remove("d-none");
            }
        }
    } catch (error) {
        console.error(error);
    }
});

function limpiarErrores() {
    emailInput.classList.remove("is-invalid");
    passwordInput.classList.remove("is-invalid");
    const errorMsg = document.querySelector("#errorLogin");
    if (errorMsg) {
        errorMsg.classList.add("d-none");
    }
}

function redireccionarSegunRol() {
    const usuario = JSON.parse(localStorage.getItem("usuarioLogueado"));
    if (usuario.rol === "admin") {
        window.location.href = "admin.html";
    } else {
        window.location.href = "perfil.html";
    }
}