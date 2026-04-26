const API_BASE = "http://localhost:3000/api";

/* =========================
   COMMON HELPERS
========================= */
function getCurrentUser() {
  return JSON.parse(localStorage.getItem("currentUser") || "null");
}

function setCurrentUser(user) {
  localStorage.setItem("currentUser", JSON.stringify(user));
}

function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "home.html";
}

function guardPage(requiredRole) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    window.location.href = "home.html";
    return;
  }

  if (requiredRole && currentUser.role !== requiredRole) {
    window.location.href = "home.html";
    return;
  }

  const label = document.getElementById("currentUserLabel");
  if (label) {
    label.textContent = `${currentUser.full_name || "Хэрэглэгч"} (${currentUser.role})`;
  }
}

function formatMoney(value) {
  return new Intl.NumberFormat("mn-MN").format(Number(value || 0)) + "₮";
}

function getStatusClass(status) {
  if (status === "new") return "status-new";
  if (status === "evaluated") return "status-done";
  if (status === "closed") return "status-done";
  return "status-wait";
}

function getStatusText(status) {
  switch (status) {
    case "new":
      return "Шинэ";
    case "price_pending":
      return "Үнийн мэдээлэл хүлээгдэж байна";
    case "evaluation_pending":
      return "Үнэлгээ хүлээгдэж байна";
    case "evaluated":
      return "Үнэлгээ гарсан";
    case "closed":
      return "Хаагдсан";
    default:
      return status || "-";
  }
}

function formatDate(dateString) {
  if (!dateString) return "-";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return dateString;
  return date.toISOString().split("T")[0];
}

