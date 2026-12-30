const BASE = "https://sandbox.momodeveloper.mtn.com";
async function getToken(type) {
  const isCollect = type === "collect";
  const user = isCollect ? process.env.COLLECTION_USER_ID : process.env.DISBURSEMENT_USER_ID;
  const key = isCollect ? process.env.COLLECTION_API_KEY : process.env.DISBURSEMENT_API_KEY;
  const sub = isCollect ? process.env.COLLECTION_PRIMARY_KEY : process.env.DISBURSEMENT_PRIMARY_KEY;
  const path = isCollect ? "collection" : "disbursement";
  const r = await fetch(BASE + "/" + path + "/token/", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(user + ":" + key).toString("base64"),
      "Ocp-Apim-Subscription-Key": sub
    }
  });
  const d = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(d));
  return { token: d.access_token, sub: sub, path: path };
}
export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  try {
    const action = req.body.action;
    const amount = req.body.amount;
    const phone = req.body.phone;
    const type = action === "send" ? "send" : "collect";
    const t = await getToken(type);
    const headers = {
      Authorization: "Bearer " + t.token,
      "X-Target-Environment": "sandbox",
      "Ocp-Apim-Subscription-Key": t.sub,
      "Content-Type": "application/json"
    };
    const ref = crypto.randomUUID();
    headers["X-Reference-Id"] = ref;
    const isCollect = action === "collect";
    const party = { partyIdType: "MSISDN", partyId: phone };
    const body = isCollect
      ? { amount: String(amount), currency: "EUR", externalId: ref, payer: party, payerMessage: "Davis Rescue Center", payeeNote: "Thank you" }
      : { amount: String(amount), currency: "EUR", externalId: ref, payee: party, payerMessage: "Davis Rescue Center", payeeNote: "Payment" };
    const endpoint = isCollect ? "requesttopay" : "transfer";
    const r = await fetch(BASE + "/" + t.path + "/v1_0/" + endpoint, {
      method: "POST", headers: headers, body: JSON.stringify(body)
    });
    const text = await r.text();
    return res.status(200).json({ referenceId: ref, mtnStatus: r.status, mtnReply: text });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
