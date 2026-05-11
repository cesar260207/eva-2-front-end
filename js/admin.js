window.addEventListener('pageshow', function (event) {
    if (event.persisted || (window.performance && window.performance.navigation.type === 2)) {
        window.location.reload();
    }
});

class AlertSystem {
    static show(message, type = "success") {
        let alertContainer = document.getElementById("alert-container");
        if (!alertContainer) {
            alertContainer = document.createElement("div");
            alertContainer.id = "alert-container";
            alertContainer.style.position = "fixed";
            alertContainer.style.top = "20px";
            alertContainer.style.right = "20px";
            alertContainer.style.zIndex = "1050";
            document.body.appendChild(alertContainer);
        }

        const alertDiv = document.createElement("div");
        alertDiv.className = `alert alert-${type} alert-dismissible fade show shadow-lg`;
        alertDiv.role = "alert";
        alertDiv.innerHTML = `
            <div>${message}</div>
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        `;

        alertContainer.appendChild(alertDiv);

        setTimeout(() => {
            alertDiv.classList.remove("show");
            setTimeout(() => alertDiv.remove(), 150);
        }, 3000);
    }
}

class SessionGuard {
    static verify() {
        const token = localStorage.getItem("token");
        const userData = localStorage.getItem("userData");

        if (!token || !userData) {
            this.abort();
            return null;
        }

        try {
            const user = JSON.parse(userData);
            const role = user.role || (user.user && user.user.role);
            if (String(role).toLowerCase() !== "admin") {
                this.abort();
                return null;
            }
            return user;
        } catch (e) {
            this.abort();
            return null;
        }
    }

    static abort() {
        localStorage.clear();
        window.location.replace("index.html");
    }
}

class AdminController {
    constructor() {
        this.user = SessionGuard.verify();
        if (!this.user) return;

        this.apiUrl = "http://localhost:3000/api/users";
        this.token = localStorage.getItem("token");
        this.editingUserId = null;

        this.cacheDOM();
        this.init();
    }

    cacheDOM() {
        this.tableBody = document.querySelector("#tablaUsuarios tbody");
        this.formSection = document.getElementById("seccionFormulario");
        this.mainForm = document.getElementById("formUsuario");
        this.formTitle = document.getElementById("tituloFormulario");
        this.createBtn = document.getElementById("btnNuevoUsuario");
        this.cancelBtn = document.getElementById("btnCancelarForm");
        
        this.displayNames = [
            document.getElementById("sidebarNombre"),
            document.getElementById("navNombre")
        ];
        this.displayEmail = document.getElementById("navEmail");
    }

    init() {
        this.renderProfile();
        this.attachEvents();
        this.loadUsers();
    }

    renderProfile() {
        const name = this.user.full_name || (this.user.user && this.user.user.full_name);
        const email = this.user.email || (this.user.user && this.user.user.email);
        this.displayNames.forEach(el => { if (el) el.textContent = name; });
        if (this.displayEmail) this.displayEmail.textContent = email;
    }

    attachEvents() {
        if (this.createBtn) this.createBtn.addEventListener("click", () => this.showForm());
        if (this.cancelBtn) this.cancelBtn.addEventListener("click", () => this.hideForm());
        if (this.mainForm) this.mainForm.addEventListener("submit", (e) => this.handleSubmit(e));
    }

    showForm(data = null) {
        this.editingUserId = data ? data.id : null;
        if (this.formTitle) this.formTitle.textContent = data ? "Actualizar Usuario" : "Registrar Nuevo Usuario";
        if (this.mainForm) {
            this.mainForm.reset();
            if (data) {
                document.getElementById("nombre").value = data.full_name || "";
                document.getElementById("email").value = data.email || "";
                document.getElementById("rol").value = data.role || "user";
            }
        }
        if (this.formSection) this.formSection.style.display = "block";
    }

    hideForm() {
        if (this.formSection) this.formSection.style.display = "none";
        this.editingUserId = null;
    }

