// Passcode gate untuk Workspace SIHALAL P3H (LP3H Darussunah).
// Menahan SEMUA permintaan ke situs ini sampai pengunjung memasukkan passcode yang benar.
// Setelah benar, disimpan cookie bertanda-tangan (HMAC) selama 30 hari di browser itu saja.
//
// WAJIB diatur di Netlify: Site settings -> Environment variables
//   P3H_PASSCODE       -> passcode yang diketik P3H (ganti kapan saja, tidak perlu deploy ulang)
//   P3H_COOKIE_SECRET  -> kunci rahasia untuk menandatangani cookie (sekali diisi, jangan diubah lagi
//                          kecuali ingin memaksa semua orang login ulang)
//
// Nilai AWAL yang disarankan (silakan ganti sendiri di Netlify dashboard):
//   P3H_PASSCODE      = DARUSSUNAH2026
//   P3H_COOKIE_SECRET = (generate sendiri string acak panjang, atau pakai yang dari Claude)

const COOKIE_NAME = "p3h_gate";
const COOKIE_MAX_AGE_DAYS = 30;
const GATE_PATH = "/__gate";

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, "0")).join("");
}

async function makeCookieValue(secret) {
  const expiresAt = Date.now() + COOKIE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(expiresAt);
  const sig = await hmac(secret, payload);
  return `${payload}.${sig}`;
}

async function cookieIsValid(value, secret) {
  if (!value) return false;
  const [payload, sig] = value.split(".");
  if (!payload || !sig) return false;
  if (Number(payload) < Date.now()) return false;
  const expected = await hmac(secret, payload);
  return timingSafeEqual(sig, expected);
}

function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  const match = header.split(";").map(s => s.trim()).find(s => s.startsWith(name + "="));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

function loginPage(message = "") {
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Masuk - Workspace SIHALAL P3H</title>
<style>
  body{font-family:system-ui,sans-serif;background:#0b1e3d;color:#0b1e3d;min-height:100vh;
    display:flex;align-items:center;justify-content:center;margin:0;padding:16px;}
  .box{background:#fff;border-radius:16px;padding:32px;max-width:360px;width:100%;
    box-shadow:0 10px 30px rgba(0,0,0,.3);}
  h1{font-size:18px;margin:0 0 4px;color:#0b1e3d;}
  p{font-size:13px;color:#475569;margin:0 0 20px;}
  input{width:100%;box-sizing:border-box;padding:12px 14px;border-radius:10px;
    border:1px solid #cbd5e1;font-size:15px;margin-bottom:12px;}
  button{width:100%;padding:12px;border-radius:10px;border:none;background:#0b1e3d;
    color:#fff;font-weight:700;font-size:15px;cursor:pointer;}
  .err{color:#b91c1c;font-size:13px;margin:-6px 0 12px;}
</style></head>
<body>
  <div class="box">
    <h1>Workspace SIHALAL P3H</h1>
    <p>Khusus internal LP3H Darussunah. Masukkan passcode untuk melanjutkan.</p>
    <form method="POST" action="${GATE_PATH}">
      <input type="hidden" name="redirect" value="">
      <input type="password" name="passcode" placeholder="Passcode" autofocus required>
      ${message ? `<div class="err">${message}</div>` : ""}
      <button type="submit">Masuk</button>
    </form>
  </div>
  <script>
    document.querySelector('input[name=redirect]').value = location.pathname + location.search;
  </script>
</body></html>`;
}

export default async (request, context) => {
  const url = new URL(request.url);
  const passcode = Netlify.env.get("P3H_PASSCODE");
  const secret = Netlify.env.get("P3H_COOKIE_SECRET");

  if (!passcode || !secret) {
    return new Response(
      "Konfigurasi gate belum lengkap: set P3H_PASSCODE dan P3H_COOKIE_SECRET di Netlify Environment variables.",
      { status: 500 }
    );
  }

  // Proses submit passcode
  if (request.method === "POST" && url.pathname === GATE_PATH) {
    const form = await request.formData();
    const entered = String(form.get("passcode") || "");
    const redirect = String(form.get("redirect") || "/");
    if (timingSafeEqual(entered, passcode)) {
      const cookieValue = await makeCookieValue(secret);
      const headers = new Headers();
      headers.set("location", redirect.startsWith("/") ? redirect : "/");
      headers.append(
        "set-cookie",
        `${COOKIE_NAME}=${encodeURIComponent(cookieValue)}; Path=/; Max-Age=${COOKIE_MAX_AGE_DAYS * 86400}; HttpOnly; Secure; SameSite=Lax`
      );
      return new Response(null, { status: 303, headers });
    }
    return new Response(loginPage("Passcode salah, coba lagi."), {
      status: 401,
      headers: { "content-type": "text/html; charset=utf-8" },
    });
  }

  // Sudah punya cookie valid -> lanjutkan ke situs asli
  const cookie = getCookie(request, COOKIE_NAME);
  if (await cookieIsValid(cookie, secret)) {
    return context.next();
  }

  // Belum login -> tampilkan halaman passcode, apa pun path yang diminta
  return new Response(loginPage(), {
    status: 401,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
};
