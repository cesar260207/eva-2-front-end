window.addEventListener('pageshow', function (event) {
    if (event.persisted || (window.performance && window.performance.navigation.type === 2)) {
        window.location.reload();
    }
});
class ProfileSecurityGuard {
    static validateSession() {
        const sessionToken = localStorage.getItem("token");
        const rawUserData = localStorage.getItem("userData") || localStorage.getItem("user");

        if (!sessionToken || !rawUserData) {
            this.rejectAccess();
            return null;
        }

        try {
            return JSON.parse(rawUserData);
        } catch (exception) {
            this.rejectAccess();
            return null;
        }
    }

    static rejectAccess() {
        localStorage.clear();
        window.location.replace("index.html");
    }
}

class UserProfileManager {
    constructor() {
        this.activeUser = ProfileSecurityGuard.validateSession();
        if (!this.activeUser) return;

        this.sessionToken = localStorage.getItem("token");
        this.userId = this.activeUser.id || (this.activeUser.user && this.activeUser.user.id);
        this.apiEndpoint = `http://localhost:3000/api/users/${this.userId}`;

        this.initializeInterface();
        this.bindActionEvents();
    }

    initializeInterface() {
        const adminAccessLink = document.getElementById("adminLink");
        const effectiveRole = this.activeUser.role || (this.activeUser.user && this.activeUser.user.role);
        
        if (String(effectiveRole).toLowerCase() === "admin" && adminAccessLink) {
            adminAccessLink.classList.remove("d-none");
        }

        this.syncInterfaceData();
    }

    syncInterfaceData() {
        const identityName = this.activeUser.full_name || (this.activeUser.user && this.activeUser.user.full_name);
        const identityEmail = this.activeUser.email || (this.activeUser.user && this.activeUser.user.email);
        const identityRole = this.activeUser.role || (this.activeUser.user && this.activeUser.user.role);
        const identityBirth = this.activeUser.birth_date || (this.activeUser.user && this.activeUser.user.birth_date);
        
        const metadataObj = this.activeUser.metadata || (this.activeUser.user && this.activeUser.user.metadata) || {};
        
        let identitySport = "";
        if (metadataObj.sports && Array.isArray(metadataObj.sports) && metadataObj.sports.length > 0) {
            identitySport = metadataObj.sports[0].name || "";
        } else if (metadataObj.favoriteSport) {
            identitySport = metadataObj.favoriteSport;
        }

        const identityBio = metadataObj.bio || "";

        const textBindings = {
            "resumenNombre": identityName,
            "resumenEmail": identityEmail,
            "resumenFechaNac": identityBirth || "No especificada",
            "profileCardName": identityName,
            "profileCardRole": identityRole
        };

        const inputBindings = {
            "perfilNombre": identityName,
            "perfilEmail": identityEmail,
            "perfilFechaNac": identityBirth,
            "perfilDeporte": identitySport,
            "perfilMetadata": identityBio
        };

        for (const [domId, textVal] of Object.entries(textBindings)) {
            const element = document.getElementById(domId);
            if (element) element.textContent = textVal || "";
        }

        for (const [domId, inputVal] of Object.entries(inputBindings)) {
            const element = document.getElementById(domId);
            if (element) element.value = inputVal || "";
        }
    }

    bindActionEvents() {
        const toggleEditBtn = document.getElementById("btnEditarPerfil");
        if (toggleEditBtn) {
            toggleEditBtn.addEventListener("click", () => this.toggleEditMode());
        }

        const infoForm = document.getElementById("formInfoPersonal");
        if (infoForm) {
            infoForm.addEventListener("submit", (e) => this.handleIdentityUpdate(e));
        }

        const securityForm = document.getElementById("formPassword");
        if (securityForm) {
            securityForm.addEventListener("submit", (e) => this.handleSecurityUpdate(e));
        }

        let logoutBtn = document.getElementById("btnCerrarSesion");
        if (!logoutBtn) {
            logoutBtn = Array.from(document.querySelectorAll("a, button")).find(el => 
                el.textContent.toLowerCase().includes("cerrar") || 
                el.querySelector(".fa-sign-out-alt") || 
                el.getAttribute("onclick")?.includes("logout")
            );
        }

        if (logoutBtn) {
            logoutBtn.removeAttribute("onclick");
            logoutBtn.addEventListener("click", (e) => {
                e.preventDefault();
                ProfileSecurityGuard.rejectAccess();
            });
        }
    }

    toggleEditMode() {
        const editableFields = document.querySelectorAll("#formInfoPersonal input:not(#perfilEmail), #formInfoPersonal textarea");
        const actionControls = document.querySelector("#formInfoPersonal .text-end");

        editableFields.forEach(field => {
            field.readOnly = !field.readOnly;
            field.classList.toggle("bg-light");
        });

        if (actionControls) {
            actionControls.classList.toggle("d-none");
        }
    }

