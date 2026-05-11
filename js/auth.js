(function() {
    const token = localStorage.getItem("token");
    const userData = localStorage.getItem("userData");
    
    const currentPath = window.location.pathname;
    const isLoginPage = currentPath.endsWith("index.html") || currentPath.endsWith("/") || currentPath.endsWith("registro.html");

    if (token && userData && isLoginPage) {
        try {
            const user = JSON.parse(userData);
            const role = user.role || (user.user && user.user.role) || "user";
            const destination = String(role).toLowerCase() === "admin" ? "admin.html" : "perfil.html";
            window.location.replace(destination);
        } catch (e) {
            localStorage.clear();
        }
    }
})();
class InterfaceValidator {
    static validateStringPresence(value, minLength = 1) {
        return typeof value === 'string' && value.trim().length >= minLength;
    }

    static validateEmailFormat(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    }

    static updateValidationState(element, isValid) {
        if (!element) return;
        if (isValid) {
            element.classList.remove("is-invalid");
            element.classList.add("is-valid");
        } else {
            element.classList.remove("is-valid");
            element.classList.add("is-invalid");
        }
    }
}

class NotificationSystem {
    static display(containerId, message, type) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = `<strong>Aviso:</strong> ${message}`;
            container.className = `alert alert-${type} mt-3 d-block`;
            container.classList.remove("d-none");
        }
    }

    static clear(containerId) {
        const container = document.getElementById(containerId);
        if (container) {
            container.innerHTML = "";
            container.className = "d-none";
        }
    }
}

class AuthenticationManager {
    constructor() {
        this.apiEndpoint = "http://localhost:3000/api/auth";
        this.loginForm = document.getElementById("formLogin");
        this.registerForm = document.getElementById("formRegistro");
        this.initializeSystem();
    }

    initializeSystem() {
        this.configureSecurityToggles();
        this.bindEvents();
    }

    configureSecurityToggles() {
        const configurations = [
            { trigger: ".btn-toggle-pass", input: "password" },
            { trigger: ".btn-toggle-confirm-pass", input: "confirmPassword" }
        ];

        configurations.forEach(config => {
            const buttonElement = document.querySelector(config.trigger);
            const inputElement = document.getElementById(config.input);

            if (buttonElement && inputElement) {
                buttonElement.addEventListener("click", () => {
                    const isMasked = inputElement.getAttribute("type") === "password";
                    const iconElement = buttonElement.querySelector("i");
                    inputElement.setAttribute("type", isMasked ? "text" : "password");
                    if (iconElement) {
                        iconElement.classList.toggle("fa-eye", !isMasked);
                        iconElement.classList.toggle("fa-eye-slash", isMasked);
                    }
                });
            }
        });
    }

    bindEvents() {
        if (this.loginForm) {
            this.loginForm.addEventListener("submit", (e) => this.processLogin(e));
        }
        if (this.registerForm) {
            this.registerForm.addEventListener("submit", (e) => this.processRegistration(e));
        }
    }

