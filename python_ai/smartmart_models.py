"""
SmartMart AI — Supermarket Artificial Intelligence Models
=========================================================
Standalone Python implementation of the core AI algorithms used in SmartMart AI:
1. Demand Forecasting (Linear Regression + Day-of-Week Seasonality)
2. Dynamic Pricing & Expiry Optimization (Spoilage Risk & Profit Maximization)
3. Market Basket Analysis (Apriori Association Rule Mining: Support, Confidence, Lift)
4. Smart Queue & Cashier Staffing Predictor (M/M/c Queueing + Traffic Forecasting)

Runs with Python 3 standard library (no external dependencies required).
"""

import math
import random
from collections import Counter
from itertools import combinations


# =============================================================================
# 1. AI DEMAND FORECASTING (Trend + Seasonality Model)
# =============================================================================
class DemandForecaster:
    """Predicts next N days of product demand using Linear Regression + Day-of-Week seasonality."""

    def __init__(self):
        self.slope = 0.0
        self.intercept = 0.0
        self.seasonal_factors = [1.0] * 7

    def fit(self, daily_sales):
        n = len(daily_sales)
        if n < 7:
            raise ValueError("Need at least 7 days of historical sales data.")

        # Ordinary Least Squares (OLS) for linear trend: y = a + b*x
        x_mean = (n - 1) / 2.0
        y_mean = sum(daily_sales) / n
        num = sum((i - x_mean) * (y - y_mean) for i, y in enumerate(daily_sales))
        den = sum((i - x_mean) ** 2 for i in range(n))
        self.slope = num / den if den != 0 else 0.0
        self.intercept = y_mean - self.slope * x_mean

        # Calculate day-of-week seasonal multipliers
        buckets = [[] for _ in range(7)]
        for i, actual in enumerate(daily_sales):
            trend = max(1.0, self.intercept + self.slope * i)
            buckets[i % 7].append(actual / trend)

        self.seasonal_factors = [
            round(sum(b) / len(b), 3) if b else 1.0 for b in buckets
        ]
        return self

    def predict(self, start_day_index, horizon=7):
        predictions = []
        for step in range(horizon):
            idx = start_day_index + step
            trend = max(1.0, self.intercept + self.slope * idx)
            seasonal = self.seasonal_factors[idx % 7]
            pred = max(0, round(trend * seasonal))
            predictions.append(pred)
        return predictions


# =============================================================================
# 2. DYNAMIC PRICING & EXPIRY OPTIMIZATION ENGINE
# =============================================================================
def optimize_dynamic_price(
    base_price: float,
    cost_price: float,
    stock_qty: int,
    avg_daily_sales: float,
    days_to_expiry: int,
):
    """
    Finds the optimal discount (0% to 55%) that maximizes expected net revenue
    before expiry while minimizing food waste using a price-elasticity demand model.
    """
    if days_to_expiry <= 0:
        return {
            "recommended_discount_pct": 0,
            "new_price": 0.0,
            "expected_units_sold": 0,
            "expected_waste_units": stock_qty,
            "expected_revenue": 0.0,
            "saved_vs_no_action": 0.0,
            "risk_level": "EXPIRED",
        }

    # Price elasticity of demand for supermarket perishables (e ≈ 2.2)
    elasticity = 2.2
    best_option = None

    # Baseline (0% discount)
    baseline_demand = avg_daily_sales * days_to_expiry
    baseline_sold = min(stock_qty, round(baseline_demand))
    baseline_revenue = baseline_sold * base_price

    for discount_pct in range(0, 60, 5):
        discount = discount_pct / 100.0
        new_price = round(base_price * (1.0 - discount), 2)
        # Demand boost from discount
        demand_multiplier = 1.0 + elasticity * discount + 1.5 * (discount ** 2)
        expected_demand = avg_daily_sales * days_to_expiry * demand_multiplier
        expected_sold = min(stock_qty, round(expected_demand))
        expected_waste = stock_qty - expected_sold

        # Revenue minus disposal/spoilage penalty for unsold items
        waste_penalty = expected_waste * (cost_price * 0.15)
        score = (expected_sold * new_price) - waste_penalty

        candidate = {
            "recommended_discount_pct": discount_pct,
            "new_price": new_price,
            "expected_units_sold": expected_sold,
            "expected_waste_units": expected_waste,
            "expected_revenue": round(expected_sold * new_price, 2),
            "saved_vs_no_action": round((expected_sold * new_price) - baseline_revenue, 2),
            "score": score,
        }
        if best_option is None or candidate["score"] > best_option["score"]:
            best_option = candidate

    waste_ratio = best_option["expected_waste_units"] / max(1, stock_qty)
    if days_to_expiry <= 2 or waste_ratio > 0.3:
        best_option["risk_level"] = "HIGH"
    elif days_to_expiry <= 5 or waste_ratio > 0.1:
        best_option["risk_level"] = "MEDIUM"
    else:
        best_option["risk_level"] = "LOW"

    del best_option["score"]
    return best_option


