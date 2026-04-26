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

function openImageModal(src) {
  const modal = document.getElementById("imageModal");
  const modalImg = document.getElementById("modalImage");

  modal.style.display = "flex";
  modalImg.src = src;
}

function closeImageModal() {
  const modal = document.getElementById("imageModal");
  const modalImg = document.getElementById("modalImage");

  modal.style.display = "none";
  modalImg.src = "";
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
  if (status === "closed") return "status-done";
  return "status-wait";
}

function getStatusText(status) {
  switch (status) {
    case "new":
      return "Шинэ";
    case "appraisal_pending":
      return "Үнэлгээний ажилтан хүлээж байна";
    case "financial_pending":
      return "Механик инженер шалгаж байна";
    case "engineer_review_pending":
      return "Инженерийн шалгалт хүлээгдэж байна";
    case "returned":
      return "Буцаагдсан";
    case "approved":
      return "Батлагдсан";
    case "closed":
      return "Бүрэн дууссан";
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

function getCurrentUser() {
  return JSON.parse(localStorage.getItem("currentUser") || "null");
}

document.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  const fullNameInput = document.getElementById("fullName");
  const phoneInput = document.getElementById("phone");
  const brandSelect = document.getElementById("carBrand");
  const modelSelect = document.getElementById("carModel");
  const accidentDateInput = document.getElementById("accidentDate");
  const caseForm = document.getElementById("caseForm");

  if (fullNameInput) fullNameInput.value = currentUser.full_name || "";
  if (phoneInput) phoneInput.value = currentUser.phone || "";

  if (accidentDateInput && !accidentDateInput.value) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    accidentDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  if (brandSelect && modelSelect) {
    brandSelect.addEventListener("change", function () {
      const selectedBrand = this.value;
      modelSelect.innerHTML = '<option value="">Сонгоно уу</option>';

      if (!selectedBrand || !carModels[selectedBrand]) return;

      carModels[selectedBrand].forEach((model) => {
        const option = document.createElement("option");
        option.value = model;
        option.textContent = model;
        modelSelect.appendChild(option);
      });
    });
  }

  if (caseForm) {
    caseForm.addEventListener("submit", submitCase);
  }
});

