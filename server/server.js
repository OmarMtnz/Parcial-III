// server.js
import express from "express";
import fetch from "node-fetch";
import cors from "cors";

const app = express();
app.use(
  cors({
    origin: ["http://localhost:5173", "http://localhost:5174"],
  })
);
app.use(express.json());

// =======================
// CONFIG
// =======================
const KC_BASE_URL = "http://localhost:8080";
const KC_REALM = "master";          // Realm desde donde pides el token admin
const TARGET_REALM = "ufg";         // Realm donde crearás los usuarios

// === Usa EXACTAMENTE lo que te funciona en Postman ===
const KC_CLIENT_ID = "admin-cli";
const KC_CLIENT_SECRET = "gcU7sbTv2buywmj9qAWuK37Ow6Ak23xH"; 
const KC_ADMIN_USER = "admin";
const KC_ADMIN_PASS = "admin123";

// =======================
// TOKEN (password grant)
// =======================
async function getAdminAccessToken() {
  const tokenUrl = `${KC_BASE_URL}/realms/${KC_REALM}/protocol/openid-connect/token`;

  const body = new URLSearchParams({
    grant_type: "password",
    client_id: KC_CLIENT_ID,
    client_secret: KC_CLIENT_SECRET, // si tu cliente es PUBLIC, quita esta línea
    username: KC_ADMIN_USER,
    password: KC_ADMIN_PASS,
    scope: "openid profile email", // ✅ agregado aquí
  });

  const resp = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });

  const text = await resp.text();
  if (!resp.ok) {
    console.error("Error obteniendo token:", text);
    throw new Error(`Error al obtener token: ${resp.status}`);
  }

  const data = JSON.parse(text);
  return data.access_token;
}

// =======================
// REGISTRAR USUARIO EN REALM UFG
// =======================
app.post("/registrar", async (req, res) => {
  try {
    const {
      username,
      firstName,
      lastName,
      email,
      direccion,
      telefono,
      password,
    } = req.body;

    console.log("📥 Registro solicitado para:", username);

    const accessToken = await getAdminAccessToken();

    const createUrl = `${KC_BASE_URL}/admin/realms/${TARGET_REALM}/users`;

    const userPayload = {
      username,
      enabled: true,
      firstName,
      lastName,
      email,
      attributes: { direccion, telefono },
      credentials: [{ type: "password", value: password, temporary: false }],
    };

    const createRes = await fetch(createUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userPayload),
    });

    if (createRes.status === 201) {
      console.log("✅ Usuario creado:", username);
      return res.json({ ok: true, msg: "Usuario creado correctamente 🎉" });
    } else {
      const errText = await createRes.text();
      console.error("❌ Error creando usuario:", errText);
      return res
        .status(createRes.status)
        .json({ ok: false, error: "Error creando usuario", detalle: errText });
    }
  } catch (err) {
    console.error("🔥 Excepción:", err);
    res.status(500).json({ error: "Excepción", detalle: err.message });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend escuchando en http://localhost:${PORT}`);
});