    async processLogin(event) {
        event.preventDefault();
        NotificationSystem.clear("errorLogin");

        const emailField = document.getElementById("email");
        const passwordField = document.getElementById("password");
        
        let isSubmissionValid = true;

        const emailValid = InterfaceValidator.validateEmailFormat(emailField.value);
        InterfaceValidator.updateValidationState(emailField, emailValid);
        if (!emailValid) isSubmissionValid = false;

        const passwordValid = InterfaceValidator.validateStringPresence(passwordField.value);
        InterfaceValidator.updateValidationState(passwordField, passwordValid);
        if (!passwordValid) isSubmissionValid = false;

        if (!isSubmissionValid) return;

        try {
            const requestData = {
                email: emailField.value.trim(),
                password: passwordField.value
            };

            const networkResponse = await fetch(`${this.apiEndpoint}/login`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(requestData)
            });

            const parsedResponse = await networkResponse.json();

            if (networkResponse.ok) {
                this.handleSuccessfulAuth(parsedResponse);
            } else {
                const errorMessage = parsedResponse.message || "Credenciales de acceso no reconocidas en el sistema.";
                NotificationSystem.display("errorLogin", errorMessage, "danger");
            }
        } catch (exception) {
            NotificationSystem.display("errorLogin", "Interrupción crítica en la comunicación con el servidor.", "warning");
        }
    }

    handleSuccessfulAuth(payload) {
        const sessionToken = payload.token || payload.accessToken || (payload.data && payload.data.token);
        const userEntity = payload.user || payload.data || payload;

        if (sessionToken && userEntity) {
            localStorage.setItem("token", sessionToken);
            localStorage.setItem("userData", JSON.stringify(userEntity));
            
            const accessRole = userEntity.role || (userEntity.user && userEntity.user.role) || "user";
            const routingDestination = accessRole === "admin" ? "admin.html" : "perfil.html";
            
            window.location.replace(routingDestination);
        } else {
            NotificationSystem.display("errorLogin", "Estructura de datos del servidor incompatible.", "danger");
        }
    }

    async processRegistration(event) {
        event.preventDefault();
        NotificationSystem.clear("msgRegistro");

        const nameField = document.getElementById("nombre");
        const emailField = document.getElementById("email");
        const passwordField = document.getElementById("password");
        const confirmField = document.getElementById("confirmPassword");

        let isSubmissionValid = true;

        const nameValid = InterfaceValidator.validateStringPresence(nameField.value, 2);
        InterfaceValidator.updateValidationState(nameField, nameValid);
        if (!nameValid) isSubmissionValid = false;

        const emailValid = InterfaceValidator.validateEmailFormat(emailField.value);
        InterfaceValidator.updateValidationState(emailField, emailValid);
        if (!emailValid) isSubmissionValid = false;

        const passwordValid = InterfaceValidator.validateStringPresence(passwordField.value, 8);
        InterfaceValidator.updateValidationState(passwordField, passwordValid);
        if (!passwordValid) isSubmissionValid = false;

        const confirmValid = passwordField.value === confirmField.value && InterfaceValidator.validateStringPresence(confirmField.value);
        InterfaceValidator.updateValidationState(confirmField, confirmValid);
        if (!confirmValid) isSubmissionValid = false;

        if (!isSubmissionValid) return;

        try {
            const userPayload = {
                full_name: nameField.value.trim(),
                email: emailField.value.trim(),
                password: passwordField.value,
                role: "user"
            };

            const networkResponse = await fetch(`${this.apiEndpoint}/register`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(userPayload)
            });

            if (networkResponse.ok) {
                NotificationSystem.display("msgRegistro", "Identidad digital creada exitosamente. Iniciando redirección...", "success");
                setTimeout(() => {
                    window.location.replace("index.html");
                }, 2500);
            } else {
                const errorData = await networkResponse.json();
                const errorMessage = errorData.message || "Conflictos detectados al procesar el registro.";
                NotificationSystem.display("msgRegistro", errorMessage, "danger");
            }
        } catch (exception) {
            NotificationSystem.display("msgRegistro", "Fallo severo al intentar contactar el servidor.", "warning");
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new AuthenticationManager();
});
class AlertSystem {
    static show(message, type = 'success') {
        const container = document.getElementById('global-notifications');
        if (!container) return;

        const alertId = 'alert-' + Date.now();
        const alertHtml = `
            <div id="${alertId}" class="alert alert-${type} alert-dismissible fade show floating-alert" role="alert">
                <strong>${type === 'success' ? '✅' : '⚠️'}</strong> ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', alertHtml);

        setTimeout(() => {
            const el = document.getElementById(alertId);
            if (el) {
                const bsAlert = new bootstrap.Alert(el);
                bsAlert.close();
            }
        }, 4000);
    }
}