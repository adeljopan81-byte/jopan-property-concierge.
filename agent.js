// JOPAN Property Concierge — live AI conversation client.
(() => {
  const $ = (id) => document.getElementById(id);
  const translations = {
    ar: {
      welcome: "مرحباً بك. أنا موظف JOPAN العقاري الذكي. أخبرني كيف يمكنني مساعدتك في رحلتك العقارية في دبي؟",
      placeholder: "اكتب رسالتك هنا…",
      thinking: "أفكر في أفضل إجابة…",
      failed: "تعذر الاتصال بالموظف الذكي الآن. حاول مرة أخرى بعد قليل.",
      saved: "تم حفظ الطلب.",
      start: "بدء محادثة جديدة",
      status: "موظفك العقاري الذكي متصل",
      disclaimer: "تصور مستقل من JOPAN، غير متصل بشركة Harbor Real Estate."
    },
    en: {
      welcome: "Welcome. I'm JOPAN's AI property concierge. Tell me how I can help with your property plans in Dubai.",
      placeholder: "Type your message…",
      thinking: "Thinking…",
      failed: "The AI concierge is temporarily unavailable. Please try again shortly.",
      saved: "Brief saved.",
      start: "Start a new conversation",
      status: "Your AI property concierge is online",
      disclaimer: "Independent JOPAN concept. Not connected to Harbor Real Estate."
    }
  };
  let lang = "ar";
  let history = [];
  let contact = "";
  let busy = false;
  const t = (key) => translations[lang][key];

  function addMessage(text, who = "bot") {
    const el = document.createElement("div");
    el.className = "message " + who;
    el.textContent = text;
    $("chatMessages").appendChild(el);
    $("chatMessages").scrollTop = $("chatMessages").scrollHeight;
    return el;
  }
  function setStatus() {
    const status = document.querySelector("#concierge .chat-context small span");
    if (status) status.textContent = t("status");
    const disclaimer = document.querySelector(".chat-disclaimer");
    if (disclaimer) disclaimer.textContent = t("disclaimer");
    $("chatInput").placeholder = t("placeholder");
    $("languageToggle").textContent = lang === "ar" ? "EN" : "العربية";
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.body.classList.toggle("rtl", lang === "ar");
  }
  function reset() {
    history = [];
    contact = "";
    $("chatMessages").innerHTML = "";
    $("chatOptions").innerHTML = "";
    $("chatInput").disabled = false;
    $("chatInput").value = "";
    setStatus();
    addMessage(t("welcome"));
  }
  function extractContact(text) {
    const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const phone = text.match(/(?:\+?\d[\d\s().-]{6,}\d)/);
    if (email) return email[0].trim();
    if (phone) return phone[0].trim();
    return "";
  }
  async function send(text) {
    if (busy || !text.trim()) return;
    const userText = text.trim();
    const found = extractContact(userText);
    if (found) contact = found;
    addMessage(userText, "user");
    history.push({ role: "user", content: userText });
    $("chatInput").value = "";
    $("chatInput").disabled = true;
    busy = true;
    const thinking = addMessage(t("thinking"));
    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang, messages: history, contact, website: $("website").value })
      });
      const result = await response.json().catch(() => ({}));
      thinking.remove();
      if (!response.ok || !result.reply) throw new Error(result.error || "request_failed");
      addMessage(result.reply);
      history.push({ role: "assistant", content: result.reply });
      if (result.saved) {
        $("chatOptions").innerHTML = "";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "option-button";
        button.textContent = t("start");
        button.addEventListener("click", reset);
        $("chatOptions").appendChild(button);
        history = [];
        contact = "";
      }
    } catch {
      thinking.remove();
      addMessage(t("failed"));
      history.pop();
    } finally {
      busy = false;
      $("chatInput").disabled = false;
      $("chatInput").focus();
    }
  }
  $("chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    send($("chatInput").value);
  });
  $("languageToggle").addEventListener("click", () => {
    lang = lang === "ar" ? "en" : "ar";
    setStatus();
    if (!history.length) {
      $("chatMessages").innerHTML = "";
      addMessage(t("welcome"));
    }
  });
  $("resetChat").addEventListener("click", reset);
  reset();
})();
