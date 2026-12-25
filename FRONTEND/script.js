const API_BASE_URL = "https://todo-list-r39w.onrender.com/api";

async function readApiResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        return response.json();
    }
    const text = await response.text();
    throw new Error(text || `The server returned an unexpected response (HTTP ${response.status}).`);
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
    if (loading) {
        button.dataset.originalLabel = button.querySelector("span")?.textContent || button.textContent.trim();
        if (button.querySelector("span")) button.querySelector("span").textContent = label;
        else button.textContent = label;
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
    } else {
        const text = button.dataset.originalLabel;
        if (text && button.querySelector("span")) button.querySelector("span").textContent = text;
        else if (text) button.textContent = text;
        button.disabled = false;
        button.removeAttribute("aria-busy");
    }
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        if (!email || !password) {
            showFormMessage(loginForm, "Enter your email and password.");
            return;
        }

        setFormLoading(loginForm, true, "Signing in...");
        showFormMessage(loginForm, "Connecting securely to your account...", "info");

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify({ email, password })
            });
            const data = await readApiResponse(response);
            if (!response.ok) throw new Error(data.message || "Login failed. Please check your details.");

            if (!data.name || !data.email) {
                throw new Error("The server response is incomplete. Please contact support.");
            }

            localStorage.setItem("userName", data.name);
            localStorage.setItem("userEmail", data.email);
            window.location.assign("dashboard.html");
        } catch (error) {
            console.error("Login failed:", error);
            const message = error instanceof TypeError
                ? "Cannot reach the Todo server. Please try again in a moment."
                : error.message || "Login failed. Please try again.";
            showFormMessage(loginForm, message);
        } finally {
            setFormLoading(loginForm, false);
        }
    });
}

const signupForm = document.getElementById("signupForm");
if (signupForm) {
    signupForm.addEventListener("submit", async (event) => {
        event.preventDefault();
        const name = document.getElementById("name").value.trim();
        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        const passwordPattern = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

        if (!name || !email || !password) {
            showFormMessage(signupForm, "Complete all fields before creating your account.");
            return;
        }
        if (!passwordPattern.test(password)) {
            showFormMessage(signupForm, "Use at least 8 characters with uppercase, lowercase, a number and a symbol.");
            return;
        }

        setFormLoading(signupForm, true, "Creating account...");
        showFormMessage(signupForm, "Creating your Todo Master account...", "info");

        try {
            const response = await fetch(`${API_BASE_URL}/auth/signup`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "Accept": "application/json" },
                body: JSON.stringify({ name, email, password })
            });
            const data = await readApiResponse(response);
            if (!response.ok) throw new Error(data.message || "Signup failed. Please try again.");

            showFormMessage(signupForm, "Your account is ready. Redirecting to login...", "success");
            window.setTimeout(() => {
                window.location.assign(`login.html?email=${encodeURIComponent(email)}`);
            }, 700);
        } catch (error) {
            console.error("Signup failed:", error);
            const message = error instanceof TypeError
                ? "Cannot reach the Todo server. Please try again in a moment."
                : error.message || "Signup failed. Please try again.";
            showFormMessage(signupForm, message);
        } finally {
            setFormLoading(signupForm, false);
        }
    });
}

const loginEmail = document.getElementById("email");
if (loginEmail && new URLSearchParams(window.location.search).has("email")) {
    loginEmail.value = new URLSearchParams(window.location.search).get("email") || "";
}