    async handleIdentityUpdate(event) {
        event.preventDefault();
        const nameInput = document.getElementById("perfilNombre");
        const birthInput = document.getElementById("perfilFechaNac");
        const sportInput = document.getElementById("perfilDeporte");
        const bioInput = document.getElementById("perfilMetadata");

        if (!nameInput) return;

        const nuevoNombre = nameInput.value.trim();
        const nuevaFecha = birthInput ? birthInput.value : null;
        const nuevoDeporte = sportInput ? sportInput.value.trim() : "";
        const nuevaBio = bioInput ? bioInput.value.trim() : "";

        const sportsArray = nuevoDeporte ? [{ name: nuevoDeporte, frequency_per_week: 1 }] : [];
        const payloadMetadata = {
            sports: sportsArray,
            bio: nuevaBio,
            favoriteSport: nuevoDeporte
        };

        const updatePayload = {
            full_name: nuevoNombre,
            birth_date: nuevaFecha || null,
            metadata: payloadMetadata
        };

        try {
            const updateSignal = await fetch(this.apiEndpoint, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json", 
                    "Authorization": `Bearer ${this.sessionToken}` 
                },
                body: JSON.stringify(updatePayload)
            });

            if (updateSignal.ok) {
                const responseData = await updateSignal.json();
                const updatedUser = responseData.data || responseData.user || responseData;

                if (this.activeUser.user) {
                    delete this.activeUser.full_name;
                    delete this.activeUser.birth_date;
                    delete this.activeUser.metadata;
                    this.activeUser.user = updatedUser;
                } else {
                    this.activeUser = updatedUser;
                }

                localStorage.setItem("userData", JSON.stringify(this.activeUser));
                
                if (localStorage.getItem("user")) {
                    localStorage.setItem("user", JSON.stringify(this.activeUser));
                }

                this.syncInterfaceData();
                this.toggleEditMode();
                this.dispatchSuccessNotification("msgExitoPerfil", "Tu perfil se ha actualizado correctamente.");
            } else {
                this.dispatchErrorNotification("msgExitoPerfil", "No se pudo actualizar el perfil.");
            }
        } catch (networkError) {
            console.error(networkError);
            this.dispatchErrorNotification("msgExitoPerfil", "Error de conexión con el servidor.");
        }
    }

    async handleSecurityUpdate(event) {
        event.preventDefault();
        const mainSecret = document.getElementById("passNueva");
        const confirmSecret = document.getElementById("passConfirm");

        if (!mainSecret || !confirmSecret) return;

        if (mainSecret.value.length < 8) {
            this.dispatchErrorNotification("msgExitoPerfil", "La contraseña debe tener al menos 8 caracteres.");
            return;
        }

        if (mainSecret.value !== confirmSecret.value) {
            this.dispatchErrorNotification("msgExitoPerfil", "Las contraseñas no coinciden.");
            return;
        }

        try {
            const securitySignal = await fetch(this.apiEndpoint, {
                method: "PUT",
                headers: { 
                    "Content-Type": "application/json", 
                    "Authorization": `Bearer ${this.sessionToken}` 
                },
                body: JSON.stringify({ password: mainSecret.value })
            });

            if (securitySignal.ok) {
                document.getElementById("formPassword").reset();
                this.dispatchSuccessNotification("msgExitoPerfil", "Contraseña actualizada correctamente.");
            } else {
                this.dispatchErrorNotification("msgExitoPerfil", "Error al actualizar la contraseña.");
            }
        } catch (cryptoError) {
            console.error(cryptoError);
            this.dispatchErrorNotification("msgExitoPerfil", "Error de red al cambiar contraseña.");
        }
    }

    dispatchSuccessNotification(elementId, message) {
        const notifyElement = document.getElementById(elementId);
        if (notifyElement) {
            const titleElement = notifyElement.querySelector("#msgTitulo");
            const textSpan = notifyElement.querySelector("#msgTexto");
            const iconElement = notifyElement.querySelector(".bi");
            
            if (titleElement) titleElement.textContent = "¡Operación Exitosa!";
            if (textSpan) textSpan.textContent = message;
            
            notifyElement.style.backgroundColor = "#d1e7dd";
            notifyElement.style.color = "#0f5132";
            notifyElement.style.border = "1px solid #badbcc";
            if (titleElement) titleElement.style.color = "#0f5132";
            if (textSpan) textSpan.style.color = "#0f5132";
            
            if (iconElement) {
                iconElement.className = "bi bi-check-circle-fill fs-4";
                iconElement.style.color = "#0f5132";
            }

            notifyElement.style.display = "block";
            
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            setTimeout(() => {
                notifyElement.style.display = "none";
            }, 4000);
        }
    }

    dispatchErrorNotification(elementId, message) {
        const notifyElement = document.getElementById(elementId);
        if (notifyElement) {
            const titleElement = notifyElement.querySelector("#msgTitulo");
            const textSpan = notifyElement.querySelector("#msgTexto");
            const iconElement = notifyElement.querySelector(".bi");

            if (titleElement) titleElement.textContent = "Hubo un problema";
            if (textSpan) textSpan.textContent = message;
            
            notifyElement.style.backgroundColor = "#f8d7da";
            notifyElement.style.color = "#842029";
            notifyElement.style.border = "1px solid #f5c2c7";
            if (titleElement) titleElement.style.color = "#842029";
            if (textSpan) textSpan.style.color = "#842029";
            
            if (iconElement) {
                iconElement.className = "bi bi-exclamation-triangle-fill fs-4";
                iconElement.style.color = "#842029";
            }

            notifyElement.style.display = "block";
            
            window.scrollTo({ top: 0, behavior: 'smooth' });
            
            setTimeout(() => {
                notifyElement.style.display = "none";
            }, 4000);
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new UserProfileManager();
});