async function submitCase(e) {
  e.preventDefault();

  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert("Хэрэглэгчийн мэдээлэл олдсонгүй.");
    return;
  }

  const full_name = document.getElementById("fullName")?.value.trim();
  const phone = document.getElementById("phone")?.value.trim();
  const car_brand = document.getElementById("carBrand")?.value;
  const car_model = document.getElementById("carModel")?.value;
  const plate_number = document.getElementById("plateNumber")?.value.trim();
  const damaged_part = document.getElementById("damagedPart")?.value;
  const accident_date = document.getElementById("accidentDate")?.value;
  const location = document.getElementById("location")?.value.trim();
  const accident_description = document
    .getElementById("accidentDescription")
    ?.value.trim();

  if (
    !full_name ||
    !phone ||
    !car_brand ||
    !car_model ||
    !plate_number ||
    !damaged_part ||
    !accident_date ||
    !location
  ) {
    alert("Бүх шаардлагатай мэдээллийг бөглөнө үү.");
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/cases`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: currentUser.id,
        full_name,
        phone,
        car_brand,
        car_model,
        plate_number,
        damaged_part,
        accident_date,
        location,
        accident_description,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Кейс хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Ослын кейс амжилттай хадгалагдлаа.");

    document.getElementById("caseForm").reset();
    document.getElementById("fullName").value = currentUser.full_name || "";
    document.getElementById("phone").value = currentUser.phone || "";

    const accidentDateInput = document.getElementById("accidentDate");
    if (accidentDateInput) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      accidentDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
    }
  } catch (error) {
    console.error("Case save error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

/* =========================
   USER PHOTO PREVIEW
========================= */
function previewUserPhoto() {
  const driverPhoto = document.getElementById("driverPhoto");
  const previewImageList = document.getElementById("previewImageList");
  const previewText = document.getElementById("previewText");

  if (!driverPhoto || !previewImageList || !previewText) return;

  driverPhoto.addEventListener("change", function () {
    const files = Array.from(this.files || []);

    previewImageList.innerHTML = "";

    if (!files.length) {
      previewText.style.display = "block";
      return;
    }

    previewText.style.display = "none";

    files.forEach((file) => {
      if (!file.type.startsWith("image/")) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        const img = document.createElement("img");
        img.src = e.target.result;
        img.alt = "preview";
        img.style.width = "100%";
        img.style.height = "140px";
        img.style.objectFit = "cover";
        img.style.borderRadius = "12px";
        img.style.border = "1px solid #e5e7eb";
        img.style.boxShadow = "var(--shadow-sm)";
        previewImageList.appendChild(img);
      };
      reader.readAsDataURL(file);
    });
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
  const damagePartSelect = document.getElementById("damagePart");
  const selectedDamageParts = Array.from(damagePartSelect.selectedOptions).map(
    (option) => option.value,
  );
  const accidentDate = document.getElementById("accidentDate")?.value;
  const damageDescription = document
    .getElementById("damageDescription")
    ?.value.trim();
  const driverPhotos = Array.from(
    document.getElementById("driverPhoto")?.files || [],
  );

  if (
    !driverName ||
    !phone ||
    !carModel ||
    !plateNumber ||
    !selectedDamageParts.length ||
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
  formData.append("damage_part", selectedDamageParts.join(", "));
  formData.append("description", damageDescription);
  formData.append("plate_number", plateNumber);
  formData.append("brand", carModel);
  formData.append("model", carModel);

  driverPhotos.forEach((file) => {
    formData.append("driverPhotos", file);
  });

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

  const previewImageList = document.getElementById("previewImageList");
  const previewText = document.getElementById("previewText");

  if (previewImageList) {
    previewImageList.innerHTML = "";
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
      <div class="user-case-card">
        <div class="user-case-top">
          <div>
            <h3 class="user-case-number">${item.case_number || item.id}</h3>
            <p class="user-case-car">
              ${item.car_brand || "-"} ${item.car_model || ""}
            </p>
          </div>

          <div class="user-case-status-wrap">
            <span class="status-badge ${getStatusClass(item.status)}">
              ${getStatusText(item.status)}
            </span>
            <span class="user-case-date">${formatDate(item.accident_date)}</span>
          </div>
        </div>

        <div class="user-case-meta">
          <div class="meta-item">
            <span class="meta-label">Улсын дугаар</span>
            <span class="meta-value">${item.plate_number || "-"}</span>
          </div>

          <div class="meta-item">
            <span class="meta-label">Эд анги</span>
            <span class="meta-value">${item.damage_part || "-"}</span>
          </div>
        </div>

        ${
          item.description
            ? `
          <div class="user-case-desc">
            <span class="meta-label">Тайлбар</span>
            <p>${item.description}</p>
          </div>
        `
            : ""
        }

        ${
          item.photo_paths && item.photo_paths.length
            ? `
          <div class="user-case-photos">
            <div class="photo-title">Ослын зургууд</div>
            <div class="photo-grid">
              ${item.photo_paths
                .map(
                  (photo) => `
                    <a href="http://localhost:3000${photo}" target="_blank" class="photo-link">
                      <img
                        src="http://localhost:3000${photo}"
                        alt="Ослын зураг"
                        class="case-photo"
                      />
                    </a>
                  `,
                )
                .join("")}
            </div>
          </div>
        `
            : ""
        }

        <div class="user-case-footer">
          ${
            hasEvaluation
              ? `
            <div class="evaluation-grid">
              <div class="meta-item">
                <span class="meta-label">Үнэлгээ хийсэн ажилтан</span>
                <span class="meta-value">${item.appraiser_name || "-"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Механик инженер</span>
                <span class="meta-value">${item.engineer_name || "-"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Сонгосон эд анги</span>
                <span class="meta-value">${item.part_name || "-"}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Эд ангийн нийт үнэ</span>
                <span class="meta-value">${formatMoney(item.part_price || 0)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Засварын үнэ</span>
                <span class="meta-value">${formatMoney(item.repair_cost || 0)}</span>
              </div>
              <div class="meta-item">
                <span class="meta-label">Нийт үнэлгээ</span>
                <span class="meta-value highlight">${formatMoney(item.total_cost || 0)}</span>
              </div>
            </div>

            <div class="user-case-desc top-gap">
              <span class="meta-label">Инженерийн дүгнэлт</span>
              <p>${item.engineer_conclusion || "-"}</p>
            </div>
          `
              : `
            <div class="pending-note">
              Одоогоор энэ кейс дээр эцсийн үнэлгээ гараагүй байна.
            </div>
          `
          }
        </div>
      </div>
    `;
      })
      .join("");
  } catch (error) {
    console.error("loadUserCases error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const savedUser = JSON.parse(localStorage.getItem("user"));

  if (!savedUser) {
    window.location.href = "/login.html";
    return;
  }

  const fullNameInput = document.getElementById("fullName");
  const registerInput = document.getElementById("registerNumber");

  if (fullNameInput) fullNameInput.value = savedUser.full_name || "";
  if (registerInput) registerInput.value = savedUser.register_number || "";
});

document.addEventListener("DOMContentLoaded", () => {
  const savedUser = JSON.parse(localStorage.getItem("user"));

  if (!savedUser) {
    window.location.href = "/login.html";
    return;
  }

  const fullNameInput = document.getElementById("fullName");
  const registerInput = document.getElementById("registerNumber");

  if (fullNameInput) fullNameInput.value = savedUser.full_name || "";
  if (registerInput) registerInput.value = savedUser.register_number || "";
});

/* =========================
   ENGINEER PAGE
========================= */
function loadEngineerData() {
  loadEngineerReviewCases();
  loadEngineerReports();
}

async function loadEngineerReviewCases() {
  const container = document.getElementById("engineerCases");
  if (!container) return;

  try {
    const res = await fetch(`${API_BASE}/accident-cases`);
    const cases = await res.json();

    container.innerHTML = "";

    const filtered = cases.filter((c) => c.status === "financial_pending");

    if (!filtered.length) {
      container.innerHTML = `<div class="info-card"><p>Шалгах кейс алга.</p></div>`;
      return;
    }

    filtered.forEach((c) => {
      const div = document.createElement("div");
      div.className = "info-card";

      div.innerHTML = `
        <h3>Кейс #${c.id}</h3>
        <p><b>Хэрэглэгч:</b> ${c.user_name || "-"}</p>
        <p><b>Үнэлгээ хийсэн ажилтан:</b> ${c.appraiser_name || "-"}</p>
        <p><b>Анхны үнэлгээ:</b> ${formatMoney(c.estimated_repair_cost || 0)}</p>
        <p><b>Гэмтлийн тайлбар:</b> ${c.damage_summary || "-"}</p>
        <p><b>Сонгосон эд анги:</b> ${c.part_name || "-"}</p>
        <p><b>Эд ангийн нийт үнэ:</b> ${formatMoney(c.part_price || 0)}</p>

        ${
          c.photo_paths && c.photo_paths.length
            ? `
              <div style="margin-top:12px;">
                <p><b>Ослын зургууд:</b></p>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:8px;">
                  ${c.photo_paths
                    .map(
                      (photo) => `
                        <img
                          src="http://localhost:3000${photo}"
                          alt="Ослын зураг"
                          onclick="openImageModal('http://localhost:3000${photo}')"
                          style="width:100%;height:140px;object-fit:cover;border-radius:12px;border:1px solid #e5e7eb;"
                        />
                      `,
                    )
                    .join("")}
                </div>
              </div>
            `
            : ""
        }

        <div class="form-group" style="margin-top:12px;">
          <label>Инженерийн тайлбар</label>
          <textarea id="note-${c.id}" placeholder="Инженерийн тайлбар"></textarea>
        </div>

        <div class="card-actions" style="margin-top:12px;">
          <button class="btn primary" onclick="approveCase(${c.id})">✅ Батлах</button>
          <button class="btn secondary" onclick="returnCase(${c.id})">↩ Буцаах</button>
        </div>
      `;

      container.appendChild(div);
    });
  } catch (error) {
    console.error("loadEngineerReviewCases error:", error);
    container.innerHTML = `<div class="info-card"><p>Кейс ачаалах үед алдаа гарлаа.</p></div>`;
  }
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
            <p><strong>Кейс ID:</strong> ${item.case_id}</p>
            <p><strong>Нийт:</strong> ${formatMoney(item.total_cost)}</p>
            <p><strong>Засварын үнэ:</strong> ${formatMoney(item.repair_cost)}</p>
            <p><strong>Дүгнэлт:</strong> ${item.engineer_conclusion || "-"}</p>
          </div>
        `,
      )
      .join("");
  } catch (error) {
    console.error("loadEngineerReports error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

async function approveCase(caseId) {
  const currentUser = getCurrentUser();
  const note = document.getElementById(`note-${caseId}`)?.value || "";

  try {
    const res = await fetch(`${API_BASE}/engineer/complete-evaluation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: caseId,
        engineer_id: currentUser.id,
        notes: note,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Кейс батлах үед алдаа гарлаа.");
      return;
    }

    alert("Кейс батлагдлаа");
    loadEngineerReviewCases();
    loadEngineerReports();
  } catch (error) {
    console.error("approveCase error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

const carModels = {
  Toyota: ["Prius", "Aqua", "Corolla", "Camry", "Land Cruiser", "RAV4"],
  Lexus: ["RX 350", "LX 570", "GX 460", "ES 300", "IS 250"],
  Honda: ["Civic", "Accord", "CR-V", "Fit", "Insight"],
  Nissan: ["X-Trail", "Patrol", "Tiida", "Leaf", "Note"],
  Hyundai: ["Sonata", "Elantra", "Santa Fe", "Tucson", "Porter"],
  Kia: ["K5", "Sportage", "Sorento", "Morning", "Carnival"],
  "Mercedes-Benz": ["C-Class", "E-Class", "S-Class", "ML", "GLE"],
  BMW: ["3 Series", "5 Series", "7 Series", "X5", "X6"],
  Audi: ["A4", "A6", "Q5", "Q7"],
  Ford: ["Focus", "Fusion", "Escape", "Ranger", "Explorer"],
  Other: ["Бусад"],
};

document.addEventListener("DOMContentLoaded", () => {
  const brandSelect = document.getElementById("carBrand");
  const modelSelect = document.getElementById("carModel");

  if (!brandSelect || !modelSelect) return;

  brandSelect.addEventListener("change", function () {
    const selectedBrand = this.value;
    modelSelect.innerHTML = "";

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Сонгоно уу";
    modelSelect.appendChild(defaultOption);

    if (!selectedBrand || !carModels[selectedBrand]) return;

    carModels[selectedBrand].forEach((model) => {
      const option = document.createElement("option");
      option.value = model;
      option.textContent = model;
      modelSelect.appendChild(option);
    });
  });
});

document.addEventListener("DOMContentLoaded", () => {
  const accidentDateInput = document.getElementById("accidentDate");
  let userChanged = false;

  function setNow() {
    if (!accidentDateInput || userChanged) return;

    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");

    accidentDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  if (accidentDateInput) {
    setNow();

    accidentDateInput.addEventListener("change", () => {
      if (accidentDateInput.value) {
        userChanged = true;
      }
    });

    setInterval(setNow, 1000);
  }
});

async function loadAdminStaffUsers() {
  const tbody = document.querySelector("#staffTable tbody");

  try {
    const res = await fetch("/api/admin/staff-users");
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = `<tr><td colspan="6">Мэдээлэл алга</td></tr>`;
      return;
    }

    tbody.innerHTML = data
      .map(
        (u) => `
      <tr>
        <td>${u.id}</td>
        <td>${u.full_name}</td>
        <td>${u.email}</td>
        <td>${u.phone || "-"}</td>
        <td>${u.role}</td>
        <td>${new Date(u.created_at).toLocaleDateString()}</td>
      </tr>
    `,
      )
      .join("");
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6">Серверийн алдаа</td></tr>`;
  }
}

async function loadAdminCases() {
  const tbody = document.querySelector("#casesTable tbody");

  try {
    const res = await fetch("/api/cases");
    const data = await res.json();

    tbody.innerHTML = data
      .map(
        (c) => `
      <tr>
        <td>${c.id}</td>
        <td>${c.user_id}</td>
        <td>${c.description}</td>
        <td>${new Date(c.created_at).toLocaleDateString()}</td>
      </tr>
    `,
      )
      .join("");
  } catch {
    tbody.innerHTML = `<tr><td colspan="4">Алдаа</td></tr>`;
  }
}

async function returnCase(caseId) {
  const note = document.getElementById(`note-${caseId}`)?.value || "";

  try {
    const res = await fetch(`${API_BASE}/engineer/return-case`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        case_id: caseId,
        note,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Кейс буцаах үед алдаа гарлаа.");
      return;
    }

    alert("Кейс үнэлгээний ажилтан руу буцаагдлаа");
    loadEngineerReviewCases();
  } catch (error) {
    console.error("returnCase error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

/* =========================
   APPRAISER PAGE
========================= */
let selectedAppraiserCase = null;
let selectedParts = [];

async function loadAppraiserCases() {
  const container = document.getElementById("appraiserCases");
  if (!container) return;

  try {
    const res = await fetch(`${API_BASE}/accident-cases`);
    const cases = await res.json();

    if (!res.ok) {
      container.innerHTML = `<div class="info-card"><p>Кейс ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    const filtered = cases.filter(
      (c) =>
        c.status === "new" ||
        c.status === "appraisal_pending" ||
        c.status === "returned",
    );

    if (!filtered.length) {
      container.innerHTML = `<div class="info-card"><p>Одоогоор үнэлэх кейс алга.</p></div>`;
      return;
    }

    container.innerHTML = filtered
      .map(
        (c) => `
          <div class="info-card">
<h3>${c.case_number || "Кейс #" + c.id}</h3>

<p><strong>Хэрэглэгч:</strong> ${c.user_name || "-"}</p>
<p>
  <strong>Машин:</strong>
  ${c.car_brand || "-"} ${c.car_model || ""} ${c.car_generation || c.car_generation_name || ""}
</p>
<p><strong>Улсын дугаар:</strong> ${c.plate_number || "-"}</p>
<p><strong>Эд анги:</strong> ${c.damage_part || "-"}</p>
<p><strong>Огноо:</strong> ${formatDate(c.accident_date)}</p>

<p>
  <strong>Төлөв:</strong>
  <span class="status-badge ${getStatusClass(c.status)}">
    ${getStatusText(c.status)}
  </span>
</p>

<p><strong>Тайлбар:</strong> ${c.description || "-"}</p>

            ${
              c.photo_paths && c.photo_paths.length
                ? `
                  <div style="margin-top:12px;">
                    <p><strong>Ослын зургууд:</strong></p>
                    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:8px;">
                      ${c.photo_paths
                        .map(
                          (photo) => `
                            <img
                              src="http://localhost:3000${photo}"
                              alt="Ослын зураг"
                              onclick="openImageModal('http://localhost:3000${photo}')"
                              style="width:100%;height:140px;object-fit:cover;border-radius:12px;border:1px solid #e5e7eb;"
                            />
                          `,
                        )
                        .join("")}
                    </div>
                  </div>
                `
                : ""
            }

            <div class="card-actions" style="margin-top:12px;">
              <button class="btn secondary small" onclick="selectCaseForAppraisal(${c.id})">
                Энэ кейсийг сонгох
              </button>
            </div>
          </div>
        `,
      )
      .join("");
  } catch (error) {
    console.error("loadAppraiserCases error:", error);
    container.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

function selectCaseForAppraisal(caseId) {
  selectedAppraiserCase = caseId;
  selectedParts = [];

  const selectedCaseIdEl = document.getElementById("selectedCaseId");
  if (selectedCaseIdEl) selectedCaseIdEl.value = caseId;

  const partSearchResults = document.getElementById("partSearchResults");
  if (partSearchResults) partSearchResults.innerHTML = "";

  const searchInput = document.getElementById("partSearchInput");
  if (searchInput) searchInput.value = "";

  const repairWorkPrice = document.getElementById("repairWorkPrice");
  const damageSummary = document.getElementById("damageSummary");
  const appraisalNote = document.getElementById("appraisalNote");

  if (repairWorkPrice) repairWorkPrice.value = "";
  if (damageSummary) damageSummary.value = "";
  if (appraisalNote) appraisalNote.value = "";

  renderSelectedParts();
  recalculateAppraisalTotal();
}

async function searchFinancialParts() {
  const keyword =
    document.getElementById("partSearchInput")?.value.trim() || "";
  const results = document.getElementById("partSearchResults");
  if (!results) return;

  if (!selectedAppraiserCase) {
    alert("Эхлээд кейсээ сонгоно уу.");
    return;
  }

  try {
    const res = await fetch(
      `${API_BASE}/part-prices?case_id=${selectedAppraiserCase}&search=${encodeURIComponent(keyword)}`,
    );
    const data = await res.json();

    if (!res.ok) {
      results.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл хайхад алдаа гарлаа.</p></div>`;
      return;
    }

    if (!data.length) {
      results.innerHTML = `<div class="info-card"><p>Энэ кейс дээр тохирох эд анги олдсонгүй.</p></div>`;
      return;
    }

    results.innerHTML = data
      .map(
        (item) => `
      <div class="info-card">
        <h3>${item.part_name}</h3>
        <p><strong>Код:</strong> ${item.part_code || "-"}</p>
        <p><strong>Машины марк:</strong> ${item.car_brand || "-"}</p>
        <p><strong>Машины загвар:</strong> ${item.car_model || "-"}</p>
        <p><strong>Машины үе / кузов:</strong> ${item.car_generation || "-"}</p>
        <p><strong>Үнэ:</strong> ${formatMoney(item.part_price)}</p>

        <div class="card-actions">
          <button
            class="btn secondary small"
            onclick="addSelectedPart(${item.id}, '${escapeQuotes(item.part_name)}', ${Number(item.part_price || 0)})"
          >
            Сонгох
          </button>
        </div>
      </div>
    `,
      )
      .join("");
  } catch (error) {
    console.error("searchFinancialParts error:", error);
    results.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

function addSelectedPart(id, name, price) {
  const exists = selectedParts.find((p) => Number(p.id) === Number(id));
  if (exists) {
    alert("Энэ эд анги аль хэдийн сонгогдсон байна.");
    return;
  }

  selectedParts.push({
    id: Number(id),
    name,
    price: Number(price || 0),
  });

  renderSelectedParts();
  recalculateAppraisalTotal();
}

function removeSelectedPart(id) {
  selectedParts = selectedParts.filter((p) => Number(p.id) !== Number(id));
  renderSelectedParts();
  recalculateAppraisalTotal();
}

function renderSelectedParts() {
  const container = document.getElementById("selectedPartList");
  const totalEl = document.getElementById("selectedPartsTotal");
  if (!container || !totalEl) return;

  if (!selectedParts.length) {
    container.innerHTML = `<p style="color:#64748b;">Одоогоор эд анги сонгоогүй байна.</p>`;
    totalEl.value = formatMoney(0);
    return;
  }

  container.innerHTML = `
    <div class="card-list">
      ${selectedParts
        .map(
          (part) => `
            <div class="info-card">
              <p><strong>Эд анги:</strong> ${part.name}</p>
              <p><strong>Үнэ:</strong> ${formatMoney(part.price)}</p>
              <button class="btn secondary small" onclick="removeSelectedPart(${part.id})">
                Хасах
              </button>
            </div>
          `,
        )
        .join("")}
    </div>
  `;

  const total = selectedParts.reduce(
    (sum, part) => sum + Number(part.price || 0),
    0,
  );
  totalEl.value = formatMoney(total);
}

function recalculateAppraisalTotal() {
  const partsTotal = selectedParts.reduce(
    (sum, part) => sum + Number(part.price || 0),
    0,
  );
  const repairWorkPrice = Number(
    document.getElementById("repairWorkPrice")?.value || 0,
  );
  const estimatedRepairCost = document.getElementById("estimatedRepairCost");

  if (estimatedRepairCost) {
    estimatedRepairCost.value = formatMoney(partsTotal + repairWorkPrice);
  }
}

document.addEventListener("input", (e) => {
  if (e.target && e.target.id === "repairWorkPrice") {
    recalculateAppraisalTotal();
  }
});

async function submitSelectedAppraisal() {
  const currentUser = getCurrentUser();

  const selectedCaseId = document
    .getElementById("selectedCaseId")
    ?.value.trim();
  const repairWorkPrice = document
    .getElementById("repairWorkPrice")
    ?.value.trim();
  const damageSummary = document.getElementById("damageSummary")?.value.trim();
  const appraisalNote = document.getElementById("appraisalNote")?.value.trim();

  if (!currentUser) {
    alert("Нэвтрэлт хүчингүй байна.");
    window.location.href = "home.html";
    return;
  }

  if (!selectedCaseId) {
    alert("Эхлээд кейсээ сонгоно уу.");
    return;
  }

  if (!selectedParts.length) {
    alert("Дор хаяж нэг эд анги сонгоно уу.");
    return;
  }

  if (!damageSummary) {
    alert("Гэмтлийн тайлбар оруулна уу.");
    return;
  }

  const partsTotal = selectedParts.reduce(
    (sum, part) => sum + Number(part.price || 0),
    0,
  );
  const repairCost = Number(repairWorkPrice || 0);
  const totalCost = partsTotal + repairCost;

  try {
    const res = await fetch(`${API_BASE}/appraisals`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        accident_case_id: Number(selectedCaseId),
        appraiser_id: Number(currentUser.id),
        estimated_repair_cost: totalCost,
        damage_summary: damageSummary,
        appraisal_note: appraisalNote,
        selected_part_ids: selectedParts.map((p) => p.id),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message || "Үнэлгээ хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Үнэлгээ амжилттай хадгалагдаж механик инженер рүү илгээгдлээ.");

    selectedAppraiserCase = null;
    selectedParts = [];

    if (document.getElementById("selectedCaseId")) {
      document.getElementById("selectedCaseId").value = "";
    }
    if (document.getElementById("repairWorkPrice")) {
      document.getElementById("repairWorkPrice").value = "";
    }
    if (document.getElementById("estimatedRepairCost")) {
      document.getElementById("estimatedRepairCost").value = "";
    }
    if (document.getElementById("damageSummary")) {
      document.getElementById("damageSummary").value = "";
    }
    if (document.getElementById("appraisalNote")) {
      document.getElementById("appraisalNote").value = "";
    }
    if (document.getElementById("partSearchResults")) {
      document.getElementById("partSearchResults").innerHTML = "";
    }

    renderSelectedParts();
    loadAppraiserCases();
  } catch (error) {
    console.error("submitSelectedAppraisal error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

/* =========================
   FINANCIAL MANAGER PAGE
========================= */
async function savePartPrice() {
  const currentUser = getCurrentUser();

  const partName = document.getElementById("partName").value.trim();
  const partPrice = document.getElementById("partPrice").value.trim();

  if (!currentUser) {
    alert("Нэвтрэх шаардлагатай");
    return;
  }

  if (currentUser.role !== "financial_manager") {
    alert("Зөвхөн санхүүгийн менежер оруулна");
    return;
  }

  if (!partName || !partPrice) {
    alert("Нэр болон үнэ оруулна уу");
    return;
  }

  try {
    const res = await fetch("http://localhost:3000/api/part-prices", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        financial_manager_id: currentUser.id,
        part_name: partName,
        part_price: Number(partPrice),
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      alert(data.message);
      return;
    }

    alert("Амжилттай хадгаллаа");

    document.getElementById("partName").value = "";
    document.getElementById("partPrice").value = "";
  } catch (err) {
    console.error(err);
    alert("Алдаа гарлаа");
  }
}
function clearPartPriceForm() {
  const ids = [
    "partName",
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
    const res = await fetch(`${API_BASE}/part-prices`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    if (!data.length) {
      list.innerHTML = `<div class="info-card"><p>Эд ангийн мэдээлэл алга.</p></div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (item) => `
          <div class="info-card">
            <h3>${item.part_name}</h3>
            <p><strong>Код:</strong> ${item.id}</p>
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
let casesChartInstance = null;
let partsChartInstance = null;
let statusChartInstance = null;
let activityChartInstance = null;

async function loadAdminDashboard() {
  try {
    const [dashRes, casesRes, partsRes, evalRes] = await Promise.all([
      fetch(`${API_BASE}/admin/dashboard`),
      fetch(`${API_BASE}/accident-cases`),
      fetch(`${API_BASE}/part-prices`),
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

    if (
      typeof Chart !== "undefined" &&
      document.getElementById("casesChart") &&
      document.getElementById("partsChart") &&
      document.getElementById("statusChart") &&
      document.getElementById("activityChart")
    ) {
      renderCharts(
        Array.isArray(casesData) ? casesData : [],
        Array.isArray(partsData) ? partsData : [],
        Array.isArray(evalData) ? evalData : [],
      );
    }
  } catch (error) {
    console.error("loadAdminDashboard error:", error);
  }
}

function destroyChartIfExists(instance) {
  if (instance) {
    instance.destroy();
  }
}

function renderCharts(cases, parts, evaluations) {
  const casesCanvas = document.getElementById("casesChart");
  const partsCanvas = document.getElementById("partsChart");
  const statusCanvas = document.getElementById("statusChart");
  const activityCanvas = document.getElementById("activityChart");

  if (!casesCanvas || !partsCanvas || !statusCanvas || !activityCanvas) {
    return;
  }

  destroyChartIfExists(casesChartInstance);
  destroyChartIfExists(partsChartInstance);
  destroyChartIfExists(statusChartInstance);
  destroyChartIfExists(activityChartInstance);

  casesChartInstance = new Chart(casesCanvas, {
    type: "bar",
    data: {
      labels: ["Нийт кейс"],
      datasets: [
        {
          label: "Кейс",
          data: [cases.length],
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });

  partsChartInstance = new Chart(partsCanvas, {
    type: "doughnut",
    data: {
      labels: ["Эд анги"],
      datasets: [
        {
          data: [parts.length || 0],
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });

  const statusCount = {
    new: 0,
    appraisal_pending: 0,
    financial_pending: 0,
    returned: 0,
    closed: 0,
  };

  cases.forEach((item) => {
    if (statusCount[item.status] !== undefined) {
      statusCount[item.status] += 1;
    }
  });

  statusChartInstance = new Chart(statusCanvas, {
    type: "pie",
    data: {
      labels: [
        "Шинэ",
        "Үнэлгээний хүлээлт",
        "Инженерийн хүлээлт",
        "Буцаагдсан",
        "Хаагдсан",
      ],
      datasets: [
        {
          data: [
            statusCount.new,
            statusCount.appraisal_pending,
            statusCount.financial_pending,
            statusCount.returned,
            statusCount.closed,
          ],
          borderWidth: 1,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });

  activityChartInstance = new Chart(activityCanvas, {
    type: "line",
    data: {
      labels: evaluations.map((item) => `#${item.id}`),
      datasets: [
        {
          label: "Нийт үнэлгээ",
          data: evaluations.map((item) => Number(item.total_cost || 0)),
          borderWidth: 2,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
    },
  });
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
        <p><strong>Жолооч:</strong> ${item.user_name || item.user_id}</p>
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
        <p><strong>Кейс ID:</strong> ${item.accident_case_id || "-"}</p>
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
        <p><strong>Кейс ID:</strong> ${item.case_id}</p>
        <p><strong>Нийт үнэ:</strong> ${formatMoney(item.total_cost)}</p>
        <p><strong>Дүгнэлт:</strong> ${item.engineer_conclusion || "-"}</p>
      </div>
    `,
    )
    .join("");
}

async function adminCreateStaffUser() {
  const currentUser = getCurrentUser();

  const full_name = document.getElementById("staffFullName")?.value.trim();
  const register_number = document
    .getElementById("staffRegisterNumber")
    ?.value.trim()
    .toUpperCase();
  const email = document.getElementById("staffEmail")?.value.trim();
  const phone = document.getElementById("staffPhone")?.value.trim();
  const password = document.getElementById("staffPassword")?.value.trim();
  const role = document.getElementById("staffRole")?.value;

  const errorEl = document.getElementById("staffCreateError");
  const successEl = document.getElementById("staffCreateSuccess");

  if (errorEl) {
    errorEl.style.display = "none";
    errorEl.textContent = "";
  }

  if (successEl) {
    successEl.style.display = "none";
    successEl.textContent = "";
  }

  if (!currentUser || currentUser.role !== "admin") {
    if (errorEl) {
      errorEl.textContent = "Зөвхөн админ ажилтан бүртгэнэ.";
      errorEl.style.display = "block";
    }
    return;
  }

  if (
    !full_name ||
    !register_number ||
    !email ||
    !phone ||
    !password ||
    !role
  ) {
    if (errorEl) {
      errorEl.textContent = "Бүх талбарыг бөглөнө үү.";
      errorEl.style.display = "block";
    }
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/admin/create-user`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        admin_id: currentUser.id,
        full_name,
        register_number,
        email,
        phone,
        password,
        role,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (errorEl) {
        errorEl.textContent =
          data.message || "Ажилтан бүртгэх үед алдаа гарлаа.";
        errorEl.style.display = "block";
      }
      return;
    }

    if (successEl) {
      successEl.textContent = "Ажилтан амжилттай бүртгэгдлээ.";
      successEl.style.display = "block";
    }

    clearAdminStaffForm();
    loadAdminStaffUsers();
  } catch (error) {
    console.error("adminCreateStaffUser error:", error);
    if (errorEl) {
      errorEl.textContent = "Сервертэй холбогдож чадсангүй.";
      errorEl.style.display = "block";
    }
  }
}

function clearAdminStaffForm() {
  const ids = [
    "staffFullName",
    "staffRegisterNumber",
    "staffEmail",
    "staffPhone",
    "staffPassword",
    "staffRole",
  ];

  ids.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
}

async function loadAdminStaffUsers() {
  const list = document.getElementById("adminStaffList");
  if (!list) return;

  try {
    const res = await fetch(`${API_BASE}/admin/staff-users`);
    const data = await res.json();

    if (!res.ok) {
      list.innerHTML = `<div class="info-card"><p>Ажилтнуудыг ачаалах үед алдаа гарлаа.</p></div>`;
      return;
    }

    if (!data.length) {
      list.innerHTML = `<div class="info-card"><p>Одоогоор бүртгэсэн ажилтан алга.</p></div>`;
      return;
    }

    list.innerHTML = data
      .map(
        (item) => `
        <div class="info-card">
          <h3>${item.full_name || "-"}</h3>
          <p><strong>Role:</strong> ${item.role || "-"}</p>
          <p><strong>И-мэйл:</strong> ${item.email || "-"}</p>
          <p><strong>Утас:</strong> ${item.phone || "-"}</p>
          <p><strong>Бүртгэсэн огноо:</strong> ${formatDate(item.created_at)}</p>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("loadAdminStaffUsers error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", function () {
  previewUserPhoto();
  renderSelectedParts();
});

/* =========================
   DB BRAND/MODEL OVERRIDES
========================= */
async function loadCarBrands() {
  const brandSelect = document.getElementById("carBrand");
  const modelSelect = document.getElementById("carModel");
  if (!brandSelect) return;

  try {
    const res = await fetch(`${API_BASE}/car-brands`);
    const brands = await res.json();

    brandSelect.innerHTML = '<option value="">Сонгоно уу</option>';
    brands.forEach((brand) => {
      const option = document.createElement("option");
      option.value = brand.id;
      option.textContent = brand.name;
      brandSelect.appendChild(option);
    });

    if (modelSelect) {
      modelSelect.innerHTML =
        '<option value="">Эхлээд марк сонгоно уу</option>';
      modelSelect.disabled = true;
    }
  } catch (error) {
    console.error("loadCarBrands error:", error);
  }
}

async function loadCarModels(brandId) {
  const modelSelect = document.getElementById("carModel");
  const generationSelect = document.getElementById("carGeneration");
  if (!modelSelect) return;

  if (generationSelect) {
    generationSelect.innerHTML =
      '<option value="">Эхлээд загвар сонгоно уу</option>';
    generationSelect.disabled = true;
  }

  if (!brandId) {
    modelSelect.innerHTML = '<option value="">Эхлээд марк сонгоно уу</option>';
    modelSelect.disabled = true;
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/car-models/${brandId}`);
    const models = await res.json();

    modelSelect.innerHTML = '<option value="">Сонгоно уу</option>';
    models.forEach((model) => {
      const option = document.createElement("option");
      option.value = model.id;
      option.textContent = model.name;
      modelSelect.appendChild(option);
    });
    modelSelect.disabled = false;
  } catch (error) {
    console.error("loadCarModels error:", error);
    modelSelect.innerHTML = '<option value="">Загвар ачаалж чадсангүй</option>';
    modelSelect.disabled = true;
  }
}

async function loadCarGenerations(modelId) {
  const generationSelect = document.getElementById("carGeneration");
  if (!generationSelect) return;

  generationSelect.innerHTML =
    '<option value="">Үе / кузов сонгоно уу</option>';
  generationSelect.disabled = true;

  if (!modelId) {
    generationSelect.innerHTML =
      '<option value="">Эхлээд загвар сонгоно уу</option>';
    return;
  }

  try {
    const res = await fetch(`${API_BASE}/car-generations/${modelId}`);
    const generations = await res.json();

    if (!Array.isArray(generations) || generations.length === 0) {
      generationSelect.innerHTML =
        '<option value="">Энэ загварт үе бүртгээгүй байна</option>';
      return;
    }

    generations.forEach((generation) => {
      const option = document.createElement("option");
      option.value = generation.id;
      option.textContent = generation.name;
      generationSelect.appendChild(option);
    });
    generationSelect.disabled = false;
  } catch (error) {
    console.error("loadCarGenerations error:", error);
    generationSelect.innerHTML =
      '<option value="">Үе ачаалж чадсангүй</option>';
    generationSelect.disabled = true;
  }
}

async function submitCase(e) {
  if (e) e.preventDefault();
  if (window.__caseSubmitting) return;
  window.__caseSubmitting = true;

  const currentUser = getCurrentUser();
  if (!currentUser) {
    alert("Хэрэглэгчийн мэдээлэл олдсонгүй.");
    window.__caseSubmitting = false;
    return;
  }

  const brandSelect = document.getElementById("carBrand");
  const modelSelect = document.getElementById("carModel");
  const generationSelect = document.getElementById("carGeneration");
  const plateInput = document.getElementById("plateNumber");
  const damagePartSelect = document.getElementById("damagePart");
  const accidentDateInput = document.getElementById("accidentDate");
  const descriptionInput = document.getElementById("damageDescription");
  const photoInput = document.getElementById("driverPhoto");

  const brand_id = brandSelect?.value;
  const model_id = modelSelect?.value;
  const generation_id = generationSelect?.value;
  const plate_number = plateInput?.value.trim();
  const accident_date = accidentDateInput?.value;
  const description = descriptionInput?.value.trim() || "";

  const selectedDamageParts = Array.from(
    damagePartSelect?.selectedOptions || [],
  ).map((option) => option.value);

  if (
    !brand_id ||
    !model_id ||
    !generation_id ||
    !plate_number ||
    !selectedDamageParts.length ||
    !accident_date
  ) {
    alert("Бүх шаардлагатай мэдээллийг бөглөнө үү.");
    window.__caseSubmitting = false;
    return;
  }

  const formData = new FormData();
  formData.append("user_id", currentUser.id);
  formData.append("brand_id", brand_id);
  formData.append("model_id", model_id);
  formData.append("generation_id", generation_id);
  formData.append("plate_number", plate_number);
  formData.append("damage_part", selectedDamageParts.join(", "));
  formData.append("accident_date", accident_date);
  formData.append("description", description);

  const files = Array.from(photoInput?.files || []);
  files.forEach((file) => formData.append("driverPhotos", file));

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

    alert("Ослын кейс амжилттай хадгалагдлаа.");
    document.getElementById("caseForm")?.reset();

    const current = getCurrentUser();
    if (document.getElementById("fullName")) {
      document.getElementById("fullName").value = current?.full_name || "";
    }
    if (document.getElementById("phone")) {
      document.getElementById("phone").value = current?.phone || "";
    }

    await loadCarBrands();

    const previewImageList = document.getElementById("previewImageList");
    const previewText = document.getElementById("previewText");
    if (previewImageList) previewImageList.innerHTML = "";
    if (previewText) previewText.style.display = "block";

    if (accidentDateInput) {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      const hours = String(now.getHours()).padStart(2, "0");
      const minutes = String(now.getMinutes()).padStart(2, "0");
      accidentDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    loadUserCases();
  } catch (error) {
    console.error("submitCase error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  } finally {
    window.__caseSubmitting = false;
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
    if (!cases.length) {
      list.innerHTML = `<div class="info-card"><p>Одоогоор кейс алга.</p></div>`;
      return;
    }

    list.innerHTML = cases
      .map(
        (item) => `
      <div class="info-card">
        <h3>${item.case_number || item.id}</h3>
  <p>
  <strong>Машин:</strong>
  ${item.car_brand || "-"} ${item.car_model || ""} ${item.car_generation || item.car_generation_name || ""}
</p>
        <p><strong>Улсын дугаар:</strong> ${item.plate_number || "-"}</p>
        <p><strong>Эд анги:</strong> ${item.damage_part || "-"}</p>
        <p><strong>Огноо:</strong> ${formatDate(item.accident_date)}</p>
        <p><strong>Төлөв:</strong> <span class="status-badge ${getStatusClass(item.status)}">${getStatusText(item.status)}</span></p>
        ${item.description ? `<p><strong>Тайлбар:</strong> ${item.description}</p>` : ""}
        ${
          item.photo_paths && item.photo_paths.length
            ? `
          <div style="margin-top:12px;">
            <p><strong>Ослын зургууд:</strong></p>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:8px;">
            ${item.photo_paths
              .map(
                (photo) => `
  <img 
    src="http://localhost:3000${photo}" 
    alt="Ослын зураг"
    onclick="openImageModal('http://localhost:3000${photo}')"
    style="width:100%;height:140px;object-fit:cover;border-radius:12px;border:1px solid #e5e7eb;cursor:pointer;" 
  />
`,
              )
              .join("")} </div>
          </div>`
            : ""
        }
        ${
          item.evaluation_id
            ? `
          <hr style="margin: 14px 0; border: none; border-top: 1px solid #e5e7eb;" />
          <p><strong>Үнэлгээ хийсэн ажилтан:</strong> ${item.appraiser_name || "-"}</p>
          <p><strong>Механик инженер:</strong> ${item.engineer_name || "-"}</p>
          <p><strong>Сонгосон эд анги:</strong> ${item.part_name || "-"}</p>
          <p><strong>Эд ангийн нийт үнэ:</strong> ${formatMoney(item.part_price || 0)}</p>
          <p><strong>Засварын үнэ:</strong> ${formatMoney(item.repair_cost || 0)}</p>
          <p><strong>Нийт үнэлгээ:</strong> ${formatMoney(item.total_cost || 0)}</p>
          <p><strong>Инженерийн дүгнэлт:</strong> ${item.engineer_conclusion || "-"}</p>`
            : `<hr style="margin: 14px 0; border: none; border-top: 1px solid #e5e7eb;" />
             <p style="color:#64748b;">Одоогоор энэ кейс дээр эцсийн үнэлгээ гараагүй байна.</p>`
        }
      </div>
    `,
      )
      .join("");
  } catch (error) {
    console.error("loadUserCases error:", error);
    list.innerHTML = `<div class="info-card"><p>Сервертэй холбогдож чадсангүй.</p></div>`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const currentUser = getCurrentUser();
  const fullNameInput = document.getElementById("fullName");
  const phoneInput = document.getElementById("phone");
  const brandSelect = document.getElementById("carBrand");
  const modelSelect = document.getElementById("carModel");
  const caseForm = document.getElementById("caseForm");

  if (fullNameInput) fullNameInput.value = currentUser?.full_name || "";
  if (phoneInput) phoneInput.value = currentUser?.phone || "";

  const accidentDateInput = document.getElementById("accidentDate");
  if (accidentDateInput && !accidentDateInput.value) {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    accidentDateInput.value = `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  if (brandSelect) {
    brandSelect.addEventListener("change", function () {
      loadCarModels(this.value);
    });
  }

  if (modelSelect) {
    modelSelect.addEventListener("change", function () {
      loadCarGenerations(this.value);
    });
  }

  if (caseForm) {
    caseForm.addEventListener("submit", submitCase);
  }

  const driverPhoto = document.getElementById("driverPhoto");
  if (driverPhoto) {
    previewUserPhoto();
  }

  loadCarBrands();
});
