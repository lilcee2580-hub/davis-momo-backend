const BASE = "https://sandbox.momodeveloper.mtn.com";
export default async function handler(req, res) {
  try {
    const type = req.query.type === "disbursement" ? "DISBURSEMENT" : "COLLECTION";
    const sub = process.env[type + "_PRIMARY_KEY"];
    const userId = crypto.randomUUID();
    let r = await fetch(BASE + "/v1_0/apiuser", {
      method: "POST",
      headers: { "X-Reference-Id": userId, "Ocp-Apim-Subscription-Key": sub, "Content-Type": "application/json" },
      body: JSON.stringify({ providerCallbackHost: "davis-momo-backend.vercel.app" })
    });
    if (r.status !== 201) return res.json({ step: "create user", status: r.status, reply: await r.text() });
    r = await fetch(BASE + "/v1_0/apiuser/" + userId + "/apikey", {
      method: "POST",
      headers: { "Ocp-Apim-Subscription-Key": sub }
    });
    const d = await r.json();
    return res.json({ userId: userId, apiKey: d.apiKey, status: r.status });
  } catch (e) { return res.json({ error: e.message }); }
}
