const API_BASE = "http://localhost:3000/api";

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser") || "null");
  } catch (error) {
    console.error("currentUser parse error:", error);
    return null;
  }
}

function logout() {
  localStorage.removeItem("currentUser");
  window.location.href = "home.html";
}

function guardPage(requiredRole) {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    alert("Нэвтрэх шаардлагатай.");
    window.location.href = "home.html";
    return;
  }

  if (requiredRole && currentUser.role !== requiredRole) {
    alert("Энэ хуудсанд хандах эрхгүй байна.");
    window.location.href = "home.html";
    return;
  }

  const label = document.getElementById("currentUserLabel");
  if (label) {
    label.textContent = `${currentUser.full_name || currentUser.id} (${currentUser.role})`;
  }
}

function generatePartCode() {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `PART-${Date.now()}-${random}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("mn-MN");
}

async function initFinancialManagerPage() {
  const currentUser = getCurrentUser();

  const label = document.getElementById("currentUserLabel");
  if (label && currentUser) {
    label.textContent = `${currentUser.full_name || currentUser.id} (${currentUser.role})`;
  }

  const partCodeInput = document.getElementById("partCode");
  if (partCodeInput && !partCodeInput.value.trim()) {
    partCodeInput.value = generatePartCode();
  }

  await loadFinancialSelects();
}

async function loadFinancialSelects() {
  const partSelect = document.getElementById("partName");
  const brandSelect = document.getElementById("partCarBrand");
  const modelSelect = document.getElementById("partCarModel");
  const generationSelect = document.getElementById("partCarGeneration");

  try {
    if (partSelect) {
      const res = await fetch(`${API_BASE}/damage-parts`);
      const parts = await res.json();
      partSelect.innerHTML = `<option value="">Эд анги сонгоно уу</option>`;
      if (Array.isArray(parts)) {
        parts.forEach((p) => {
          partSelect.innerHTML += `<option value="${escapeHtml(p.name)}">${escapeHtml(p.name)}</option>`;
        });
      }
    }

    if (brandSelect) {
      const res = await fetch(`${API_BASE}/car-brands`);
      const brands = await res.json();
      brandSelect.innerHTML = `<option value="">Марк сонгоно уу</option>`;
      if (Array.isArray(brands)) {
        brands.forEach((b) => {
          brandSelect.innerHTML += `<option value="${escapeHtml(b.name)}" data-id="${b.id}">${escapeHtml(b.name)}</option>`;
        });
      }
    }

    if (modelSelect) {
      modelSelect.innerHTML = `<option value="">Эхлээд марк сонгоно уу</option>`;
      modelSelect.disabled = true;
    }
    if (generationSelect) {
      generationSelect.innerHTML = `<option value="">Эхлээд загвар сонгоно уу</option>`;
      generationSelect.disabled = true;
    }
  } catch (error) {
    console.error("loadFinancialSelects error:", error);
  }
}

async function loadFinancialCarModels() {
  const brandSelect = document.getElementById("partCarBrand");
  const modelSelect = document.getElementById("partCarModel");
  const generationSelect = document.getElementById("partCarGeneration");
  if (!brandSelect || !modelSelect) return;

  const selectedOption = brandSelect.options[brandSelect.selectedIndex];
  const brandId = selectedOption?.dataset?.id;

  modelSelect.innerHTML = `<option value="">Загвар сонгоно уу</option>`;
  modelSelect.disabled = true;
  if (generationSelect) {
    generationSelect.innerHTML = `<option value="">Эхлээд загвар сонгоно уу</option>`;
    generationSelect.disabled = true;
  }

  if (!brandId) return;

  try {
    const res = await fetch(`${API_BASE}/car-models/${brandId}`);
    const models = await res.json();
    if (Array.isArray(models)) {
      models.forEach((m) => {
        modelSelect.innerHTML += `<option value="${escapeHtml(m.name)}" data-id="${m.id}">${escapeHtml(m.name)}</option>`;
      });
    }
    modelSelect.disabled = false;
  } catch (error) {
    console.error("loadFinancialCarModels error:", error);
  }
}

async function loadFinancialCarGenerations() {
  const modelSelect = document.getElementById("partCarModel");
  const generationSelect = document.getElementById("partCarGeneration");
  if (!modelSelect || !generationSelect) return;

  const selectedOption = modelSelect.options[modelSelect.selectedIndex];
  const modelId = selectedOption?.dataset?.id;

  generationSelect.innerHTML = `<option value="">Үе / кузов сонгоно уу</option>`;
  generationSelect.disabled = true;

  if (!modelId) return;

  try {
    const res = await fetch(`${API_BASE}/car-generations/${modelId}`);
    const generations = await res.json();
    if (!Array.isArray(generations) || generations.length === 0) {
      generationSelect.innerHTML = `<option value="">Энэ загварт үе бүртгээгүй байна</option>`;
      return;
    }
    generations.forEach((g) => {
      generationSelect.innerHTML += `<option value="${escapeHtml(g.name)}" data-id="${g.id}">${escapeHtml(g.name)}</option>`;
    });
    generationSelect.disabled = false;
  } catch (error) {
    console.error("loadFinancialCarGenerations error:", error);
  }
}

function clearPartPriceForm() {
  const partName = document.getElementById("partName");
  const partCode = document.getElementById("partCode");
  const partCarBrand = document.getElementById("partCarBrand");
  const partCarModel = document.getElementById("partCarModel");
  const partCarGeneration = document.getElementById("partCarGeneration");
  const partPrice = document.getElementById("partPrice");
  const partNote = document.getElementById("partNote");

  if (partName) partName.value = "";
  if (partCode) partCode.value = generatePartCode();
  if (partCarBrand) partCarBrand.value = "";
  if (partCarModel) {
    partCarModel.value = "";
    partCarModel.disabled = true;
    partCarModel.innerHTML = `<option value="">Эхлээд марк сонгоно уу</option>`;
  }
  if (partCarGeneration) {
    partCarGeneration.value = "";
    partCarGeneration.disabled = true;
    partCarGeneration.innerHTML = `<option value="">Эхлээд загвар сонгоно уу</option>`;
  }
  if (partPrice) partPrice.value = "";
  if (partNote) partNote.value = "";
}

async function savePartPrice() {
  const currentUser = getCurrentUser();

  if (!currentUser) {
    alert("Нэвтрэх шаардлагатай.");
    window.location.href = "home.html";
    return;
  }

  if (currentUser.role !== "financial_manager") {
    alert("Зөвхөн санхүүгийн менежер эд ангийн үнэ бүртгэнэ.");
    return;
  }

  const partName = document.getElementById("partName")?.value.trim();
  const partCode = document.getElementById("partCode")?.value.trim();
  const partCarBrand = document.getElementById("partCarBrand")?.value.trim();
  const partCarModel = document.getElementById("partCarModel")?.value.trim();
  const partCarGeneration = document
    .getElementById("partCarGeneration")
    ?.value.trim();
  const partPriceRaw = document.getElementById("partPrice")?.value.trim();
  const partNote = document.getElementById("partNote")?.value.trim();

  if (
    !partName ||
    !partCode ||
    !partCarBrand ||
    !partCarModel ||
    !partCarGeneration ||
    !partPriceRaw
  ) {
    alert("Бүх шаардлагатай талбарыг бөглөнө үү.");
    return;
  }

  const numericPrice = Number(partPriceRaw);
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    alert("Үнэ буруу байна.");
    return;
  }

  const payload = {
    financial_manager_id: Number(currentUser.id),
    part_name: partName,
    part_code: partCode,
    car_brand: partCarBrand,
    car_model: partCarModel,
    car_generation: partCarGeneration,
    part_price: numericPrice,
    note: partNote || null,
  };

  try {
    const res = await fetch(`${API_BASE}/part-prices`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.message || "Хадгалах үед алдаа гарлаа.");
      return;
    }

    alert("Амжилттай хадгаллаа.");
    clearPartPriceForm();
    loadAppraiserData();
  } catch (error) {
    console.error("savePartPrice error:", error);
    alert("Сервертэй холбогдож чадсангүй.");
  }
}

async function loadAppraiserData() {
  const listEl = document.getElementById("appraiserPartList");
  if (!listEl) return;

  listEl.innerHTML = "<p class='muted'>Уншиж байна...</p>";

  try {
    const res = await fetch(`${API_BASE}/part-prices`);
    const data = await res.json();

    if (!res.ok) {
      listEl.innerHTML = `<p class="muted">${escapeHtml(data.message || "Өгөгдөл ачаалж чадсангүй.")}</p>`;
      return;
    }

    if (!Array.isArray(data) || data.length === 0) {
      listEl.innerHTML =
        "<p class='muted'>Одоогоор бүртгэсэн эд анги алга.</p>";
      return;
    }

    listEl.innerHTML = data
      .map(
        (item) => `
        <div class="card-item">
          <h3>${escapeHtml(item.part_name)}</h3>
          <p><strong>Код:</strong> ${escapeHtml(item.part_code)}</p>
          <p><strong>Машины марк:</strong> ${escapeHtml(item.car_brand)}</p>
          <p><strong>Машины загвар:</strong> ${escapeHtml(item.car_model)}</p>
          <p><strong>Машины үе / кузов:</strong> ${escapeHtml(item.car_generation || "-")}</p>
          <p><strong>Үнэ:</strong> ${Number(item.part_price || 0).toLocaleString("mn-MN")} ₮</p>
          <p><strong>Тэмдэглэл:</strong> ${escapeHtml(item.note || "-")}</p>
          <p><strong>Огноо:</strong> ${escapeHtml(formatDateTime(item.created_at))}</p>
        </div>
      `,
      )
      .join("");
  } catch (error) {
    console.error("loadAppraiserData error:", error);
    listEl.innerHTML = "<p class='muted'>Сервертэй холбогдож чадсангүй.</p>";
  }
}

window.addEventListener("DOMContentLoaded", initFinancialManagerPage);
