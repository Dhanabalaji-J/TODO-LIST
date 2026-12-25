const API_BASE_URL = "https://todo-list-r39w.onrender.com/api";

async function readApiResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) return response.json();
    const text = await response.text();
    throw new Error(text || `Unexpected server response (HTTP ${response.status}).`);
}

function showFormMessage(form, message, type = "error") {
    let element = form.querySelector(".form-message");
    if (!element) {
        element = document.createElement("p");
        element.className = "form-message";
        element.setAttribute("role", "status");
        form.appendChild(element);
    }
    element.textContent = message;
    element.dataset.type = type;
}

function setFormLoading(form, loading, label) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;
    const text = button.querySelector("span");
    if (loading) {
        button.dataset.originalLabel = text?.textContent || button.textContent.trim();
        if (text) text.textContent = label;
        else button.textContent = label;
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
    } else {
        if (text && button.dataset.originalLabel) text.textContent = button.dataset.originalLabel;
        button.disabled = false;
        button.removeAttribute("aria-busy");
    }
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        if (!email || !password) return showFormMessage(loginForm, "Enter your email and password.");

        setFormLoading(loginForm, true, "Signing in...");
        showFormMessage(loginForm, "Connecting to your account...", "info");
        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await readApiResponse(response);
            if (!response.ok) throw new Error(data.message || "Login failed.");
            if (!data.token || !data.email || !data.name) throw new Error("The server did not return a complete login session.");

            localStorage.setItem("authToken", data.token);
            localStorage.setItem("userName", data.name);
            localStorage.setItem("userEmail", data.email);
            window.location.assign("dashboard.html");
        } catch (error) {
            console.error("Login failed:", error);
            showFormMessage(loginForm, error instanceof TypeError
                ? "Cannot reach the Todo server. Check your connection and try again."
                : error.message || "Login failed. Please try again.");
        } finally {
            setFormLoading(loginForm, false);
        }
    });
}

const signupForm = document.getElementById("signupForm");
if (signupForm) {
    signupForm.addEventListener("submit", async event => {
        event.preventDefault();
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        if (!name || !email || !password) return showFormMessage(signupForm, "Complete all fields before creating your account.");
        if (!passwordPattern.test(password)) return showFormMessage(signupForm, "Use at least 8 characters with uppercase, lowercase, a number and a symbol.");

        setFormLoading(signupForm, true, "Creating account...");
        showFormMessage(signupForm, "Creating your account...", "info");
        try {
            const response = await fetch(`${API_BASE_URL}/auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify({ name, email, password })
            });
            const data = await readApiResponse(response);
            if (!response.ok) throw new Error(data.message || "Signup failed.");

            showFormMessage(signupForm, "Account created successfully. Redirecting to login...", "success");
            window.setTimeout(() => window.location.assign(`login.html?email=${encodeURIComponent(email)}`), 700);
        } catch (error) {
            console.error("Signup failed:", error);
            showFormMessage(signupForm, error instanceof TypeError
                ? "Cannot reach the Todo server. Check your connection and try again."
                : error.message || "Signup failed. Please try again.");
        } finally {
            setFormLoading(signupForm, false);
        }
    });
}

const loginEmail = document.getElementById("email");
const queryEmail = new URLSearchParams(window.location.search).get("email");
if (loginEmail && queryEmail) loginEmail.value = queryEmail;
