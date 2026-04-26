const express = require("express");
const mysql = require("mysql2");
const cors = require("cors");
const path = require("path");
const multer = require("multer");
const fs = require("fs");

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "front")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `case-${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});

const upload = multer({ storage });

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "front", "home.html"));
});

const db = mysql.createPool({
  host: "localhost",
  user: "root",
  password: "",
  database: "auto_osol_uneleggee",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

db.getConnection((err, conn) => {
  if (err) {
    console.error("MySQL connection error:", err);
    return;
  }
  console.log("MySQL connected");
  conn.release();
});

function query(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.query(sql, params, (err, result) => {
      if (err) reject(err);
      else resolve(result);
    });
  });
}

function sendError(res, error) {
  console.error(error);
  res.status(500).json({
    message: error?.sqlMessage || error?.message || "Server error",
  });
}

/* ================= LOGIN ================= */
app.post("/api/login", async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (!email || !password || !role) {
      return res.status(400).json({ message: "Бүх талбарыг бөглөнө үү." });
    }

    const rows = await query(
      `SELECT * FROM users WHERE email = ? AND role = ? LIMIT 1`,
      [email, role],
    );

    if (!rows.length) {
      return res.status(401).json({ message: "Хэрэглэгч олдсонгүй." });
    }

    if (rows[0].password !== password) {
      return res.status(401).json({ message: "Нууц үг буруу байна." });
    }

    const user = rows[0];

    res.json({
      user: {
        id: user.id,
        full_name: user.full_name,
        register_number: user.register_number,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= REGISTER ================= */
app.post("/api/register", async (req, res) => {
  try {
    const { full_name, register_number, email, phone, password } = req.body;
    const role = "user";
    const cleanRegisterNumber = String(register_number || "")
      .trim()
      .toUpperCase();

    if (!full_name || !cleanRegisterNumber || !email || !phone || !password) {
      return res.status(400).json({ message: "Бүх талбарыг бөглөнө үү." });
    }

    if (!/^[A-ZА-ЯӨҮЁ]{2}[0-9]{8}$/u.test(cleanRegisterNumber)) {
      return res.status(400).json({
        message: "Регистрийн дугаарыг зөв оруулна уу. Жишээ: АА00112233",
      });
    }

    const exist = await query(
      `SELECT id FROM users WHERE email = ? OR phone = ? OR register_number = ? LIMIT 1`,
      [email, phone, cleanRegisterNumber],
    );

    if (exist.length) {
      return res.status(400).json({
        message: "И-мэйл, утас эсвэл регистрийн дугаар давхардсан байна.",
      });
    }

    await query(
      `INSERT INTO users(full_name, register_number, email, phone, password, role)
       VALUES(?,?,?,?,?,?)`,
      [full_name, cleanRegisterNumber, email, phone, password, role],
    );

    res.json({ message: "Registered" });
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= CAR BRANDS / MODELS ================= */
app.get("/api/car-brands", async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, name FROM car_brands ORDER BY name ASC`,
    );
    res.json(rows);
  } catch (e) {
    sendError(res, e);
  }
});

