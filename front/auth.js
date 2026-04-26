const API_BASE = "http://localhost:3000/api";
let registerRequestInFlight = false;

function getCurrentUser() {
  return JSON.parse(localStorage.getItem("currentUser") || "null");
}

function setCurrentUser(user) {
  localStorage.setItem("currentUser", JSON.stringify(user));
}

function openLoginModal() {
  const modal = document.getElementById("loginModal");
  const loginError = document.getElementById("loginError");

  if (loginError) {
    loginError.style.display = "none";
    loginError.textContent = "";
  }

  if (modal) {
    modal.classList.add("show");
  }

  setTimeout(() => {
    document.getElementById("username")?.focus();
  }, 50);
}

function closeLoginModal() {
  const modal = document.getElementById("loginModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function showRegisterPanel() {
  const registerModal = document.getElementById("registerModal");
  const registerError = document.getElementById("registerError");
  const registerSuccess = document.getElementById("registerSuccess");

  if (registerError) {
    registerError.style.display = "none";
    registerError.textContent = "";
  }

  if (registerSuccess) {
    registerSuccess.style.display = "none";
    registerSuccess.textContent = "";
  }

  closeLoginModal();

  if (registerModal) {
    registerModal.classList.add("show");
  }

  setTimeout(() => {
    document.getElementById("regFullName")?.focus();
  }, 50);
}

function hideRegisterPanel() {
  const registerModal = document.getElementById("registerModal");
  if (registerModal) {
    registerModal.classList.remove("show");
  }
}

function redirectByRole(role) {
  if (role === "user") {
    window.location.href = "user.html";
  } else if (role === "appraiser") {
    window.location.href = "appraiser.html";
  } else if (role === "financial_manager") {
    window.location.href = "financial-manager.html";
  } else if (role === "engineer") {
    window.location.href = "engineer.html";
  } else if (role === "admin") {
    window.location.href = "admin.html";
  }
}

async function login() {
  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value.trim();
  const role = document.getElementById("role")?.value;
  const loginError = document.getElementById("loginError");

  if (loginError) {
    loginError.style.display = "none";
    loginError.textContent = "";
  }

  if (!username || !password || !role) {
    if (loginError) {
      loginError.textContent = "Бүх талбарыг бөглөнө үү.";
      loginError.style.display = "block";
    }
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: username,
        password,
        role,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (loginError) {
        loginError.textContent =
          data.message || "Нэвтрэх мэдээлэл буруу байна.";
        loginError.style.display = "block";
      }
      return;
    }

    if (!data.user) {
      if (loginError) {
        loginError.textContent = "Хэрэглэгчийн мэдээлэл олдсонгүй.";
        loginError.style.display = "block";
      }
      return;
    }

    setCurrentUser({
      id: data.user.id,
      full_name: data.user.full_name,
      register_number: data.user.register_number,
      email: data.user.email,
      phone: data.user.phone,
      role: data.user.role,
    });

    closeLoginModal();
    redirectByRole(data.user.role);
  } catch (error) {
    console.error("Login error:", error);
    if (loginError) {
      loginError.textContent = "Сервертэй холбогдож чадсангүй.";
      loginError.style.display = "block";
    }
  }
}

