import { useState, useEffect } from "react";
import { RefreshCw, Globe, TrendingUp } from "lucide-react";
import { CurrencyCard } from "./components/CurrencyCard";
import { MainChart } from "./components/MainChart";
import { RatesTable } from "./components/RatesTable";

const CURRENCIES = [
  { code: "EUR", name: "Евро", flag: "🇪🇺", color: "#3b82f6" },
  { code: "GBP", name: "Фунт стерлингов", flag: "🇬🇧", color: "#a855f7" },
  { code: "JPY", name: "Японская иена", flag: "🇯🇵", color: "#f59e0b" },
  { code: "CHF", name: "Швейцарский франк", flag: "🇨🇭", color: "#00d4aa" },
  { code: "CNY", name: "Китайский юань", flag: "🇨🇳", color: "#ef4444" },
  { code: "RUB", name: "Российский рубль", flag: "🇷🇺", color: "#fb923c" },
];

const BASE_RATES: Record<string, number> = {
  EUR: 0.9214, GBP: 0.7891, JPY: 157.42, CHF: 0.8976, CNY: 7.2534, RUB: 89.45,
};

const CHANGES: Record<string, number> = {
  EUR: 0.0032, GBP: -0.0018, JPY: 0.85, CHF: -0.0012, CNY: 0.023, RUB: -1.32,
};

const PERIODS = ["1Д", "1Н", "1М", "3М", "1Г"];

function generateSparkData(base: number, change: number, points = 20) {
  const data = [];
  let val = base - change * 0.7;
  for (let i = 0; i < points; i++) {
    val += (Math.random() - 0.48) * Math.abs(base * 0.003);
    data.push({ time: String(i), value: parseFloat(val.toFixed(4)) });
  }
  data[data.length - 1].value = base;
  return data;
}

function generateChartData(period: string) {
  const points =
    period === "1Д" ? 24 : period === "1Н" ? 7 : period === "1М" ? 30 : period === "3М" ? 90 : 365;
  const labels =
    period === "1Д"
      ? Array.from({ length: points }, (_, i) => `${i}:00`)
      : period === "1Н"
      ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]
      : Array.from({ length: points }, (_, i) => {
          const d = new Date(2026, 0, 1);
          d.setDate(d.getDate() + i * (period === "1М" ? 1 : period === "3М" ? 3 : 14));
          return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
        });

  const step = Math.max(1, Math.floor(labels.length / 12));
  return labels
    .filter((_, i) => i % step === 0 || i === labels.length - 1)
    .map((label, idx, arr) => {
      const progress = idx / (arr.length - 1);
      const row: Record<string, string | number> = { time: label };
      CURRENCIES.forEach(({ code }) => {
        const base = BASE_RATES[code];
        const trend = CHANGES[code] * progress * 0.6;
        const noise = (Math.random() - 0.5) * Math.abs(base * 0.005);
        row[code] = parseFloat((base - CHANGES[code] * 0.8 + trend + noise).toFixed(4));
      });
      return row;
    });
}

