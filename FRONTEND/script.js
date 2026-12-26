const API_BASE_URL = "https://todo-list-r39w.onrender.com/api";
// Render's free web services can take a while to wake from an idle state.
// Keep the request alive long enough for the backend to start and connect to MongoDB.
const REQUEST_TIMEOUT_MS = 60000;

async function readApiResponse(response) {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) return response.json();
    const responseText = await response.text();
    throw new Error(responseText || `Unexpected server response (HTTP ${response.status}).`);
}

async function sendApiRequest(path, payload) {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(`${API_BASE_URL}${path}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        const data = await readApiResponse(response);
        if (!response.ok) {
            throw new Error(data.message || `Request failed (HTTP ${response.status}).`);
        }
        return data;
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("The Todo server is still starting or responding slowly. Please wait a little and try again. If this continues, check the Render service logs.");
        }
        if (error instanceof TypeError) {
            throw new Error("Cannot connect to the Todo server. It may be waking up; please try again shortly.");
        }
        throw error;
    } finally {
        window.clearTimeout(timeoutId);
    }
}

function showFormMessage(form, message, type = "error") {
    let element = form.querySelector(".form-message");
    if (!element) {
        element = document.createElement("p");
        element.className = "form-message";
        element.setAttribute("aria-live", "polite");
        form.appendChild(element);
    }
    element.setAttribute("role", type === "error" ? "alert" : "status");
    element.textContent = message;
    element.dataset.type = type;
}

function setFormLoading(form, loading, label) {
    const button = form.querySelector('button[type="submit"]');
    if (!button) return;

    const text = button.querySelector("span");
    if (loading) {
        if (!button.dataset.originalLabel) {
            button.dataset.originalLabel = text?.textContent || button.textContent.trim();
        }
        if (text) text.textContent = label;
        else button.textContent = label;
        button.disabled = true;
        button.setAttribute("aria-busy", "true");
    } else {
        if (text && button.dataset.originalLabel) {
            text.textContent = button.dataset.originalLabel;
        }
        button.disabled = false;
        button.removeAttribute("aria-busy");
    }
}

const loginForm = document.getElementById("loginForm");
if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (loginForm.dataset.submitting === "true") return;

        const email = document.getElementById("email").value.trim().toLowerCase();
        const password = document.getElementById("password").value;
        if (!email || !password) {
            showFormMessage(loginForm, "Enter your email and password.");
            return;
        }

        loginForm.dataset.submitting = "true";
        setFormLoading(loginForm, true, "Signing you in...");
        showFormMessage(loginForm, "Checking your details securely...", "info");

        try {
            const data = await sendApiRequest("/auth/login", { email, password });
            if (!data.token || !data.email || !data.name) {
                throw new Error("The server did not return a complete login session. Please try again.");
            }

            localStorage.setItem("authToken", data.token);
            localStorage.setItem("userName", data.name);
            localStorage.setItem("userEmail", data.email);

            showFormMessage(loginForm, "Login successful! Opening your dashboard...", "success");
            const buttonText = loginForm.querySelector(".primary-button span");
            if (buttonText) buttonText.textContent = "Opening dashboard...";
            window.location.assign("dashboard.html");
        } catch (error) {
            console.error("Login failed:", error);
            showFormMessage(loginForm, error.message || "Login failed. Please try again.");
            setFormLoading(loginForm, false);
            delete loginForm.dataset.submitting;
        }
    });
}

const signupForm = document.getElementById("signupForm");
if (signupForm) {
    signupForm.addEventListener("submit", async event => {
        event.preventDefault();
        if (signupForm.dataset.submitting === "true") return;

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

        signupForm.dataset.submitting = "true";
        setFormLoading(signupForm, true, "Creating your account...");
        showFormMessage(signupForm, "Step 1 of 2: Sending your details securely...", "info");

        try {
            const data = await sendApiRequest("/auth/signup", { name, email, password });
            showFormMessage(signupForm, "Step 2 of 2: Account created successfully! Redirecting you to login...", "success");

            const buttonText = signupForm.querySelector(".primary-button span");
            if (buttonText) buttonText.textContent = "Account created ✓";

            window.setTimeout(() => {
                showFormMessage(signupForm, "Taking you to the login page now...", "success");
                window.location.assign(`login.html?email=${encodeURIComponent(email)}`);
            }, 1600);
        } catch (error) {
            console.error("Signup failed:", error);
            showFormMessage(signupForm, error.message || "Signup failed. Please try again.");
            setFormLoading(signupForm, false);
            delete signupForm.dataset.submitting;
        }
    });
}

const loginEmail = document.getElementById("email");
const queryEmail = new URLSearchParams(window.location.search).get("email");
if (loginEmail && queryEmail) loginEmail.value = queryEmail;