async function register() {
  if (registerRequestInFlight) return;

  const full_name = document.getElementById("regFullName")?.value.trim();
  const rawRegisterNumber = document.getElementById("regRegisterNumber")?.value;
  const register_number = normalizeRegisterNumber(rawRegisterNumber);
  const email = document.getElementById("regEmail")?.value.trim().toLowerCase();
  const phone = document.getElementById("regPhone")?.value.trim();
  const password = document.getElementById("regPassword")?.value.trim();

  const registerInput = document.getElementById("regRegisterNumber");
  const registerError = document.getElementById("registerError");
  const registerSuccess = document.getElementById("registerSuccess");
  const submitBtn = document.querySelector(
    '#registerForm button[type="submit"]',
  );

  if (registerInput) registerInput.value = register_number;

  if (registerError) {
    registerError.style.display = "none";
    registerError.textContent = "";
  }

  if (registerSuccess) {
    registerSuccess.style.display = "none";
    registerSuccess.textContent = "";
  }

  if (!full_name || !register_number || !email || !phone || !password) {
    if (registerError) {
      registerError.textContent = "Бүх талбарыг бөглөнө үү.";
      registerError.style.display = "block";
    }
    return;
  }

  if (!/^[A-ZА-ЯӨҮЁ]{2}[0-9]{8}$/u.test(register_number)) {
    if (registerError) {
      registerError.textContent =
        "Регистрийн дугаарыг зөв оруулна уу. Жишээ: АА00112233";
      registerError.style.display = "block";
    }
    return;
  }

  registerRequestInFlight = true;

  try {
    if (submitBtn) submitBtn.disabled = true;

    const res = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        full_name,
        register_number,
        email,
        phone,
        password,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (registerError) {
        registerError.textContent = data.message || "Бүртгэх үед алдаа гарлаа.";
        registerError.style.display = "block";
      }
      return;
    }

    if (registerSuccess) {
      registerSuccess.textContent =
        data.message || "Амжилттай бүртгэгдлээ. Одоо нэвтэрч болно.";
      registerSuccess.style.display = "block";
    }

    const registerForm = document.getElementById("registerForm");
    if (registerForm) registerForm.reset();

    if (registerInput) registerInput.value = "";

    setTimeout(() => {
      hideRegisterPanel();
      const usernameInput = document.getElementById("username");
      if (usernameInput) usernameInput.focus();
    }, 1000);
  } catch (err) {
    if (registerError) {
      registerError.textContent = "Сервертэй холбогдоход алдаа гарлаа.";
      registerError.style.display = "block";
    }
    console.error("Register error:", err);
  } finally {
    registerRequestInFlight = false;
    if (submitBtn) submitBtn.disabled = false;
  }
}
const registerInput = document.getElementById("regRegisterNumber");
if (registerInput) {
  registerInput.addEventListener("input", function () {
    this.value = normalizeRegisterNumber(this.value);
  });
}

function normalizeRegisterNumber(value) {
  return String(value || "")
    .toUpperCase()
    .replace(/[^A-ZА-ЯӨҮЁ0-9]/gu, "")
    .slice(0, 10);
}

document.addEventListener("DOMContentLoaded", function () {
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      login();
    });
  }

  const closeLoginBtn = document.getElementById("closeLoginBtn");
  if (closeLoginBtn) {
    closeLoginBtn.addEventListener("click", function () {
      closeLoginModal();
    });
  }

  const loginModal = document.getElementById("loginModal");
  if (loginModal) {
    loginModal.addEventListener("click", function (e) {
      if (e.target === loginModal) {
        closeLoginModal();
      }
    });
  }

  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      await register();
    });
  }
  const showRegisterBtn = document.getElementById("showRegisterBtn");
  if (showRegisterBtn) {
    showRegisterBtn.addEventListener("click", function () {
      showRegisterPanel();
    });
  }

  const closeRegisterBtn = document.getElementById("closeRegisterBtn");
  if (closeRegisterBtn) {
    closeRegisterBtn.addEventListener("click", function () {
      hideRegisterPanel();
    });
  }

  const cancelRegisterBtn = document.getElementById("cancelRegisterBtn");
  if (cancelRegisterBtn) {
    cancelRegisterBtn.addEventListener("click", function () {
      hideRegisterPanel();
    });
  }

  const registerModal = document.getElementById("registerModal");
  if (registerModal) {
    registerModal.addEventListener("click", function (e) {
      if (e.target === registerModal) {
        hideRegisterPanel();
      }
    });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      hideRegisterPanel();
      hideRegisterPanel();
    }
  });
});
function handleCreateCaseClick() {
  const currentUser = JSON.parse(localStorage.getItem("currentUser") || "null");

  if (!currentUser) {
    alert("Эхлээд нэвтэрнэ үү.");
    openLoginModal();
    return;
  }

  if (currentUser.role !== "user") {
    alert("Зөвхөн хэрэглэгч кейс үүсгэх боломжтой.");
    return;
  }

  window.location.href = "user.html";
}
