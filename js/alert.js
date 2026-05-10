class AlertSystem {
    static show(message, type = "info") {
        const container = document.getElementById("alert-container");
        if (!container) return;

        const alertDiv = document.createElement("div");
        alertDiv.className = `alert alert-${type} alert-dismissible fade show shadow-sm d-flex align-items-center gap-2`;
        alertDiv.setAttribute("role", "alert");
        alertDiv.style.minWidth = "250px";
        alertDiv.style.marginBottom = "10px";

        let icon = "bi-info-circle-fill";
        if (type === "success") icon = "bi-check-circle-fill";
        if (type === "warning") icon = "bi-exclamation-triangle-fill";
        if (type === "danger") icon = "bi-exclamation-octagon-fill";

        alertDiv.innerHTML = `
            <i class="bi ${icon} fs-5"></i>
            <div>${message}</div>
            <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
        `;

        container.appendChild(alertDiv);

        setTimeout(() => {
            alertDiv.classList.remove("show");
            setTimeout(() => alertDiv.remove(), 150);
        }, 4000);
    }
}