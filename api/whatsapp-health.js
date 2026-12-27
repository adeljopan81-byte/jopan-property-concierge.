// Temporary one-shot diagnostic for JOPAN AI Gateway. Remove after verification.
const MODEL = "nvidia/nemotron-3.5-lightning-free";
const hits = new Map();
module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.statusCode = 405; return res.end(JSON.stringify({error:"method_not_allowed"})); }
  const ip = String(req.headers["x-forwarded-for"] || "unknown").split(",")[0];
  const now = Date.now();
  if (hits.has(ip) && now - hits.get(ip) < 300000) { res.statusCode=429; return res.end(JSON.stringify({error:"probe_rate_limited"})); }
  hits.set(ip, now);
  const h = req.headers["x-vercel-oidc-token"];
  const token = (Array.isArray(h) ? h[0] : h) || process.env.AI_GATEWAY_API_KEY;
  if (!token) { res.statusCode=503; return res.end(JSON.stringify({stage:"auth",error:"no_gateway_credential"})); }
  try {
    const upstream = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method:"POST",
      headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
      body:JSON.stringify({model:MODEL,max_tokens:24,temperature:0,messages:[{role:"user",content:"Reply with exactly JOPAN_OK"}]})
    });
    const raw = await upstream.text();
    let data={}; try { data=JSON.parse(raw); } catch {}
    if (!upstream.ok) {
      res.statusCode=502;
      const message = String((data.error && (data.error.message || data.error.code)) || data.message || raw || "upstream_error").slice(0,300);
      return res.end(JSON.stringify({stage:"gateway",gateway_status:upstream.status,error:message}));
    }
    const reply = String(data.choices?.[0]?.message?.content || "").trim();
    if (!reply) { res.statusCode=502; return res.end(JSON.stringify({stage:"response",gateway_status:upstream.status,error:"empty_model_reply"})); }
    return res.end(JSON.stringify({ok:true,stage:"complete",model:MODEL,reply}));
  } catch (e) {
    res.statusCode=502;
    return res.end(JSON.stringify({stage:"network",error:String(e && e.message || e).slice(0,240)}));
  }
};