# =============================================================================
# 3. MARKET BASKET ANALYSIS (Apriori Association Rules)
# =============================================================================
def mine_association_rules(transactions, min_support=0.10, min_confidence=0.40):
    """
    Discovers frequent 2-itemsets and association rules (A -> B)
    with Support, Confidence, and Lift metrics.
    """
    total_tx = len(transactions)
    if total_tx == 0:
        return []

    item_counts = Counter()
    pair_counts = Counter()

    for tx in transactions:
        unique_items = sorted(set(tx))
        for item in unique_items:
            item_counts[item] += 1
        for pair in combinations(unique_items, 2):
            pair_counts[pair] += 1

    rules = []
    for (a, b), count_ab in pair_counts.items():
        support_ab = count_ab / total_tx
        if support_ab < min_support:
            continue

        for antecedent, consequent in [(a, b), (b, a)]:
            support_a = item_counts[antecedent] / total_tx
            support_b = item_counts[consequent] / total_tx
            confidence = support_ab / support_a
            lift = confidence / support_b

            if confidence >= min_confidence and lift > 1.0:
                rules.append(
                    {
                        "if_buys": antecedent,
                        "then_recommends": consequent,
                        "support": round(support_ab, 3),
                        "confidence": round(confidence, 3),
                        "lift": round(lift, 2),
                    }
                )

    rules.sort(key=lambda r: (r["lift"], r["confidence"]), reverse=True)
    return rules


# =============================================================================
# 4. SMART QUEUE & CASHIER STAFFING PREDICTOR
# =============================================================================
def predict_cashier_staffing(expected_customers_per_hour: int, service_rate_per_cashier: int = 22):
    """
    Recommends optimal open cashier lanes to keep average wait time under 3 minutes
    using queueing theory utilization constraints.
    """
    for lanes in range(1, 16):
        capacity = lanes * service_rate_per_cashier
        utilization = expected_customers_per_hour / capacity
        if utilization < 0.82:
            # Approximate average waiting time in minutes (M/M/c heuristic)
            avg_wait_min = round((utilization / (1.0 - utilization)) * (60.0 / service_rate_per_cashier) * 0.45, 1)
            if avg_wait_min <= 3.0:
                return {
                    "customers_per_hour": expected_customers_per_hour,
                    "recommended_lanes": lanes,
                    "utilization_pct": round(utilization * 100, 1),
                    "estimated_wait_min": avg_wait_min,
                }
    return {
        "customers_per_hour": expected_customers_per_hour,
        "recommended_lanes": 15,
        "utilization_pct": 95.0,
        "estimated_wait_min": 5.0,
    }


# =============================================================================
# DEMO EXECUTION
# =============================================================================
if __name__ == "__main__":
    print("=" * 65)
    print("   SmartMart AI — Python AI Models Verification & Demo")
    print("=" * 65)

    # 1. Demand Forecasting Demo
    milk_sales_21_days = [
        42, 45, 48, 44, 52, 68, 63,
        45, 47, 50, 48, 55, 72, 66,
        49, 51, 53, 50, 59, 76, 70,
    ]
    forecaster = DemandForecaster().fit(milk_sales_21_days)
    next_7_days = forecaster.predict(start_day_index=len(milk_sales_21_days), horizon=7)
    print("\n[1] Demand Forecasting (Fresh Milk - Next 7 Days):")
    print(f"    Trend Slope: +{forecaster.slope:.2f} units/day")
    print(f"    Predicted 7-Day Demand: {next_7_days} (Total: {sum(next_7_days)} units)")

    # 2. Dynamic Pricing Demo
    pricing = optimize_dynamic_price(
        base_price=45.0, cost_price=32.0, stock_qty=80, avg_daily_sales=14.0, days_to_expiry=3
    )
    print("\n[2] Dynamic Pricing & Expiry Optimization (Greek Yogurt - 3 days left):")
    for k, v in pricing.items():
        print(f"    {k}: {v}")

    # 3. Market Basket Analysis Demo
    random.seed(42)
    sample_baskets = []
    patterns = [
        (["Bread", "Milk", "Eggs", "Cheese"], 0.35),
        (["Pasta", "Tomato Sauce", "Olive Oil"], 0.25),
        (["Coffee", "Sugar", "Milk"], 0.20),
        (["Chips", "Soda", "Chocolate"], 0.20),
    ]
    for _ in range(300):
        r = random.random()
        cum = 0.0
        for items, prob in patterns:
            cum += prob
            if r <= cum:
                basket = [it for it in items if random.random() > 0.15]
                if basket:
                    sample_baskets.append(basket)
                break

    rules = mine_association_rules(sample_baskets, min_support=0.12, min_confidence=0.50)
    print(f"\n[3] Market Basket Analysis (Top 5 Association Rules from {len(sample_baskets)} baskets):")
    for r in rules[:5]:
        print(
            f"    IF buys [{r['if_buys']}] -> RECOMMEND [{r['then_recommends']}] "
            f"(Support={r['support']}, Confidence={r['confidence']}, Lift={r['lift']}x)"
        )

    # 4. Queue & Cashier Staffing Demo
    print("\n[4] Smart Queue & Cashier Staffing Recommendations:")
    for label, traffic in [("Morning (10 AM)", 38), ("Afternoon (3 PM)", 75), ("Peak Evening (8 PM)", 145)]:
        res = predict_cashier_staffing(traffic)
        print(
            f"    {label}: {traffic} cust/hr -> Open {res['recommended_lanes']} lanes "
            f"(Est. Wait: {res['estimated_wait_min']} min, Load: {res['utilization_pct']}%)"
        )

    print("\nAll AI models executed successfully!")
