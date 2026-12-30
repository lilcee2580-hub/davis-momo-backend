const BASE = "https://sandbox.momodeveloper.mtn.com";

async function getToken(type) {
  const isCollect = type === "collect";
  const user = isCollect ? process.env.COLLECTION_USER_ID : process.env.DISBURSEMENT_USER_ID;
  const key = isCollect ? process.env.COLLECTION_API_KEY : process.env.DISBURSEMENT_API_KEY;
  const sub = isCollect ? process.env.COLLECTION_PRIMARY_KEY : process.env.DISBURSEMENT_PRIMARY_KEY;
  const path = isCollect ? "collection" : "disbursement";
  const r = await fetch(${BASE}/${path}/token/, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(${user}:${key}).toString("base64"),
      "Ocp-Apim-Subscription-Key": sub
    }
  });
  const d = await r.json();
  if (!r.ok) throw new Error(JSON.stringify(d));
  return { token: d.access_token, sub, path };
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  if (req.method === "OPTIONS") return res.status(200).end();
  try {
    const { action, amount, phone, referenceId } = req.body || {};
    const type = action === "send" ? "send" : "collect";
    const { token, sub, path } = await getToken(type);
    const headers = {
      Authorization: Bearer ${token},
      "X-Target-Environment": "sandbox",
      "Ocp-Apim-Subscription-Key": sub,
      "Content-Type": "application/json"
    };
    if (action === "status") {
      const endpoint = type === "collect" ? "requesttopay" : "transfer";
      const r = await fetch(${BASE}/${path}/v1_0/${endpoint}/${referenceId}, { headers });
      return res.status(r.status).json(await r.json());
    }
    const ref = crypto.randomUUID();
    headers["X-Reference-Id"] = ref;
    const isCollect = action === "collect";
    const body = isCollect ? {
      amount: String(amount), currency: "EUR", externalId: ref,
      payer: { partyIdType: "MSISDN", partyId: phone },
      payerMessage: "Davis Rescue Center", payeeNote: "Thank you"
    } : {
      amount: String(amount), currency: "EUR", externalId: ref,
      payee: { partyIdType: "MSISDN", partyId: phone },
      payerMessage: "Davis Rescue Center", payeeNote: "Payment"
    };
    const endpoint = isCollect ? "requesttopay" : "transfer";
    const r = await fetch(${BASE}/${path}/v1_0/${endpoint}, {
      method: "POST", headers, body: JSON.stringify(body)
    });
    return res.status(r.status).json({ referenceId: ref, status: r.status });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