app.get("/api/car-models/:brandId", async (req, res) => {
  try {
    const brandId = Number(req.params.brandId);
    const rows = await query(
      `SELECT id, brand_id, name FROM car_models WHERE brand_id = ? ORDER BY name ASC`,
      [brandId],
    );
    res.json(rows);
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= ACCIDENT CASE ================= */
app.post(
  "/api/accident-cases",
  upload.array("driverPhotos", 10),
  async (req, res) => {
    try {
      const {
        user_id,
        accident_date,
        damage_part,
        description,
        plate_number,
        brand_id,
        model_id,
        generation_id,
      } = req.body;

      if (
        !user_id ||
        !accident_date ||
        !damage_part ||
        !plate_number ||
        !brand_id ||
        !model_id ||
        !generation_id
      ) {
        return res
          .status(400)
          .json({ message: "Кейсийн мэдээлэл дутуу байна." });
      }

      const brandRows = await query(
        `SELECT id, name FROM car_brands WHERE id = ? LIMIT 1`,
        [brand_id],
      );

      const modelRows = await query(
        `SELECT id, brand_id, name FROM car_models WHERE id = ? LIMIT 1`,
        [model_id],
      );

      const generationRows = await query(
        `SELECT id, model_id, name FROM car_generations WHERE id = ? LIMIT 1`,
        [generation_id],
      );

      if (
        !brandRows.length ||
        !modelRows.length ||
        !generationRows.length ||
        Number(modelRows[0].brand_id) !== Number(brand_id) ||
        Number(generationRows[0].model_id) !== Number(model_id)
      ) {
        return res
          .status(400)
          .json({ message: "Машины марк, загвар, үе буруу байна." });
      }

      let vehicleRows = await query(
        `SELECT id FROM vehicles WHERE plate_number = ? LIMIT 1`,
        [plate_number],
      );

      let vehicleId;

      if (vehicleRows.length) {
        vehicleId = vehicleRows[0].id;

        await query(
          `
          UPDATE vehicles
          SET
            user_id = ?,
            brand_id = ?,
            model_id = ?,
            generation_id = ?
          WHERE id = ?
          `,
          [user_id, brand_id, model_id, generation_id, vehicleId],
        );
      } else {
        const vehicleResult = await query(
          `
          INSERT INTO vehicles (
            user_id,
            plate_number,
            brand_id,
            model_id,
            generation_id
          )
          VALUES (?, ?, ?, ?, ?)
          `,
          [user_id, plate_number, brand_id, model_id, generation_id],
        );

        vehicleId = vehicleResult.insertId;
      }

      const caseNumber = `CASE-${Date.now()}`;

      const caseResult = await query(
        `
        INSERT INTO accident_cases (
          case_number,
          user_id,
          vehicle_id,
          accident_date,
          damage_part,
          description,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, 'new')
        `,
        [
          caseNumber,
          user_id,
          vehicleId,
          accident_date,
          damage_part,
          description || null,
        ],
      );

      const uploadedFiles = req.files || [];

      for (const file of uploadedFiles) {
        await query(
          `
          INSERT INTO case_attachments (
            accident_case_id,
            file_path,
            file_type
          )
          VALUES (?, ?, 'photo')
          `,
          [caseResult.insertId, `/uploads/${file.filename}`],
        );
      }

      res.json({
        message: "Case created",
        uploadedCount: uploadedFiles.length,
      });
    } catch (e) {
      sendError(res, e);
    }
  },
);

app.get("/api/accident-cases", async (req, res) => {
  try {
    const data = await query(`
      SELECT
        ac.*,
        u.full_name AS user_name,
        ap.full_name AS appraiser_name,
        eng.full_name AS engineer_name,
        v.plate_number,
        cb.name AS car_brand,
        cm.name AS car_model,
        cg.name AS car_generation,

        a.id AS appraisal_id,
        a.estimated_repair_cost,
        a.damage_summary,
        a.appraisal_note,
        ev.id AS evaluation_id,
        ev.repair_cost,
        ev.total_cost,
        ev.engineer_conclusion,
        COALESCE(parts_summary.part_names, '') AS part_name,
        COALESCE(parts_summary.parts_total, 0) AS part_price,
        GROUP_CONCAT(DISTINCT ca.file_path ORDER BY ca.id SEPARATOR '||') AS photo_paths
      FROM accident_cases ac
      LEFT JOIN users u ON ac.user_id = u.id
      LEFT JOIN vehicles v ON ac.vehicle_id = v.id
      LEFT JOIN car_brands cb ON v.brand_id = cb.id
      LEFT JOIN car_models cm ON v.model_id = cm.id
      LEFT JOIN car_generations cg ON v.generation_id = cg.id
      LEFT JOIN appraisals a ON ac.id = a.accident_case_id
      LEFT JOIN users ap ON a.appraiser_id = ap.id
      LEFT JOIN evaluations ev ON ev.accident_case_id = ac.id
      LEFT JOIN users eng ON ev.engineer_id = eng.id
      LEFT JOIN case_attachments ca ON ac.id = ca.accident_case_id AND ca.file_type = 'photo'
      LEFT JOIN (
        SELECT
          ap2.accident_case_id,
          GROUP_CONCAT(pp.part_name ORDER BY pp.id SEPARATOR ', ') AS part_names,
          SUM(pp.part_price) AS parts_total
        FROM appraisals ap2
        LEFT JOIN appraisal_parts aps ON aps.appraisal_id = ap2.id
        LEFT JOIN part_prices pp ON pp.id = aps.part_price_id
        GROUP BY ap2.accident_case_id
      ) AS parts_summary ON parts_summary.accident_case_id = ac.id
      GROUP BY
        ac.id,
        u.full_name,
        ap.full_name,
        eng.full_name,
        v.plate_number,
        cb.name,
        cm.name,
        cg.name,
        a.id,
        a.estimated_repair_cost,
        a.damage_summary,
        a.appraisal_note,
        ev.id,
        ev.repair_cost,
        ev.total_cost,
        ev.engineer_conclusion,
        parts_summary.part_names,
        parts_summary.parts_total
      ORDER BY ac.id DESC
    `);

    const normalized = data.map((item) => ({
      ...item,
      photo_paths: item.photo_paths ? String(item.photo_paths).split("||") : [],
    }));

    res.json(normalized);
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= ADMIN CREATE USER ================= */
app.post("/api/admin/create-user", async (req, res) => {
  try {
    const {
      admin_id,
      full_name,
      register_number,
      email,
      phone,
      password,
      role,
    } = req.body;

    if (
      !admin_id ||
      !full_name ||
      !register_number ||
      !email ||
      !phone ||
      !password ||
      !role
    ) {
      return res.status(400).json({ message: "Бүх талбарыг бөглөнө үү." });
    }

    const adminRows = await query(
      `SELECT id, role FROM users WHERE id = ? LIMIT 1`,
      [admin_id],
    );

    if (!adminRows.length || adminRows[0].role !== "admin") {
      return res
        .status(403)
        .json({ message: "Зөвхөн админ хэрэглэгч ажилтан бүртгэнэ." });
    }

    const allowedRoles = ["engineer", "appraiser", "financial_manager"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Зөвхөн engineer, appraiser, financial_manager role үүсгэнэ.",
      });
    }

    const cleanRegisterNumber = String(register_number).trim().toUpperCase();

    if (!/^[A-ZА-ЯӨҮЁ]{2}[0-9]{8}$/u.test(cleanRegisterNumber)) {
      return res.status(400).json({
        message: "Регистрийн дугаар буруу байна. Жишээ: АА12345678",
      });
    }

    const exist = await query(
      `SELECT id FROM users WHERE email = ? OR phone = ? OR register_number = ? LIMIT 1`,
      [email, phone, cleanRegisterNumber],
    );

    if (exist.length) {
      return res.status(400).json({
        message: "И-мэйл, утас эсвэл регистрийн дугаар бүртгэлтэй байна.",
      });
    }

    await query(
      `INSERT INTO users(full_name, register_number, email, phone, password, role)
       VALUES(?,?,?,?,?,?)`,
      [full_name, cleanRegisterNumber, email, phone, password, role],
    );

    res.json({ message: "User created" });
  } catch (e) {
    sendError(res, e);
  }
});
/* ================= PART PRICES ================= */
// ================================
// PART PRICES
// ================================
app.get("/api/part-prices", async (req, res) => {
  try {
    const { search } = req.query;

    let sql = `
      SELECT
        id,
        financial_manager_id,
        part_name,
        part_code,
        car_brand,
        car_model,
        part_price,
        note,
        created_at
      FROM part_prices
      WHERE 1 = 1
    `;

    const params = [];

    if (search && search.trim()) {
      sql += `
        AND (
          part_name LIKE ?
          OR part_code LIKE ?
          OR car_brand LIKE ?
          OR car_model LIKE ?
        )
      `;

      const keyword = `%${search.trim()}%`;
      params.push(keyword, keyword, keyword, keyword);
    }

    sql += ` ORDER BY id DESC`;

    const rows = await query(sql, params);
    res.json(rows);
  } catch (e) {
    console.error("GET /api/part-prices ERROR:", e);
    res.status(500).json({
      message: e.sqlMessage || e.message || "GET part-prices алдаа",
    });
  }
});

app.post("/api/part-prices", async (req, res) => {
  try {
    console.log("POST /api/part-prices body =", req.body);

    let {
      financial_manager_id,
      part_name,
      part_code,
      car_brand,
      car_model,
      part_price,
      note,
    } = req.body;

    financial_manager_id = Number(financial_manager_id);
    part_price = Number(part_price);

    if (!part_code || !String(part_code).trim()) {
      part_code = `PART-${Date.now()}`;
    }

    if (
      !financial_manager_id ||
      !part_name ||
      !String(part_name).trim() ||
      !car_brand ||
      !String(car_brand).trim() ||
      !car_model ||
      !String(car_model).trim() ||
      Number.isNaN(part_price)
    ) {
      return res.status(400).json({
        message: "Эд ангийн мэдээлэл дутуу байна.",
        debug: {
          financial_manager_id,
          part_name,
          part_code,
          car_brand,
          car_model,
          part_price,
        },
      });
    }

    const managerRows = await query(
      `SELECT id, role FROM users WHERE id = ? LIMIT 1`,
      [financial_manager_id],
    );

    if (!managerRows.length) {
      return res.status(400).json({
        message: "financial_manager хэрэглэгч олдсонгүй.",
      });
    }

    if (managerRows[0].role !== "financial_manager") {
      return res.status(400).json({
        message: "Энэ хэрэглэгч financial_manager биш байна.",
      });
    }

    const existingCode = await query(
      `SELECT id FROM part_prices WHERE part_code = ? LIMIT 1`,
      [part_code],
    );

    if (existingCode.length) {
      return res.status(400).json({
        message: "Ийм кодтой эд анги бүртгэлтэй байна.",
      });
    }

    const result = await query(
      `INSERT INTO part_prices
      (
        financial_manager_id,
        part_name,
        part_code,
        car_brand,
        car_model,
        part_price,
        note
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        financial_manager_id,
        String(part_name).trim(),
        String(part_code).trim(),
        String(car_brand).trim(),
        String(car_model).trim(),
        part_price,
        note ? String(note).trim() : null,
      ],
    );

    res.status(201).json({
      message: "Эд ангийн мэдээлэл хадгалагдлаа.",
      id: result.insertId,
    });
  } catch (e) {
    console.error("POST /api/part-prices ERROR:", e);
    res.status(500).json({
      message: e.sqlMessage || e.message || "POST part-prices алдаа",
    });
  }
});

/* ================= APPRAISAL ================= */
app.post("/api/appraisals", async (req, res) => {
  try {
    const {
      accident_case_id,
      appraiser_id,
      estimated_repair_cost,
      damage_summary,
      appraisal_note,
      selected_part_ids,
    } = req.body;

    if (
      !accident_case_id ||
      !appraiser_id ||
      !damage_summary ||
      !Array.isArray(selected_part_ids) ||
      !selected_part_ids.length
    ) {
      return res.status(400).json({
        message: "Үнэлгээний мэдээлэл дутуу байна.",
      });
    }

    const appraiserRows = await query(
      `SELECT id, role FROM users WHERE id = ? LIMIT 1`,
      [appraiser_id],
    );

    if (!appraiserRows.length || appraiserRows[0].role !== "appraiser") {
      return res.status(403).json({
        message: "Зөвхөн үнэлгээний ажилтан appraisal үүсгэнэ.",
      });
    }

    const caseRows = await query(
      `SELECT id FROM accident_cases WHERE id = ? LIMIT 1`,
      [accident_case_id],
    );

    if (!caseRows.length) {
      return res.status(404).json({ message: "Кейс олдсонгүй." });
    }

    const cleanPartIds = selected_part_ids
      .map((id) => Number(id))
      .filter((id) => Number.isInteger(id) && id > 0);

    if (!cleanPartIds.length) {
      return res
        .status(400)
        .json({ message: "Сонгосон эд ангийн жагсаалт буруу байна." });
    }

    const placeholders = cleanPartIds.map(() => "?").join(",");
    const validParts = await query(
      `SELECT id FROM part_prices WHERE id IN (${placeholders})`,
      cleanPartIds,
    );

    if (validParts.length !== cleanPartIds.length) {
      return res.status(400).json({
        message: "Сонгосон эд ангиудын зарим нь олдсонгүй.",
      });
    }

    const existing = await query(
      `SELECT id FROM appraisals WHERE accident_case_id = ? LIMIT 1`,
      [accident_case_id],
    );

    let appraisalId;

    if (existing.length) {
      appraisalId = existing[0].id;

      await query(
        `UPDATE appraisals
         SET appraiser_id = ?,
             estimated_repair_cost = ?,
             damage_summary = ?,
             appraisal_note = ?,
             status = 'submitted',
             updated_at = NOW()
         WHERE accident_case_id = ?`,
        [
          appraiser_id,
          Number(estimated_repair_cost || 0),
          damage_summary,
          appraisal_note || null,
          accident_case_id,
        ],
      );

      await query(`DELETE FROM appraisal_parts WHERE appraisal_id = ?`, [
        appraisalId,
      ]);
    } else {
      const insertResult = await query(
        `INSERT INTO appraisals
         (accident_case_id, appraiser_id, estimated_repair_cost, damage_summary, appraisal_note, status)
         VALUES (?, ?, ?, ?, ?, 'submitted')`,
        [
          accident_case_id,
          appraiser_id,
          Number(estimated_repair_cost || 0),
          damage_summary,
          appraisal_note || null,
        ],
      );

      appraisalId = insertResult.insertId;
    }

    for (const partId of cleanPartIds) {
      await query(
        `INSERT INTO appraisal_parts (appraisal_id, part_price_id)
         VALUES (?, ?)`,
        [appraisalId, partId],
      );
    }

    await query(
      `UPDATE accident_cases
       SET status = 'financial_pending'
       WHERE id = ?`,
      [accident_case_id],
    );

    res.json({
      message: "Appraisal амжилттай хадгалагдлаа.",
      appraisal_id: appraisalId,
    });
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= EVALUATION ================= */
app.get("/api/evaluations", async (req, res) => {
  try {
    const data = await query(`
      SELECT
        ev.*,
        ac.case_number,
        ac.id AS case_id,
        u.full_name AS engineer_name
      FROM evaluations ev
      LEFT JOIN accident_cases ac
        ON ev.accident_case_id = ac.id
      LEFT JOIN users u
        ON ev.engineer_id = u.id
      ORDER BY ev.id DESC
    `);

    res.json(data);
  } catch (e) {
    sendError(res, e);
  }
});

app.post("/api/engineer/complete-evaluation", async (req, res) => {
  try {
    const { case_id, engineer_id, notes } = req.body;

    if (!case_id || !engineer_id) {
      return res
        .status(400)
        .json({ message: "case_id болон engineer_id шаардлагатай." });
    }

    const engineerRows = await query(
      `SELECT id, role FROM users WHERE id = ? LIMIT 1`,
      [engineer_id],
    );

    if (!engineerRows.length || engineerRows[0].role !== "engineer") {
      return res
        .status(403)
        .json({ message: "Зөвхөн механик инженер батална." });
    }

    const appraisalRows = await query(
      `
      SELECT
        a.id AS appraisal_id,
        a.estimated_repair_cost,
        COALESCE(SUM(pp.part_price), 0) AS parts_total,
        MIN(apr.part_price_id) AS first_part_price_id
      FROM appraisals a
      LEFT JOIN appraisal_parts apr
        ON apr.appraisal_id = a.id
      LEFT JOIN part_prices pp
        ON pp.id = apr.part_price_id
      WHERE a.accident_case_id = ?
      GROUP BY a.id, a.estimated_repair_cost
      LIMIT 1
      `,
      [case_id],
    );

    if (!appraisalRows.length) {
      return res.status(400).json({
        message: "Энэ кейс дээр appraisal олдсонгүй.",
      });
    }

    const appraisal = appraisalRows[0];

    if (!appraisal.first_part_price_id) {
      return res.status(400).json({
        message: "Энэ кейс дээр сонгосон эд анги алга.",
      });
    }

    const totalCost = Number(appraisal.estimated_repair_cost || 0);
    const partsTotal = Number(appraisal.parts_total || 0);
    const repairCost = Math.max(0, totalCost - partsTotal);

    const existingEval = await query(
      `SELECT id FROM evaluations WHERE accident_case_id = ? LIMIT 1`,
      [case_id],
    );

    if (existingEval.length) {
      await query(
        `UPDATE evaluations
         SET engineer_id = ?,
             part_price_id = ?,
             repair_cost = ?,
             total_cost = ?,
             engineer_conclusion = ?,
             engineer_review_note = ?,
             review_status = 'approved'
         WHERE accident_case_id = ?`,
        [
          engineer_id,
          appraisal.first_part_price_id,
          repairCost,
          totalCost,
          notes || null,
          notes || null,
          case_id,
        ],
      );
    } else {
      await query(
        `INSERT INTO evaluations
         (accident_case_id, engineer_id, part_price_id, repair_cost, total_cost, engineer_conclusion, engineer_review_note, review_status)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')`,
        [
          case_id,
          engineer_id,
          appraisal.first_part_price_id,
          repairCost,
          totalCost,
          notes || null,
          notes || null,
        ],
      );
    }

    await query(
      `UPDATE accident_cases
       SET status = 'closed',
           engineer_id = ?
       WHERE id = ?`,
      [engineer_id, case_id],
    );

    res.json({ success: true });
  } catch (e) {
    sendError(res, e);
  }
});

app.post("/api/engineer/return-case", async (req, res) => {
  try {
    const { case_id, note } = req.body;

    if (!case_id) {
      return res.status(400).json({ message: "case_id шаардлагатай." });
    }

    await query(
      `UPDATE accident_cases
       SET status = 'returned',
           description = CONCAT(IFNULL(description, ''), '\nБуцаасан тайлбар: ', ?)
       WHERE id = ?`,
      [note || "Засвар шаардлагатай", case_id],
    );

    await query(
      `UPDATE appraisals
       SET status = 'returned',
           appraisal_note = CONCAT(IFNULL(appraisal_note, ''), '\nИнженер буцаасан тайлбар: ', ?)
       WHERE accident_case_id = ?`,
      [note || "Засвар шаардлагатай", case_id],
    );

    res.json({ success: true });
  } catch (e) {
    sendError(res, e);
  }
});

/* ================= ADMIN DASHBOARD ================= */
app.get("/api/admin/dashboard", async (req, res) => {
  try {
    const cases = await query(`SELECT COUNT(*) c FROM accident_cases`);
    const parts = await query(`SELECT COUNT(*) c FROM part_prices`);
    const evals = await query(`SELECT COUNT(*) c FROM evaluations`);

    res.json({
      total_cases: cases[0].c,
      total_parts: parts[0].c,
      total_evaluations: evals[0].c,
    });
  } catch (e) {
    sendError(res, e);
  }
});

app.listen(PORT, () => console.log(`Server running on ${PORT}`));
app.get("/api/damage-parts", async (req, res) => {
  try {
    const rows = await query(`
      SELECT id, name
      FROM damage_parts
      ORDER BY name ASC
    `);

    res.json(rows);
  } catch (e) {
    sendError(res, e);
  }
});
app.get("/api/car-generations/:modelId", async (req, res) => {
  try {
    const rows = await query(
      `SELECT id, name FROM car_generations WHERE model_id = ? ORDER BY name ASC`,
      [req.params.modelId],
    );
    res.json(rows);
  } catch (e) {
    sendError(res, e);
  }
});
app.get("/api/car-generations/:modelId", async (req, res) => {
  try {
    const modelId = Number(req.params.modelId);

    const rows = await query(
      `
      SELECT id, model_id, name
      FROM car_generations
      WHERE model_id = ?
      ORDER BY name ASC
      `,
      [modelId],
    );

    res.json(rows);
  } catch (e) {
    sendError(res, e);
  }
});
