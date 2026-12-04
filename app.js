/**
 * SmartMart AI — Interactive UI Controller & Offline SVG Chart Renderer
 */

(() => {
  const {
    PRODUCTS,
    DEFAULT_BASKETS,
    forecastDemand,
    optimizeDynamicPrice,
    mineAssociationRules,
    predictDayTraffic,
    analyzeShelfCanvas,
    askAssistant
  } = SmartMartAI;

  let baskets = [...DEFAULT_BASKETS];

  // ---- Navigation ----
  const viewTitles = {
    overview: ["لوحة التحكم الذكية — SmartMart AI", "نظرة حية على أداء السوبر ماركت وقرارات محركات الذكاء الاصطناعي الخمسة"],
    forecast: ["التنبؤ بالطلب والمخزون", "توقع المبيعات لـ 7 أيام قادمة عبر الانحدار الخطي والموسمية الأسبوعية"],
    pricing: ["التسعير الديناميكي ومنع الهدر", "تحسين الخصومات تلقائياً للمنتجات القريبة من انتهاء الصلاحية"],
    basket: ["تحليل سلة المشتريات (Apriori)", "اكتشاف المنتجات التي تُشترى معاً لزيادة قيمة الفاتورة وتنظيم الرفوف"],
    queue: ["توقع الزحام وإدارة الكاشيرات", "جدولة الكاشيرات الذكية لتقليل طوابير الانتظار في أوقات الذروة"],
    vision: ["فحص الرفوف بالرؤية الحاسوبية", "كشف الفراغات ونقص البضاعة على الرفوف وتنبيه العمال فورياً"],
    assistant: ["المساعد الذكي للإدارة", "اسأل الذكاء الاصطناعي للحصول على توصيات فورية مبنية على بيانات المتجر"]
  };

  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".view").forEach(v => v.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.dataset.view;
      document.getElementById(`view-${target}`).classList.add("active");
      document.getElementById("viewTitle").textContent = viewTitles[target][0];
      document.getElementById("viewSubtitle").textContent = viewTitles[target][1];
    });
  });

  // ---- Helper: Simple Responsive SVG Bar Chart ----
  function renderBarChart(containerId, items, { valueKey = "value", labelKey = "label", color = "#38bdf8", unit = "" } = {}) {
    const el = document.getElementById(containerId);
    const maxVal = Math.max(...items.map(i => i[valueKey]), 1);
    const w = 640;
    const h = 230;
    const padBottom = 34;
    const padTop = 26;
    const chartH = h - padBottom - padTop;
    const barGap = 12;
    const barW = Math.max(18, (w - 40 - barGap * (items.length - 1)) / items.length);

    const bars = items.map((item, idx) => {
      const val = item[valueKey];
      const bh = Math.max(4, (val / maxVal) * chartH);
      const x = 20 + idx * (barW + barGap);
      const y = padTop + (chartH - bh);
      const fill = item.color || color;
      return `
        <g>
          <rect x="${x}" y="${y}" width="${barW}" height="${bh}" rx="6" fill="${fill}" opacity="0.9" />
          <text x="${x + barW / 2}" y="${y - 7}" text-anchor="middle" fill="#f1f5f9" font-size="11" font-weight="bold">${val}${unit}</text>
          <text x="${x + barW / 2}" y="${h - 10}" text-anchor="middle" fill="#94a3b8" font-size="11">${item[labelKey]}</text>
        </g>
      `;
    }).join("");

    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="100%" height="230">${bars}</svg>`;
  }

  // ---- 1. Overview ----
  function renderOverview() {
    const alertsEl = document.getElementById("overviewAlerts");
    const tableEl = document.getElementById("overviewProductsTable");
    const alerts = [];

    tableEl.innerHTML = PRODUCTS.map(p => {
      const fc = forecastDemand(p.history, 7);
      const avgDaily = p.history.reduce((a, b) => a + b, 0) / p.history.length;
      const pricing = optimizeDynamicPrice({
        basePrice: p.price,
        costPrice: p.cost,
        stockQty: p.stock,
        avgDailySales: avgDaily,
        daysToExpiry: p.daysToExpiry
      });

      let decision = `<span class="tag success">مخزون متوازن</span>`;
      if (p.daysToExpiry <= 3 && pricing.discountPct > 0) {
        decision = `<span class="tag warning">خصم ذكي ${pricing.discountPct}% فوراً</span>`;
        alerts.push({
          title: `خطر صلاحية: ${p.name} (متبقي ${p.daysToExpiry} أيام)`,
          action: `تطبيق خصم ${pricing.discountPct}% (${pricing.newPrice} ج.م)`,
          badge: "warning"
        });
      } else if (p.stock < fc.total7Days * 0.45) {
        decision = `<span class="tag danger">أمر إعادة طلب عاجل</span>`;
        alerts.push({
          title: `نقص مخزون متوقع: ${p.name}`,
          action: `اطلب ${Math.max(30, fc.total7Days - p.stock)} وحدة`,
          badge: "danger"
        });
      }

      return `
        <tr>
          <td><strong>${p.name}</strong></td>
          <td>${p.category}</td>
          <td>${p.stock} وحدة</td>
          <td>${p.daysToExpiry} يوم</td>
          <td>${fc.total7Days} وحدة</td>
          <td>${decision}</td>
        </tr>
      `;
    }).join("");

    alertsEl.innerHTML = alerts.map(a => `
      <div class="alert-item">
        <div>
          <div style="font-weight:600;font-size:0.92rem;">${a.title}</div>
          <div style="font-size:0.82rem;color:var(--text-muted);">${a.action}</div>
        </div>
        <span class="tag ${a.badge}">AI توصية</span>
      </div>
    `).join("");

    renderBarChart("impactChart", [
      { label: "الهدر قبل AI", value: 24, color: "#ef4444" },
      { label: "الهدر بعد AI", value: 15, color: "#22c55e" },
      { label: "انتظار قبل", value: 9, color: "#f59e0b" },
      { label: "انتظار بعد", value: 3, color: "#38bdf8" },
      { label: "نمو الفاتورة", value: 19, color: "#a855f7" }
    ], { unit: "%" });
  }

  // ---- 2. Demand Forecasting ----
  const forecastSelect = document.getElementById("forecastProduct");
  PRODUCTS.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} (${p.category})`;
    forecastSelect.appendChild(opt);
  });

  function updateForecast() {
    const prod = PRODUCTS.find(p => p.id === forecastSelect.value) || PRODUCTS[0];
    const fc = forecastDemand(prod.history, 7);

    document.getElementById("forecastStockInfo").textContent = `${prod.stock} وحدة (الطلب 7 أيام: ${fc.total7Days})`;
    const needsReorder = prod.stock < fc.total7Days * 0.5;
    document.getElementById("forecastReorderBadge").innerHTML = needsReorder
      ? `<span class="tag danger">أمر شراء عاجل: +${fc.total7Days - prod.stock} وحدة</span>`
      : `<span class="tag success">المخزون كافٍ للأيام القادمة</span>`;

    renderBarChart(
      "forecastChart",
      fc.predictions.map(d => ({ label: d.day, value: d.predicted })),
      { color: "#38bdf8" }
    );

    document.getElementById("forecastTable").innerHTML = fc.predictions.map(d => `
      <tr>
        <td><strong>${d.day}</strong></td>
        <td>${d.predicted} وحدة</td>
        <td>${d.lower}</td>
        <td>${d.upper}</td>
      </tr>
    `).join("");
  }
  forecastSelect.addEventListener("change", updateForecast);

  // ---- 3. Dynamic Pricing ----
  const pricingSelect = document.getElementById("pricingProduct");
  const pricingDays = document.getElementById("pricingDays");
  const pricingStock = document.getElementById("pricingStock");

  PRODUCTS.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = `${p.name} — السعر الأساسي ${p.price} ج.م`;
    pricingSelect.appendChild(opt);
  });

  function updatePricing() {
    const prod = PRODUCTS.find(p => p.id === pricingSelect.value) || PRODUCTS[0];
    const days = Number(pricingDays.value);
    const stock = Number(pricingStock.value);
    document.getElementById("daysVal").textContent = days;
    document.getElementById("stockVal").textContent = stock;

    const avgDaily = prod.history.reduce((a, b) => a + b, 0) / prod.history.length;
    const res = optimizeDynamicPrice({
      basePrice: prod.price,
      costPrice: prod.cost,
      stockQty: stock,
      avgDailySales: avgDaily,
      daysToExpiry: days
    });

    document.getElementById("pricingResults").innerHTML = `
      <div class="kpi-card warning">
        <div class="kpi-label">الخصم الأمثل المقترح</div>
        <div class="kpi-value">${res.discountPct}%</div>
        <div class="kpi-sub">السعر الجديد: ${res.newPrice} ج.م (بدلاً من ${prod.price})</div>
      </div>
      <div class="kpi-card success">
        <div class="kpi-label">الكمية المتوقع بيعها</div>
        <div class="kpi-value">${res.expectedSold} / ${stock}</div>
        <div class="kpi-sub">تم إنقاذ ${res.wasteReducedUnits} وحدة من التلف</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">الإيراد المتوقع</div>
        <div class="kpi-value">${res.expectedRevenue} ج.م</div>
        <div class="kpi-sub">مكسب إضافي vs بدون خصم: ${res.savedRevenue >= 0 ? "+" : ""}${res.savedRevenue} ج.م</div>
      </div>
      <div class="kpi-card accent">
        <div class="kpi-label">مستوى خطر التلف</div>
        <div class="kpi-value" style="font-size:1.3rem;">${res.riskLevel}</div>
        <div class="kpi-sub">هدر متبقي متوقع: ${res.expectedWaste} وحدة</div>
      </div>
    `;
  }
  pricingSelect.addEventListener("change", updatePricing);
  pricingDays.addEventListener("input", updatePricing);
  pricingStock.addEventListener("input", updatePricing);

  // ---- 4. Market Basket Analysis ----
  function renderBasket() {
    document.getElementById("basketCount").textContent = baskets.length;
    const rules = mineAssociationRules(baskets, 0.06, 0.4);
    document.getElementById("basketRulesTable").innerHTML = rules.slice(0, 12).map(r => `
      <tr>
        <td><strong>${r.ifBuys}</strong></td>
        <td><span class="tag success">${r.thenRecommends}</span></td>
        <td>${r.support}%</td>
        <td>${r.confidence}%</td>
        <td><strong>${r.lift}x</strong></td>
      </tr>
    `).join("");
  }

  document.getElementById("addBasketBtn").addEventListener("click", () => {
    const input = document.getElementById("newBasketInput");
    const items = input.value.split(/[,،]/).map(s => s.trim()).filter(Boolean);
    if (items.length >= 2) {
      for (let i = 0; i < 8; i++) baskets.push(items); // weight new pattern slightly for demo visibility
      input.value = "";
      renderBasket();
    }
  });

  // ---- 5. Queue & Cashier Staffing ----
  const queueDaySelect = document.getElementById("queueDayType");
  function renderQueue() {
    const data = predictDayTraffic(queueDaySelect.value);
    renderBarChart(
      "queueChart",
      data.map(d => ({
        label: d.hour,
        value: d.customers,
        color: d.customers >= 150 ? "#ef4444" : d.customers >= 95 ? "#f59e0b" : "#38bdf8"
      }))
    );

    document.getElementById("queueTable").innerHTML = data.map(d => {
      const cls = d.customers >= 150 ? "danger" : d.customers >= 95 ? "warning" : "success";
      return `
        <tr>
          <td><strong>${d.hour}</strong></td>
          <td>${d.customers} عميل</td>
          <td><strong>${d.lanes} كاشير</strong></td>
          <td>${d.waitMin} دقيقة</td>
          <td><span class="tag ${cls}">${d.status}</span></td>
        </tr>
      `;
    }).join("");
  }
  queueDaySelect.addEventListener("change", renderQueue);

  // ---- 6. Computer Vision Shelf Simulator ----
  const shelfCanvas = document.getElementById("shelfCanvas");
  const sCtx = shelfCanvas.getContext("2d");

  function drawShelfScene(emptyIndices) {
    const w = shelfCanvas.width;
    const h = shelfCanvas.height;
    sCtx.fillStyle = "#1e293b";
    sCtx.fillRect(0, 0, w, h);

    const rows = 3;
    const cols = 5;
    const cellW = w / cols;
    const cellH = h / rows;
    const palette = ["#38bdf8", "#f97316", "#22c55e", "#eab308", "#ec4899", "#a855f7"];

    for (let r = 0; r < rows; r++) {
      // Shelf wooden/metal bar
      sCtx.fillStyle = "#475569";
      sCtx.fillRect(0, (r + 1) * cellH - 8, w, 8);

      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        const x = c * cellW;
        const y = r * cellH;

        if (emptyIndices.includes(idx)) {
          // Empty dark recess
          sCtx.fillStyle = "#0f172a";
          sCtx.fillRect(x + 6, y + 6, cellW - 12, cellH - 16);
        } else {
          // Draw colorful product boxes/bottles with labels (high texture variance)
          const color = palette[(idx * 2 + r) % palette.length];
          for (let b = 0; b < 3; b++) {
            const bx = x + 12 + b * 32;
            const by = y + 22 + (b % 2) * 4;
            sCtx.fillStyle = color;
            sCtx.fillRect(bx, by, 26, cellH - 34 - (b % 2) * 4);
            sCtx.fillStyle = "#ffffff";
            sCtx.fillRect(bx + 4, by + 18, 18, 16);
            sCtx.fillStyle = "#0f172a";
            sCtx.fillRect(bx + 6, by + 23, 14, 4);
          }
        }
      }
    }
  }

  function runShelfVision() {
    const result = analyzeShelfCanvas(shelfCanvas);
    // Draw AI bounding boxes over detected empty shelf gaps
    sCtx.strokeStyle = "#ef4444";
    sCtx.lineWidth = 3;
    sCtx.font = "bold 12px Tahoma";

    result.gaps.forEach(g => {
      sCtx.strokeRect(g.x, g.y, g.w, g.h);
      sCtx.fillStyle = "rgba(239, 68, 68, 0.85)";
      sCtx.fillRect(g.x, g.y, 92, 20);
      sCtx.fillStyle = "#ffffff";
      sCtx.fillText(`فراغ (${g.confidence}%)`, g.x + 8, g.y + 14);
    });

    document.getElementById("visionFillRate").textContent = `${result.fillRate}%`;
    document.getElementById("visionGapCount").textContent = `${result.emptySlots}`;

    const reportEl = document.getElementById("visionReport");
    if (result.emptySlots === 0) {
      reportEl.innerHTML = `<span class="tag success">الرف ممتلئ بالكامل (100%) — لا يوجد نقص.</span>`;
    } else {
      const coords = result.gaps.map(g => `• صف ${g.row} - عمود ${g.col} (ثقة ${g.confidence}%)`).join("<br>");
      reportEl.innerHTML = `
        <strong style="color:#f87171;">⚠️ تم اكتشاف ${result.emptySlots} فراغات على الرف!</strong><br>
        تم إرسال تنبيه تلقائي لعامل المخزن لإعادة التعبئة في المواقع:<br>${coords}
      `;
    }
  }

  document.getElementById("sceneNormalBtn").addEventListener("click", () => drawShelfScene([2, 7, 13]));
  document.getElementById("sceneBusyBtn").addEventListener("click", () => drawShelfScene([1, 3, 6, 8, 11, 14]));
  document.getElementById("sceneFullBtn").addEventListener("click", () => drawShelfScene([]));
  document.getElementById("runVisionBtn").addEventListener("click", runShelfVision);

  // ---- 7. AI Assistant ----
  const chatBox = document.getElementById("chatBox");
  const chatInput = document.getElementById("chatInput");

  function addMessage(text, sender = "bot") {
    const div = document.createElement("div");
    div.className = `msg ${sender}`;
    div.textContent = text;
    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
  }

  function handleChat(question) {
    const q = question.trim();
    if (!q) return;
    addMessage(q, "user");
    const reply = askAssistant(q, baskets);
    setTimeout(() => addMessage(reply, "bot"), 180);
    chatInput.value = "";
  }

  document.getElementById("sendChatBtn").addEventListener("click", () => handleChat(chatInput.value));
  chatInput.addEventListener("keydown", e => {
    if (e.key === "Enter") handleChat(chatInput.value);
  });
  document.querySelectorAll(".chip").forEach(chip => {
    chip.addEventListener("click", () => handleChat(chip.textContent));
  });

  // ---- Initial Render ----
  renderOverview();
  updateForecast();
  updatePricing();
  renderBasket();
  renderQueue();
  drawShelfScene([2, 7, 13]);
  runShelfVision();
  addMessage("أهلاً بك! أنا المساعد الذكي لنظام SmartMart AI. اختر سؤالاً من الأعلى أو اكتب استفسارك وسأحلل بيانات المتجر فوراً.");
})();
