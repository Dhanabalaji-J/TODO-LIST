(() => {
    const API_BASE_URL = "https://todo-list-r39w.onrender.com/api";
    const token = localStorage.getItem("authToken");
    const userName = localStorage.getItem("userName") || "there";

    if (!token) {
        window.location.replace("login.html");
        return;
    }

    const $ = id => document.getElementById(id);
    const taskInput = $("taskInput");
    const deadlineInput = $("deadlineInput");
    const addBtn = $("addBtn");
    const taskList = $("taskList");
    const searchInput = $("searchInput");
    const filterButtons = [...document.querySelectorAll(".filter-btn")];
    let todos = [];
    let activeFilter = "All";

    const currentDate = $("currentDate");
    if (currentDate) {
        currentDate.innerHTML = '<i class="fa-regular fa-calendar"></i> ' +
            new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
    }

    const title = $("dashboardTitle");
    if (title) {
        const hour = new Date().getHours();
        const greeting = hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening";
        title.textContent = `${greeting}, ${userName}`;
    }

    $("logoutBtn")?.addEventListener("click", () => {
        localStorage.removeItem("authToken");
        localStorage.removeItem("userEmail");
        localStorage.removeItem("userName");
        window.location.replace("index.html");
    });

    function showMessage(message, type = "error") {
        let node = $("dashboardMessage");
        if (!node) {
            node = document.createElement("p");
            node.id = "dashboardMessage";
            node.setAttribute("role", "status");
            taskList?.parentElement?.insertBefore(node, taskList);
        }
        if (node) {
            node.textContent = message;
            node.dataset.type = type;
        }
    }

    async function apiRequest(path, options = {}) {
        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`,
                ...(options.headers || {})
            }
        });
        const contentType = response.headers.get("content-type") || "";
        const data = contentType.includes("application/json") ? await response.json() : null;
        if (response.status === 401) {
            localStorage.removeItem("authToken");
            localStorage.removeItem("userEmail");
            localStorage.removeItem("userName");
            window.location.replace("login.html");
            throw new Error("Your session expired. Please log in again.");
        }
        if (!response.ok) throw new Error(data?.message || `Request failed (HTTP ${response.status}).`);
        return data;
    }

    function updateStats() {
        const completed = todos.filter(todo => todo.completed).length;
        if ($("totalTasks")) $("totalTasks").textContent = todos.length;
        if ($("taskCountLabel")) $("taskCountLabel").textContent = `${todos.length} ${todos.length === 1 ? "task" : "tasks"}`;
        if ($("completedTasks")) $("completedTasks").textContent = completed;
        if ($("pendingTasks")) $("pendingTasks").textContent = todos.length - completed;
        const percentage = todos.length ? Math.round((completed / todos.length) * 100) : 0;
        if ($("progressText")) $("progressText").textContent = `${percentage}%`;
        if ($("progressFill")) $("progressFill").style.width = `${percentage}%`;
        const today = new Date().toDateString();
        const dueToday = todos.filter(todo => todo.deadline && new Date(todo.deadline).toDateString() === today).length;
        if ($("dueTodayCount")) $("dueTodayCount").textContent = `Due today: ${dueToday} ${dueToday === 1 ? "task" : "tasks"}`;
    }

    function createTaskElement(todo) {
        const item = document.createElement("div");
        item.className = "task";
        item.dataset.id = todo._id;
        const content = document.createElement("div");
        content.className = "task-content";
        const textWrap = document.createElement("div");
        const text = document.createElement("div");
        text.className = "task-text";
        text.textContent = todo.task;
        if (todo.completed) text.classList.add("completed");
        const deadline = document.createElement("small");
        deadline.className = "deadline";
        deadline.textContent = todo.deadline
            ? `📅 Due: ${new Date(todo.deadline).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`
            : "No deadline set";
        textWrap.append(text, deadline);
        content.appendChild(textWrap);

        const buttons = document.createElement("div");
        buttons.className = "task-buttons";
        const completeBtn = document.createElement("button");
        completeBtn.className = todo.completed ? "undo-btn" : "done-btn";
        completeBtn.textContent = todo.completed ? "Undo" : "Mark as Done";
        completeBtn.type = "button";
        const editBtn = document.createElement("button");
        editBtn.className = "edit-btn";
        editBtn.textContent = "Edit";
        editBtn.type = "button";
        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "Delete";
        deleteBtn.type = "button";
        buttons.append(completeBtn, editBtn, deleteBtn);
        item.append(content, buttons);
        return item;
    }

    function renderTodos() {
        if (!taskList) return;
        taskList.replaceChildren();
        const searchTerm = (searchInput?.value || "").trim().toLowerCase();
        const filtered = todos.filter(todo => {
            const matchesSearch = todo.task.toLowerCase().includes(searchTerm);
            const matchesFilter = activeFilter === "All" ||
                (activeFilter === "Completed" && todo.completed) ||
                (activeFilter === "Pending" && !todo.completed);
            return matchesSearch && matchesFilter;
        });
        if (!filtered.length) {
            const empty = document.createElement("p");
            empty.id = "emptyMessage";
            empty.className = "empty-message";
            empty.textContent = todos.length ? "No tasks match this view." : "No tasks yet. Add your first task above.";
            taskList.appendChild(empty);
        } else {
            filtered.forEach(todo => taskList.appendChild(createTaskElement(todo)));
        }
        updateStats();
    }

    async function loadTodos() {
        try {
            todos = await apiRequest("/todo/");
            if (!Array.isArray(todos)) throw new Error("The server returned an invalid task list.");
            renderTodos();
        } catch (error) {
            console.error("Load tasks failed:", error);
            showMessage(`Could not load tasks: ${error.message}`);
        }
    }

    async function addTask() {
        const task = taskInput.value.trim();
        const deadline = deadlineInput?.value || "";
        if (!task) {
            showMessage("Please enter a task before adding it.");
            taskInput.focus();
            return;
        }
        addBtn.disabled = true;
        try {
            const result = await apiRequest("/todo/add", {
                method: "POST",
                body: JSON.stringify({ task, deadline: deadline || null })
            });
            todos.unshift(result.todo);
            taskInput.value = "";
            if (deadlineInput) deadlineInput.value = "";
            showMessage("Task added successfully.", "success");
            renderTodos();
        } catch (error) {
            console.error("Add task failed:", error);
            showMessage(error.message);
        } finally {
            addBtn.disabled = false;
        }
    }

    addBtn?.addEventListener("click", addTask);
    taskInput?.addEventListener("keydown", event => {
        if (event.key === "Enter") addTask();
    });
    searchInput?.addEventListener("input", renderTodos);
    filterButtons.forEach(button => button.addEventListener("click", () => {
        filterButtons.forEach(item => item.classList.remove("active"));
        button.classList.add("active");
        activeFilter = button.textContent.trim();
        renderTodos();
    }));

    taskList?.addEventListener("click", async event => {
        const button = event.target.closest("button");
        const item = button?.closest(".task");
        if (!button || !item) return;
        const todo = todos.find(entry => entry._id === item.dataset.id);
        if (!todo) return;
        button.disabled = true;
        try {
            if (button.classList.contains("done-btn") || button.classList.contains("undo-btn")) {
                const result = await apiRequest(`/todo/${todo._id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ completed: !todo.completed })
                });
                todos = todos.map(entry => entry._id === todo._id ? result.todo : entry);
            } else if (button.classList.contains("edit-btn")) {
                const updatedTask = window.prompt("Edit task", todo.task);
                if (updatedTask === null) return;
                const task = updatedTask.trim();
                if (!task) return showMessage("Task cannot be empty.");
                const result = await apiRequest(`/todo/${todo._id}`, {
                    method: "PATCH",
                    body: JSON.stringify({ task })
                });
                todos = todos.map(entry => entry._id === todo._id ? result.todo : entry);
            } else if (button.classList.contains("delete-btn")) {
                if (!window.confirm("Delete this task permanently?")) return;
                await apiRequest(`/todo/${todo._id}`, { method: "DELETE" });
                todos = todos.filter(entry => entry._id !== todo._id);
            }
            renderTodos();
        } catch (error) {
            console.error("Task action failed:", error);
            showMessage(error.message);
        } finally {
            button.disabled = false;
        }
    });

    loadTodos();
})();