    async loadUsers() {
        try {
            const response = await fetch(this.apiUrl, {
                headers: { "Authorization": `Bearer ${this.token}` }
            });
            if (response.ok) {
                const data = await response.json();
                const users = Array.isArray(data) ? data : (data.data || data.users || []);
                this.renderTable(users);
            }
        } catch (err) {
            console.error(err);
            AlertSystem.show("Error al cargar la lista de usuarios", "danger");
        }
    }

    renderTable(users) {
        if (!this.tableBody) return;
        this.tableBody.innerHTML = "";

        users.forEach(u => {
            const row = document.createElement("tr");
            const id = u.id || u._id;
            const name = u.full_name || u.nombre || "N/A";
            const date = u.created_at ? new Date(u.created_at).toLocaleDateString() : "---";
            
            const role = String(u.role).toLowerCase();
            let roleClass = "badge bg-success"; 
            if (role === "coach") roleClass = "badge bg-primary";
            if (role === "admin") roleClass = "badge bg-danger";

            row.innerHTML = `
                <td class="fw-bold">#${id}</td>
                <td>${name}</td>
                <td>${u.email}</td>
                <td><span class="${roleClass}">${u.role}</span></td>
                <td>${date}</td>
                <td>
                    <div class="d-flex gap-2">
                        <button class="btn btn-sm btn-info edit-btn" data-user='${JSON.stringify(u)}'>Editar</button>
                        <button class="btn btn-sm btn-danger delete-btn" data-id="${id}">Borrar</button>
                    </div>
                </td>
            `;
            this.tableBody.appendChild(row);
        });
        this.bindTableActions();
    }

    bindTableActions() {
        document.querySelectorAll(".edit-btn").forEach(btn => {
            btn.addEventListener("click", (e) => {
                const data = JSON.parse(e.currentTarget.getAttribute("data-user"));
                this.showForm(data);
            });
        });
        document.querySelectorAll(".delete-btn").forEach(btn => {
            btn.addEventListener("click", (e) => this.deleteUser(e.currentTarget.getAttribute("data-id")));
        });
    }

    async handleSubmit(e) {
        e.preventDefault();
        
        const pass = document.getElementById("password").value;
        
        if (!this.editingUserId && !pass) {
            AlertSystem.show("La contraseña es obligatoria para nuevos usuarios.", "warning");
            return;
        }

        const payload = {
            full_name: document.getElementById("nombre").value,
            email: document.getElementById("email").value,
            role: document.getElementById("rol").value
        };
        
        if (pass) payload.password = pass;

        const url = this.editingUserId ? `${this.apiUrl}/${this.editingUserId}` : this.apiUrl;
        const method = this.editingUserId ? "PUT" : "POST";

        try {
            const res = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json", "Authorization": `Bearer ${this.token}` },
                body: JSON.stringify(payload)
            });
            if (res.ok) { 
                this.hideForm(); 
                
                AlertSystem.show(this.editingUserId ? "¡Usuario actualizado con éxito!" : "¡Usuario creado con éxito!", "success");
                
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                AlertSystem.show("Error al guardar los cambios", "danger");
            }
        } catch (err) {
            console.error(err);
            AlertSystem.show("Error de conexión con el servidor", "danger");
        }
    }

    async deleteUser(id) {
        if (!confirm("¿Estás seguro de que deseas eliminar este usuario?")) {
            return;
        }

        try {
            const res = await fetch(`${this.apiUrl}/${id}`, {
                method: "DELETE",
                headers: { "Authorization": `Bearer ${this.token}` }
            });
            if (res.ok) {
                AlertSystem.show("¡Usuario eliminado exitosamente!", "success");
                
                setTimeout(() => {
                    window.location.reload();
                }, 1500);
            } else {
                AlertSystem.show("No se pudo eliminar el usuario", "danger");
            }
        } catch (err) {
            console.error(err);
            AlertSystem.show("Error de conexión al eliminar", "danger");
        }
    }
}

document.addEventListener("DOMContentLoaded", () => {
    new AdminController();
});