export default function App() {
  const [period, setPeriod] = useState("1М");
  const [activeCurrencies, setActiveCurrencies] = useState<Set<string>>(
    new Set(["EUR", "GBP", "JPY"])
  );
  const [chartData, setChartData] = useState(() => generateChartData("1М"));
  const [lastUpdate, setLastUpdate] = useState(() => new Date().toLocaleTimeString("ru-RU"));
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setChartData(generateChartData(period));
  }, [period]);

  function handleRefresh() {
    setRefreshing(true);
    setTimeout(() => {
      setChartData(generateChartData(period));
      setLastUpdate(new Date().toLocaleTimeString("ru-RU"));
      setRefreshing(false);
    }, 600);
  }

  function toggleCurrency(code: string) {
    setActiveCurrencies(prev => {
      const next = new Set(prev);
      if (next.has(code)) {
        if (next.size > 1) next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  }

  const tableRows = CURRENCIES.map(({ code, name, flag, color }) => {
    const rate = BASE_RATES[code];
    const change = CHANGES[code];
    return {
      code, name, flag, color, rate, change,
      changePct: (change / (rate - change)) * 100,
      open: parseFloat((rate - change).toFixed(4)),
      high: parseFloat((rate + Math.abs(rate * 0.004)).toFixed(4)),
      low: parseFloat((rate - Math.abs(rate * 0.003)).toFixed(4)),
    };
  });

  const chartCurrencies = CURRENCIES.map(({ code, color }) => ({
    code, color, active: activeCurrencies.has(code),
  }));

  return (
    <div
      className="min-h-screen"
      style={{ background: "var(--background)", fontFamily: "'Inter', sans-serif" }}
    >
      <header
        className="sticky top-0 z-10 px-6 py-4"
        style={{ background: "rgba(10,14,26,0.95)", backdropFilter: "blur(12px)", borderBottom: "1px solid var(--border)" }}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center"
              style={{ background: "linear-gradient(135deg, #3b82f6, #00d4aa)" }}
            >
              <Globe size={16} color="white" />
            </div>
            <div>
              <h1 className="font-semibold tracking-tight" style={{ color: "var(--foreground)" }}>
                FX Dashboard
              </h1>
              <p className="text-xs" style={{ color: "var(--muted-foreground)", fontFamily: "'JetBrains Mono', monospace" }}>
                Курсы валют · USD основа
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs"
              style={{ background: "#00d4aa15", color: "#00d4aa", fontFamily: "'JetBrains Mono', monospace" }}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              Обновлено {lastUpdate}
            </div>
            <button
              onClick={handleRefresh}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-all duration-150 hover:opacity-80"
              style={{ background: "var(--secondary)", color: "var(--foreground)", border: "1px solid var(--border)" }}
            >
              <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Обновить</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div
          className="flex items-center gap-2 mb-6 px-4 py-3 rounded-xl overflow-x-auto"
          style={{ background: "var(--card)", border: "1px solid var(--border)", scrollbarWidth: "none" }}
        >
          <TrendingUp size={14} style={{ color: "var(--muted-foreground)", flexShrink: 0 }} />
          <span className="text-xs mr-3 whitespace-nowrap" style={{ color: "var(--muted-foreground)", fontFamily: "'JetBrains Mono', monospace" }}>
            LIVE
          </span>
          {tableRows.map(row => (
            <div key={row.code} className="flex items-center gap-2 px-3 whitespace-nowrap" style={{ borderLeft: "1px solid var(--border)" }}>
              <span className="text-sm">{row.flag}</span>
              <span className="text-xs font-mono font-semibold" style={{ color: row.color }}>{row.code}</span>
              <span className="text-xs font-mono" style={{ color: "var(--foreground)" }}>{row.rate.toFixed(4)}</span>
              <span className="text-xs font-mono" style={{ color: row.change >= 0 ? "#00d4aa" : "#ef4444" }}>
                {row.change >= 0 ? "▲" : "▼"} {Math.abs(row.changePct).toFixed(2)}%
              </span>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {CURRENCIES.map(({ code, name, flag, color }) => (
            <CurrencyCard
              key={code}
              code={code}
              name={name}
              flag={flag}
              rate={BASE_RATES[code]}
              change={CHANGES[code]}
              changePct={(CHANGES[code] / (BASE_RATES[code] - CHANGES[code])) * 100}
              color={color}
              sparkData={generateSparkData(BASE_RATES[code], CHANGES[code])}
              baseCurrency="USD"
              onClick={() => toggleCurrency(code)}
              active={activeCurrencies.has(code)}
            />
          ))}
        </div>

        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {PERIODS.map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className="px-3 py-1.5 rounded-lg text-sm font-mono transition-all duration-150 hover:opacity-80"
              style={{
                background: period === p ? "var(--primary)" : "var(--secondary)",
                color: period === p ? "white" : "var(--muted-foreground)",
                border: "1px solid",
                borderColor: period === p ? "var(--primary)" : "var(--border)",
              }}
            >
              {p}
            </button>
          ))}
          <span className="ml-auto text-xs font-mono hidden md:block" style={{ color: "var(--muted-foreground)" }}>
            Нажмите на карточку чтобы включить/выключить валюту на графике
          </span>
        </div>

        <div className="mb-6">
          <MainChart data={chartData} currencies={chartCurrencies} period={period} />
        </div>

        <RatesTable rows={tableRows} baseCurrency="USD" />

        <footer className="mt-8 text-center text-xs font-mono" style={{ color: "var(--muted-foreground)" }}>
          Данные предоставлены в демонстрационных целях · FX Dashboard © 2026
        </footer>
      </main>
    </div>
  );
}
