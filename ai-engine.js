/**
 * SmartMart AI — Client-Side AI & Machine Learning Engine
 * Runs 100% offline in the browser with real mathematical models:
 * 1. Demand Forecasting (OLS Linear Regression + Day-of-Week Seasonality)
 * 2. Dynamic Pricing Optimizer (Price Elasticity + Spoilage Risk Minimization)
 * 3. Market Basket Analysis (Apriori Association Rules: Support, Confidence, Lift)
 * 4. Smart Queue & Cashier Staffing Predictor (Queueing Theory Utilization)
 * 5. Computer Vision Shelf Gap Detector (Canvas Pixel Luminance/Entropy Grid Analysis)
 */

const SmartMartAI = (() => {
  // ---- Sample Supermarket Catalog & Historical 21-Day Sales ----
  const PRODUCTS = [
    {
      id: "milk",
      name: "حليب طازج 1 لتر",
      category: "ألبان",
      price: 45,
      cost: 32,
      stock: 68,
      daysToExpiry: 3,
      reorderPoint: 90,
      history: [42, 45, 48, 44, 52, 68, 63, 45, 47, 50, 48, 55, 72, 66, 49, 51, 53, 50, 59, 76, 70]
    },
    {
      id: "bread",
      name: "خبز توست طازج",
      category: "مخبوزات",
      price: 35,
      cost: 22,
      stock: 55,
      daysToExpiry: 2,
      reorderPoint: 70,
      history: [30, 32, 31, 35, 42, 54, 50, 33, 35, 34, 37, 45, 58, 53, 36, 38, 37, 40, 48, 61, 57]
    },
    {
      id: "yogurt",
      name: "زبادي يوناني طبيعي",
      category: "ألبان",
      price: 28,
      cost: 18,
      stock: 95,
      daysToExpiry: 4,
      reorderPoint: 60,
      history: [18, 20, 19, 22, 25, 34, 30, 19, 21, 22, 23, 27, 36, 32, 21, 23, 24, 25, 29, 38, 35]
    },
    {
      id: "chicken",
      name: "صدور دجاج مبردة 1 كجم",
      category: "لحوم ودواجن",
      price: 195,
      cost: 155,
      stock: 42,
      daysToExpiry: 2,
      reorderPoint: 50,
      history: [14, 15, 16, 15, 21, 29, 26, 15, 17, 16, 18, 23, 31, 28, 17, 18, 19, 20, 25, 33, 30]
    },
    {
      id: "pasta",
      name: "مكرونة إيطالي 500 جم",
      category: "بقالة جافة",
      price: 26,
      cost: 17,
      stock: 180,
      daysToExpiry: 180,
      reorderPoint: 100,
      history: [24, 26, 25, 27, 32, 41, 38, 25, 28, 27, 29, 34, 44, 40, 27, 29, 28, 31, 36, 46, 42]
    },
    {
      id: "coffee",
      name: "قهوة سريعة التحضير 200 جم",
      category: "مشروبات",
      price: 160,
      cost: 118,
      stock: 34,
      daysToExpiry: 240,
      reorderPoint: 45,
      history: [10, 11, 12, 11, 14, 19, 17, 11, 12, 13, 12, 15, 21, 18, 13, 14, 14, 15, 17, 23, 20]
    }
  ];

  // ---- 1. Demand Forecasting (Linear Regression + Day-of-Week Seasonality) ----
  function forecastDemand(history, horizon = 7) {
    const n = history.length;
    const xMean = (n - 1) / 2;
    const yMean = history.reduce((a, b) => a + b, 0) / n;

    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (i - xMean) * (history[i] - yMean);
      den += (i - xMean) ** 2;
    }
    const slope = den !== 0 ? num / den : 0;
    const intercept = yMean - slope * xMean;

    const buckets = Array.from({ length: 7 }, () => []);
    for (let i = 0; i < n; i++) {
      const trend = Math.max(1, intercept + slope * i);
      buckets[i % 7].push(history[i] / trend);
    }
    const seasonal = buckets.map(b =>
      b.length ? b.reduce((a, c) => a + c, 0) / b.length : 1
    );

    const daysAr = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
    const predictions = [];
    let total = 0;

    for (let step = 0; step < horizon; step++) {
      const idx = n + step;
      const trend = Math.max(1, intercept + slope * idx);
      const val = Math.max(1, Math.round(trend * seasonal[idx % 7]));
      total += val;
      predictions.push({
        day: daysAr[idx % 7],
        predicted: val,
        lower: Math.max(0, Math.round(val * 0.88)),
        upper: Math.round(val * 1.12)
      });
    }

    return {
      slope: Number(slope.toFixed(2)),
      avgDaily: Number(yMean.toFixed(1)),
      total7Days: total,
      predictions
    };
  }

  // ---- 2. Dynamic Pricing & Expiry Optimization ----
  function optimizeDynamicPrice({ basePrice, costPrice, stockQty, avgDailySales, daysToExpiry }) {
    if (daysToExpiry <= 0) {
      return {
        discountPct: 0,
        newPrice: 0,
        expectedSold: 0,
        expectedWaste: stockQty,
        expectedRevenue: 0,
        baselineRevenue: 0,
        baselineWaste: stockQty,
        savedRevenue: 0,
        wasteReducedUnits: 0,
        riskLevel: "منتهي الصلاحية",
        riskClass: "danger"
      };
    }

    const elasticity = 2.2;
    const baselineSold = Math.min(stockQty, Math.round(avgDailySales * daysToExpiry));
    const baselineWaste = stockQty - baselineSold;
    const baselineRevenue = Number((baselineSold * basePrice).toFixed(2));

    let best = null;
    for (let discountPct = 0; discountPct <= 55; discountPct += 5) {
      const d = discountPct / 100;
      const newPrice = Number((basePrice * (1 - d)).toFixed(2));
      const multiplier = 1 + elasticity * d + 1.5 * d * d;
      const expectedDemand = avgDailySales * daysToExpiry * multiplier;
      const expectedSold = Math.min(stockQty, Math.round(expectedDemand));
      const expectedWaste = stockQty - expectedSold;
      const expectedRevenue = Number((expectedSold * newPrice).toFixed(2));
      const wastePenalty = expectedWaste * (costPrice * 0.18);
      const score = expectedRevenue - wastePenalty;

      if (!best || score > best.score) {
        best = {
          discountPct,
          newPrice,
          expectedSold,
          expectedWaste,
          expectedRevenue,
          baselineRevenue,
          baselineWaste,
          savedRevenue: Number((expectedRevenue - baselineRevenue).toFixed(2)),
          wasteReducedUnits: baselineWaste - expectedWaste,
          score
        };
      }
    }

    const wasteRatio = best.expectedWaste / Math.max(1, stockQty);
    if (daysToExpiry <= 2 || wasteRatio > 0.25) {
      best.riskLevel = "خطر تلف مرتفع";
      best.riskClass = "danger";
    } else if (daysToExpiry <= 5 || wasteRatio > 0.08) {
      best.riskLevel = "خطر متوسط";
      best.riskClass = "warning";
    } else {
      best.riskLevel = "آمن";
      best.riskClass = "success";
    }

    return best;
  }

  // ---- 3. Market Basket Analysis (Apriori Algorithm) ----
  const DEFAULT_BASKETS = (() => {
    const patterns = [
      ["حليب طازج", "خبز توست", "جبنة بيضاء", "بيض"],
      ["مكرونة", "صلصة طماطم", "زيت زيتون"],
      ["قهوة", "سكر", "حليب طازج"],
      ["شيبسي", "مشروب غازي", "شوكولاتة"],
      ["دجاج مبرد", "أرز بسمتي", "توابل"],
      ["زبادي", "عسل نحل", "شوفان"]
    ];
    const baskets = [];
    // Deterministic seeded dataset of 240 transactions
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i++) {
      const p = patterns[Math.floor(rand() * patterns.length)];
      const basket = p.filter(() => rand() > 0.16);
      if (rand() > 0.72) {
        const extra = patterns[Math.floor(rand() * patterns.length)][0];
        if (!basket.includes(extra)) basket.push(extra);
      }
      if (basket.length >= 2) baskets.push(basket);
    }
    return baskets;
  })();

  function mineAssociationRules(transactions, minSupport = 0.08, minConfidence = 0.45) {
    const total = transactions.length;
    if (!total) return [];

    const itemCounts = new Map();
    const pairCounts = new Map();

    for (const tx of transactions) {
      const unique = [...new Set(tx)].sort();
      for (const item of unique) {
        itemCounts.set(item, (itemCounts.get(item) || 0) + 1);
      }
      for (let i = 0; i < unique.length; i++) {
        for (let j = i + 1; j < unique.length; j++) {
          const key = `${unique[i]}|||${unique[j]}`;
          pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
        }
      }
    }

    const rules = [];
    for (const [key, countAB] of pairCounts.entries()) {
      const supportAB = countAB / total;
      if (supportAB < minSupport) continue;

      const [a, b] = key.split("|||");
      const pairs = [
        [a, b],
        [b, a]
      ];
      for (const [ant, cons] of pairs) {
        const supA = itemCounts.get(ant) / total;
        const supB = itemCounts.get(cons) / total;
        const confidence = supportAB / supA;
        const lift = confidence / supB;

        if (confidence >= minConfidence && lift > 1.05) {
          rules.push({
            ifBuys: ant,
            thenRecommends: cons,
            support: Number((supportAB * 100).toFixed(1)),
            confidence: Number((confidence * 100).toFixed(1)),
            lift: Number(lift.toFixed(2))
          });
        }
      }
    }

    return rules.sort((x, y) => y.lift - x.lift || y.confidence - x.confidence);
  }

  // ---- 4. Smart Queue & Cashier Staffing Predictor ----
  function predictDayTraffic(dayType = "weekday") {
    const baseHourly = [
      { hour: "9 ص", cust: 24 },
      { hour: "10 ص", cust: 38 },
      { hour: "11 ص", cust: 52 },
      { hour: "12 م", cust: 64 },
      { hour: "1 م", cust: 58 },
      { hour: "2 م", cust: 50 },
      { hour: "3 م", cust: 62 },
      { hour: "4 م", cust: 78 },
      { hour: "5 م", cust: 98 },
      { hour: "6 م", cust: 125 },
      { hour: "7 م", cust: 148 },
      { hour: "8 م", cust: 160 },
      { hour: "9 م", cust: 132 },
      { hour: "10 م", cust: 88 }
    ];

    const multiplier = dayType === "weekend" ? 1.32 : dayType === "payday" ? 1.55 : 1.0;
    const serviceRate = 22; // customers/hour per cashier

    return baseHourly.map(slot => {
      const customers = Math.round(slot.cust * multiplier);
      let lanes = 1;
      let waitMin = 0;
      let utilization = 0;

      for (let c = 1; c <= 14; c++) {
        const rho = customers / (c * serviceRate);
        if (rho < 0.82) {
          const estWait = Number(((rho / (1 - rho)) * (60 / serviceRate) * 0.45).toFixed(1));
          lanes = c;
          waitMin = estWait;
          utilization = Math.round(rho * 100);
          if (estWait <= 3.0) break;
        }
      }

      return {
        hour: slot.hour,
        customers,
        lanes,
        waitMin,
        utilization,
        status: customers >= 150 ? "ذروة عالية" : customers >= 95 ? "ازدحام متوسط" : "هادئ"
      };
    });
  }

  // ---- 5. Computer Vision Shelf Gap Analyzer (Canvas Grid Variance/Brightness) ----
  function analyzeShelfCanvas(canvas) {
    const ctx = canvas.getContext("2d");
    const { width, height } = canvas;
    const imgData = ctx.getImageData(0, 0, width, height).data;

    // Divide shelf into 3 rows x 5 columns = 15 shelf slots
    const rows = 3;
    const cols = 5;
    const cellW = Math.floor(width / cols);
    const cellH = Math.floor(height / rows);

    const gaps = [];
    let filledSlots = 0;

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        let sumR = 0, sumG = 0, sumB = 0;
        let lumValues = [];
        const startX = c * cellW + 8;
        const startY = r * cellH + 8;
        const endX = (c + 1) * cellW - 8;
        const endY = (r + 1) * cellH - 8;

        for (let y = startY; y < endY; y += 2) {
          for (let x = startX; x < endX; x += 2) {
            const idx = (y * width + x) * 4;
            const red = imgData[idx];
            const green = imgData[idx + 1];
            const blue = imgData[idx + 2];
            sumR += red;
            sumG += green;
            sumB += blue;
            lumValues.push(0.299 * red + 0.587 * green + 0.114 * blue);
          }
        }

        const n = lumValues.length || 1;
        const meanLum = lumValues.reduce((a, b) => a + b, 0) / n;
        const variance =
          lumValues.reduce((a, b) => a + (b - meanLum) ** 2, 0) / n;
        const stdDev = Math.sqrt(variance);

        // Low texture variance + dark/uniform background indicates an empty shelf gap
        const isEmpty = stdDev < 18 && meanLum < 95;
        if (isEmpty) {
          gaps.push({
            row: r + 1,
            col: c + 1,
            x: c * cellW + 4,
            y: r * cellH + 4,
            w: cellW - 8,
            h: cellH - 8,
            confidence: Math.min(99, Math.round(96 - stdDev))
          });
        } else {
          filledSlots++;
        }
      }
    }

    const totalSlots = rows * cols;
    const fillRate = Math.round((filledSlots / totalSlots) * 100);

    return { totalSlots, filledSlots, emptySlots: gaps.length, fillRate, gaps };
  }

  // ---- 6. Smart AI Store Assistant (Data-Driven Q&A) ----
  function askAssistant(question, currentBaskets) {
    const q = question.toLowerCase();
    const rules = mineAssociationRules(currentBaskets);
    const urgentProducts = PRODUCTS.filter(p => p.daysToExpiry <= 3);

    if (q.includes("تلف") || q.includes("صلاحية") || q.includes("خصم") || q.includes("هدر")) {
      const details = urgentProducts
        .map(p => {
          const avg = p.history.reduce((a, b) => a + b, 0) / p.history.length;
          const opt = optimizeDynamicPrice({
            basePrice: p.price,
            costPrice: p.cost,
            stockQty: p.stock,
            avgDailySales: avg,
            daysToExpiry: p.daysToExpiry
          });
          return `• ${p.name} (متبقي ${p.daysToExpiry} أيام): يُنصح بخصم ${opt.discountPct}% ليصبح السعر ${opt.newPrice} ج.م لتقليل الهدر بـ ${opt.wasteReducedUnits} وحدة.`;
        })
        .join("\n");
      return `بناءً على تحليل محرك التسعير الديناميكي، لديك ${urgentProducts.length} منتجات قريبة من انتهاء الصلاحية:\n${details}`;
    }

    if (q.includes("كاشير") || q.includes("زحام") || q.includes("طابور") || q.includes("ذروة")) {
      const traffic = predictDayTraffic("weekend");
      const peak = traffic.reduce((a, b) => (b.customers > a.customers ? b : a));
      return `توقعات الذكاء الاصطناعي ليوم الإجازة: ساعة الذروة هي (${peak.hour}) بمتوسط ${peak.customers} عميل/ساعة. يُنصح بفتح ${peak.lanes} كاشيرات للحفاظ على متوسط انتظار ${peak.waitMin} دقيقة فقط.`;
    }

    if (q.includes("عروض") || q.includes("سلة") || q.includes("ترشيح") || q.includes("ربط")) {
      const top = rules.slice(0, 3);
      const list = top
        .map(r => `• عرض (${r.ifBuys} + ${r.thenRecommends}) — ثقة ${r.confidence}% ومؤشر ارتباط ${r.lift}x`)
        .join("\n");
      return `أقوى عروض الربط المكتشفة بخوارزمية Apriori لزيادة متوسط الفاتورة:\n${list}`;
    }

    if (q.includes("طلب") || q.includes("مخزون") || q.includes("نقص") || q.includes("إعادة")) {
      const low = PRODUCTS.filter(p => {
        const f = forecastDemand(p.history, 7);
        return p.stock < f.total7Days * 0.45;
      });
      if (!low.length) return "جميع المنتجات الحالية تغطي الطلب المتوقع للأيام القادمة بأمان.";
      const list = low
        .map(p => {
          const f = forecastDemand(p.history, 7);
          return `• ${p.name}: المخزون الحالي ${p.stock} والطلب المتوقع لـ 7 أيام هو ${f.total7Days} وحدة (أمر شراء عاجل).`;
        })
        .join("\n");
      return `تنبيه محرك التنبؤ بالطلب — منتجات تحتاج إعادة طلب فورية:\n${list}`;
    }

    return `مرحباً بك في مساعد SmartMart AI! يمكنك سؤالي عن:\n• "إيه المنتجات اللي قربت تنتهي صلاحيتها؟"\n• "متى ساعة الذروة وكم كاشير نفتح؟"\n• "ما هي أفضل العروض لزيادة المبيعات؟"\n• "ما هي المنتجات التي تحتاج إعادة طلب للمخزون؟"`;
  }

  return {
    PRODUCTS,
    DEFAULT_BASKETS,
    forecastDemand,
    optimizeDynamicPrice,
    mineAssociationRules,
    predictDayTraffic,
    analyzeShelfCanvas,
    askAssistant
  };
})();