function escapeQuotes(value) {
  return String(value).replace(/'/g, "\\'");
}

/* =========================
   REGISTER MODAL
========================= */
function showRegisterPanel() {
  const modal = document.getElementById("registerModal");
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

  if (modal) {
    modal.classList.add("show");
  }

  setTimeout(() => {
    document.getElementById("regFullName")?.focus();
  }, 50);
}

function hideRegisterPanel() {
  const modal = document.getElementById("registerModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

/* =========================
   LOGIN
========================= */
async function login() {
  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value.trim();
  const role = document.getElementById("role")?.value;
  const loginError = document.getElementById("loginError");

  if (loginError) {
    loginError.style.display = "none";
  }

  if (!username || !password || !role) {
    if (loginError) {
      loginError.textContent = "Бүх талбарыг бөглөнө үү.";
      loginError.style.display = "block";
    } else {
      alert("Бүх талбарыг бөглөнө үү.");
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
      } else {
        alert(data.message || "Нэвтрэх мэдээлэл буруу байна.");
      }
      return;
    }

    setCurrentUser(data.user);

    if (role === "user") {
      window.location.href = "user.html";
    } else if (role === "engineer") {
      window.location.href = "engineer.html";
    } else if (role === "appraiser") {
      window.location.href = "appraiser.html";
    } else if (role === "admin") {
      window.location.href = "admin.html";
    }
  } catch (error) {
    console.error("Login error:", error);
    if (loginError) {
      loginError.textContent = "Сервертэй холбогдож чадсангүй.";
      loginError.style.display = "block";
    } else {
      alert("Сервертэй холбогдож чадсангүй.");
    }
  }
}

/* =========================
   REGISTER
========================= */
async function register() {
  const full_name = document.getElementById("regFullName")?.value.trim();
  const email = document.getElementById("regEmail")?.value.trim();
  const phone = document.getElementById("regPhone")?.value.trim();
  const password = document.getElementById("regPassword")?.value.trim();
  const role = document.getElementById("regRole")?.value;

  const registerError = document.getElementById("registerError");
  const registerSuccess = document.getElementById("registerSuccess");

  if (registerError) registerError.style.display = "none";
  if (registerSuccess) registerSuccess.style.display = "none";

  if (!full_name || !email || !phone || !password || !role) {
    if (registerError) {
      registerError.textContent = "Бүх талбарыг бөглөнө үү.";
      registerError.style.display = "block";
    } else {
      alert("Бүх талбарыг бөглөнө үү.");
    }
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        full_name,
        email,
        phone,
        password,
        role,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (registerError) {
        registerError.textContent = data.message || "Бүртгэх үед алдаа гарлаа.";
        registerError.style.display = "block";
      } else {
        alert(data.message || "Бүртгэх үед алдаа гарлаа.");
      }
      return;
    }

    if (registerSuccess) {
      registerSuccess.textContent =
        "Амжилттай бүртгэгдлээ. Одоо нэвтрэх цонх руу буцаж байна...";
      registerSuccess.style.display = "block";
    }

    document.getElementById("regFullName").value = "";
    document.getElementById("regEmail").value = "";
    document.getElementById("regPhone").value = "";
    document.getElementById("regPassword").value = "";
    document.getElementById("regRole").value = "user";

    setTimeout(() => {
      hideRegisterPanel();
      document.getElementById("username")?.focus();
    }, 1200);
  } catch (error) {
    console.error("Register error:", error);
    if (registerError) {
      registerError.textContent = "Сервертэй холбогдож чадсангүй.";
      registerError.style.display = "block";
    } else {
      alert("Сервертэй холбогдож чадсангүй.");
    }
  }
}

/* =========================
   USER PHOTO PREVIEW
========================= */
function previewUserPhoto() {
  const driverPhoto = document.getElementById("driverPhoto");
  const previewImage = document.getElementById("previewImage");
  const previewText = document.getElementById("previewText");

  if (!driverPhoto || !previewImage || !previewText) return;

  driverPhoto.addEventListener("change", function () {
    const file = this.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function (e) {
      previewImage.src = e.target.result;
      previewImage.style.display = "block";
      previewText.style.display = "none";
    };
    reader.readAsDataURL(file);
  });
}

/* =========================
   USER PAGE
========================= */
async function saveUserCase() {
  const driverName = document.getElementById("driverName")?.value.trim();
  const phone = document.getElementById("phone")?.value.trim();
  const carModel = document.getElementById("carModel")?.value.trim();
  const plateNumber = document.getElementById("plateNumber")?.value.trim();
  const damagePart = document.getElementById("damagePart")?.value;
  const accidentDate = document.getElementById("accidentDate")?.value;
  const damageDescription = document
    .getElementById("damageDescription")
    ?.value.trim();
  const driverPhoto = document.getElementById("driverPhoto")?.files?.[0];

  if (
    !driverName ||
    !phone ||
    !carModel ||
    !plateNumber ||
    !damagePart ||
    !accidentDate ||
    !damageDescription
  ) {
    alert("Бүх мэдээллийг бүрэн оруулна уу.");
    return;
  }

  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert("Нэвтрэлт хүчингүй байна. Дахин нэвтэрнэ үү.");
    window.location.href = "home.html";
    return;
  }

  const formData = new FormData();
  formData.append("user_id", currentUser.id);
  formData.append("accident_date", accidentDate);
  formData.append("location", "Улаанбаатар");
  formData.append("damage_part", damagePart);
  formData.append("description", damageDescription);
  formData.append("plate_number", plateNumber);
  formData.append("brand", carModel);
  formData.append("model", carModel);

  if (driverPhoto) {
    formData.append("driverPhoto", driverPhoto);
  }

  try {
    const res = await fetch(`${API_BASE}/accident-cases`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Кейс хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Кейс амжилттай хадгалагдлаа.");
    clearUserForm();
    loadUserCases();
  } catch (error) {
    console.error("saveUserCase error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

function clearUserForm() {
  const ids = [
    "driverName",
    "phone",
    "carModel",
    "plateNumber",
    "damagePart",
    "accidentDate",
    "damageDescription",
    "driverPhoto",
  ];

  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });

  const previewImage = document.getElementById("previewImage");
  const previewText = document.getElementById("previewText");

  if (previewImage) {
    previewImage.src = "";
    previewImage.style.display = "none";
  }

  if (previewText) {
    previewText.style.display = "block";
  }
}

async function loadUserCases() {
  const currentUser = getCurrentUser();
  const list = document.getElementById("userCaseList");
  if (!list || !currentUser) return;

  try {
    const res = await fetch(`${API_BASE}/accident-cases`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Кейс ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    const cases = data.filter(
      (item) => Number(item.user_id) === Number(currentUser.id),
    );

    if (cases.length === 0) {
      list.innerHTML = `<div class="info-card"><p>Одоогоор кейс алга.</p></div>`;
      return;
    }

    list.innerHTML = cases
      .map((item) => {
        const hasEvaluation = !!item.evaluation_id;

        return `
          <div class="info-card">
            <h3>${item.case_number || item.id}</h3>
            <p><strong>Эд анги:</strong> ${item.damage_part || "-"}</p>
            <p><strong>Огноо:</strong> ${formatDate(item.accident_date)}</p>
            <p><strong>Байршил:</strong> ${item.location || "-"}</p>
            <p><strong>Төлөв:</strong>
              <span class="status-badge ${getStatusClass(item.status)}">
                ${getStatusText(item.status)}
              </span>
            </p>

            ${
              item.photo_path
                ? `
                  <div style="margin-top:12px;">
                    <p><strong>Ослын зураг:</strong></p>
                    <img
                      src="http://localhost:3000${item.photo_path}"
                      alt="Ослын зураг"
                      style="width:100%; max-width:320px; border-radius:12px; margin-top:8px; border:1px solid #e5e7eb;"
                    />
                  </div>
                `
                : ""
            }

            ${
              hasEvaluation
                ? `
                  <hr style="margin: 14px 0; border: none; border-top: 1px solid #e5e7eb;" />
                  <p><strong>Механик инженер:</strong> ${item.engineer_name || "-"}</p>
                  <p><strong>Сонгосон эд анги:</strong> ${item.part_name || "-"}</p>
                  <p><strong>Эд ангийн үнэ:</strong> ${formatMoney(item.part_price || 0)}</p>
                  <p><strong>Засварын үнэ:</strong> ${formatMoney(item.repair_cost || 0)}</p>
                  <p><strong>Нийт үнэлгээ:</strong> ${formatMoney(item.total_cost || 0)}</p>
                  <p><strong>Инженерийн дүгнэлт:</strong> ${item.engineer_conclusion || "-"}</p>
                `
                : `
                  <hr style="margin: 14px 0; border: none; border-top: 1px solid #e5e7eb;" />
                  <p style="color:#64748b;">Одоогоор энэ кейс дээр үнэлгээ гараагүй байна.</p>
                `
            }
          </div>
        `;
      })
      .join("");
  } catch (error) {
    console.error("loadUserCases error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

/* =========================
   ENGINEER PAGE
========================= */
function loadEngineerData() {
  loadEngineerCases();
  loadEngineerReports();
}

async function loadEngineerCases() {
  const list = document.getElementById("engineerCaseList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE}/accident-cases`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Кейс ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    if (data.length === 0) {
      list.innerHTML = `<div class="info-card"><p>Кейс алга.</p></div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (item) => `
        <div class="info-card">
          <h3>${item.case_number || item.id}</h3>
          <p><strong>Жолооч ID:</strong> ${item.user_id}</p>
          <p><strong>Эд анги:</strong> ${item.damage_part || "-"}</p>
          <p><strong>Тайлбар:</strong> ${item.description || "-"}</p>
          <p><strong>Байршил:</strong> ${item.location || "-"}</p>
          <p><strong>Төлөв:</strong> <span class="status-badge ${getStatusClass(item.status)}">${getStatusText(item.status)}</span></p>

          ${
            item.photo_path
              ? `<div style="margin-top:12px;">
                   <p><strong>Ослын зураг:</strong></p>
                   <img
                     src="http://localhost:3000${item.photo_path}"
                     alt="Ослын зураг"
                     style="width:100%; max-width:320px; border-radius:12px; margin-top:8px; border:1px solid #e5e7eb;"
                   />
                 </div>`
              : `<p style="margin-top:10px; color:#64748b;">Зураг байхгүй</p>`
          }

          <div class="card-actions">
            <button class="btn secondary small" onclick="selectCaseForAssessment('${item.id}')">Энэ кейсийг сонгох</button>
          </div>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("loadEngineerCases error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

function selectCaseForAssessment(caseId) {
  const el = document.getElementById("selectedCaseId");
  if (el) el.value = caseId;
}

async function searchPartPrices() {
  const keyword =
    document.getElementById("partSearchInput")?.value.trim() || "";
  const results = document.getElementById("partSearchResults");
  if (!results) return;

  try {
    const res = await fetch(
      `${API_BASE}/part-prices?search=${encodeURIComponent(keyword)}`,
    );
    const data = await res.json();

    if (!res.ok) {
      results.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл хайхад алдаа гарлаа.</p></div>`;
      return;
    }

    if (data.length === 0) {
      results.innerHTML = `<div class="info-card"><p>Хайлтын үр дүн олдсонгүй.</p></div>`;
      return;
    }

    results.innerHTML = data
      .map(
        (item) => `
        <div class="info-card">
          <h3>${item.part_name}</h3>
          <p><strong>Код:</strong> ${item.part_code || "-"}</p>
          <p><strong>Марк:</strong> ${item.car_brand || "-"}</p>
          <p><strong>Загвар:</strong> ${item.car_model || "-"}</p>
          <p><strong>Үнэ:</strong> ${formatMoney(item.part_price)}</p>
          <div class="card-actions">
            <button class="btn secondary small" onclick="selectPartPrice('${item.id}', '${escapeQuotes(item.part_name)}', '${item.part_price}')">Сонгох</button>
          </div>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("searchPartPrices error:", error);
    results.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

function selectPartPrice(partId, partName, partPrice) {
  const idEl = document.getElementById("selectedPartId");
  const nameEl = document.getElementById("selectedPartName");
  const priceEl = document.getElementById("selectedPartPrice");

  if (idEl) idEl.value = partId;
  if (nameEl) nameEl.value = partName;
  if (priceEl) priceEl.value = partPrice;
}

async function generateEngineerAssessment() {
  const currentUser = getCurrentUser();

  const selectedCaseId = document
    .getElementById("selectedCaseId")
    ?.value.trim();
  const selectedPartId = document
    .getElementById("selectedPartId")
    ?.value.trim();
  const selectedPartPrice = document
    .getElementById("selectedPartPrice")
    ?.value.trim();
  const repairWorkPrice = document
    .getElementById("repairWorkPrice")
    ?.value.trim();
  const engineerConclusion = document
    .getElementById("engineerConclusion")
    ?.value.trim();

  if (!currentUser) {
    alert("Нэвтрэлт хүчингүй байна.");
    window.location.href = "home.html";
    return;
  }

  if (
    !selectedCaseId ||
    !selectedPartId ||
    !selectedPartPrice ||
    !repairWorkPrice ||
    !engineerConclusion
  ) {
    alert("Үнэлгээ гаргахад шаардлагатай бүх мэдээллийг оруулна уу.");
    return;
  }

  const totalCost = Number(selectedPartPrice) + Number(repairWorkPrice);

  const payload = {
    accident_case_id: Number(selectedCaseId),
    engineer_id: Number(currentUser.id),
    part_price_id: Number(selectedPartId),
    repair_cost: Number(repairWorkPrice),
    total_cost: totalCost,
    engineer_conclusion: engineerConclusion,
    note: null,
  };

  try {
    const res = await fetch(`${API_BASE}/evaluations`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Үнэлгээ хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Ослын үнэлгээ амжилттай хадгалагдлаа.");
    loadEngineerCases();
    loadEngineerReports();
    clearEngineerForm();
  } catch (error) {
    console.error("generateEngineerAssessment error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

function clearEngineerForm() {
  const ids = [
    "selectedCaseId",
    "selectedPartId",
    "selectedPartName",
    "selectedPartPrice",
    "repairWorkPrice",
    "engineerConclusion",
  ];

  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

async function loadEngineerReports() {
  const list = document.getElementById("engineerReportList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE}/evaluations`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Тайлан ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    if (data.length === 0) {
      list.innerHTML = `<div class="info-card"><p>Тайлан алга.</p></div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (item) => `
        <div class="info-card">
          <h3>Үнэлгээ #${item.id}</h3>
          <p><strong>Кейс ID:</strong> ${item.accident_case_id}</p>
          <p><strong>Эд ангийн үнэ:</strong> ${formatMoney(item.total_cost - item.repair_cost)}</p>
          <p><strong>Засварын үнэ:</strong> ${formatMoney(item.repair_cost)}</p>
          <p><strong>Нийт:</strong> ${formatMoney(item.total_cost)}</p>
          <p><strong>Дүгнэлт:</strong> ${item.engineer_conclusion}</p>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("loadEngineerReports error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

/* =========================
   APPRAISER PAGE
========================= */
async function savePartPrice() {
  const currentUser = getCurrentUser();

  const partName = document.getElementById("partName")?.value.trim();
  const partCode = document.getElementById("partCode")?.value.trim();
  const partCarBrand =
    document.getElementById("partCarBrand")?.value.trim() || null;
  const partCarModel = document.getElementById("partCarModel")?.value.trim();
  const partPrice = document.getElementById("partPrice")?.value.trim();
  const note = document.getElementById("partNote")?.value.trim() || null;

  if (!currentUser) {
    alert("Нэвтрэлт хүчингүй байна.");
    window.location.href = "home.html";
    return;
  }

  if (!partName || !partCode || !partCarModel || !partPrice) {
    alert("Бүх мэдээллийг бүрэн оруулна уу.");
    return;
  }

  const payload = {
    appraiser_id: currentUser.id,
    part_name: partName,
    part_code: partCode,
    car_brand: partCarBrand,
    car_model: partCarModel,
    part_price: Number(partPrice),
    note,
  };

  try {
    const res = await fetch(`${API_BASE}/part-prices`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Эд ангийн үнэ хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Эд ангийн мэдээлэл амжилттай хадгалагдлаа.");
    clearPartPriceForm();
    loadAppraiserData();
  } catch (error) {
    console.error("savePartPrice error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

function clearPartPriceForm() {
  const ids = [
    "partName",
    "partCode",
    "partCarBrand",
    "partCarModel",
    "partPrice",
    "partNote",
  ];
  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

async function loadAppraiserData() {
  const list = document.getElementById("appraiserPartList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE}/part-prices?search=`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    if (data.length === 0) {
      list.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл алга.</p></div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (item) => `
        <div class="info-card">
          <h3>${item.part_name}</h3>
          <p><strong>Код:</strong> ${item.part_code || "-"}</p>
          <p><strong>Марк:</strong> ${item.car_brand || "-"}</p>
          <p><strong>Загвар:</strong> ${item.car_model || "-"}</p>
          <p><strong>Үнэ:</strong> ${formatMoney(item.part_price)}</p>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("loadAppraiserData error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

/* =========================
   ADMIN PAGE
========================= */
async function loadAdminDashboard() {
  try {
    const [dashRes, casesRes, partsRes, evalRes] = await Promise.all([
      fetch(`${API_BASE}/admin/dashboard`),
      fetch(`${API_BASE}/accident-cases`),
      fetch(`${API_BASE}/part-prices?search=`),
      fetch(`${API_BASE}/evaluations`),
    ]);

    const dashData = await dashRes.json();
    const casesData = await casesRes.json();
    const partsData = await partsRes.json();
    const evalData = await evalRes.json();

    if (dashRes.ok) {
      const totalCases = document.getElementById("totalCases");
      const totalParts = document.getElementById("totalParts");
      const totalReports = document.getElementById("totalReports");
      const adminRoleText = document.getElementById("adminRoleText");
      const currentUser = getCurrentUser();

      if (totalCases) totalCases.textContent = dashData.total_cases ?? 0;
      if (totalParts) totalParts.textContent = dashData.total_parts ?? 0;
      if (totalReports)
        totalReports.textContent = dashData.total_evaluations ?? 0;
      if (adminRoleText) adminRoleText.textContent = currentUser?.role || "-";
    }

    const adminCaseList = document.getElementById("adminCaseList");
    const adminPartList = document.getElementById("adminPartList");
    const adminReportList = document.getElementById("adminReportList");

    if (adminCaseList) {
      adminCaseList.innerHTML = renderAdminCases(
        Array.isArray(casesData) ? casesData : [],
      );
    }

    if (adminPartList) {
      adminPartList.innerHTML = renderAdminParts(
        Array.isArray(partsData) ? partsData : [],
      );
    }

    if (adminReportList) {
      adminReportList.innerHTML = renderAdminReports(
        Array.isArray(evalData) ? evalData : [],
      );
    }
  } catch (error) {
    console.error("loadAdminDashboard error:", error);
  }
}

function renderAdminCases(cases) {
  if (!cases.length) {
    return `<div class="info-card"><p>Кейс алга.</p></div>`;
  }

  return cases
    .map(
      (item) => `
      <div class="info-card">
        <h3>${item.case_number || item.id}</h3>
        <p><strong>Жолооч ID:</strong> ${item.user_id}</p>
        <p><strong>Эд анги:</strong> ${item.damage_part || "-"}</p>
        <p><strong>Төлөв:</strong> <span class="status-badge ${getStatusClass(item.status)}">${getStatusText(item.status)}</span></p>
      </div>
    `,
    )
    .join("");
}

function renderAdminParts(parts) {
  if (!parts.length) {
    return `<div class="info-card"><p>Эд ангийн мэдээлэл алга.</p></div>`;
  }

  return parts
    .map(
      (item) => `
      <div class="info-card">
        <h3>${item.part_name}</h3>
        <p><strong>Код:</strong> ${item.part_code || "-"}</p>
        <p><strong>Үнэ:</strong> ${formatMoney(item.part_price)}</p>
      </div>
    `,
    )
    .join("");
}

function renderAdminReports(reports) {
  if (!reports.length) {
    return `<div class="info-card"><p>Тайлан алга.</p></div>`;
  }

  return reports
    .map(
      (item) => `
      <div class="info-card">
        <h3>Үнэлгээ #${item.id}</h3>
        <p><strong>Кейс ID:</strong> ${item.accident_case_id}</p>
        <p><strong>Нийт үнэ:</strong> ${formatMoney(item.total_cost)}</p>
        <p><strong>Дүгнэлт:</strong> ${item.engineer_conclusion}</p>
      </div>
    `,
    )
    .join("");
}

/* =========================
   INIT
========================= */
document.addEventListener("DOMContentLoaded", function () {
  previewUserPhoto();

  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      login();
    });
  }

  const registerForm = document.getElementById("registerForm");
  if (registerForm) {
    registerForm.addEventListener("submit", function (e) {
      e.preventDefault();
      register();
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
    }
  });
});
