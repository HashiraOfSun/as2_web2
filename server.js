const express = require("express");
const axios = require("axios");
require("dotenv").config();

const app = express();
app.use(express.static("public"));

const PORT = 3000;

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr, fallback = "—") {
  return (Array.isArray(arr) && arr.length) ? arr[randInt(0, arr.length - 1)] : fallback;
}

function makeFallbackUser() {

  const firstNames = ["Aruzhan", "Nursultan", "Aigerim", "Dias", "Dana", "Alikhan", "Madina", "Sanzhar", "Zarina", "Asel"];
  const lastNames = ["Suleimenov", "Kassymova", "Akhmetov", "Iskakov", "Nurpeisova", "Zhaksylykov", "Tleubayev", "Omarova", "Serik", "Beket"];
  const cities = ["Astana", "Almaty", "Shymkent", "Karaganda", "Aktobe", "Atyrau", "Pavlodar", "Kostanay", "Taraz", "Kokshetau"];
  const genders = ["male", "female"];

  const age = randInt(18, 55);
  const year = new Date().getFullYear() - age;
  const month = randInt(1, 12);
  const day = randInt(1, 28);
  const dobIso = new Date(Date.UTC(year, month - 1, day)).toISOString();

  const fn = pick(firstNames);
  const ln = pick(lastNames);
  const city = pick(cities);
  const gender = pick(genders);
  const street = `${pick(["Abylai Khan", "Kabanbay Batyr", "Turan", "Saryarka", "Dostyk", "Bogenbai"])}`;
  const streetNo = randInt(1, 220);


  const avatarId = randInt(1, 70);

  return {
    firstName: fn,
    lastName: ln,
    gender,
    profilePicture: `https://i.pravatar.cc/150?img=${avatarId}`,
    age: String(age),
    dateOfBirth: dobIso,
    city,
    country: "Kazakhstan",
    fullAddress: `${street} ${streetNo}`,
  };
}

function safeGet(obj, path, fallback = null) {
  try {
    return path.split(".").reduce((acc, key) => (acc && acc[key] !== undefined ? acc[key] : undefined), obj) ?? fallback;
  } catch {
    return fallback;
  }
}

function roundRate(x) {
  if (typeof x !== "number" || Number.isNaN(x)) return null;
  return Math.round(x * 100) / 100;
}

async function fetchRandomUser() {

  const url = "https://randomuser.me/api/";
  const opts = {
    timeout: 15000,
    headers: {
      "User-Agent": "Mozilla/5.0 (Assignment2 API Dashboard)",
      "Accept": "application/json",
    },
  };

  let userRes;
  try {
    userRes = await axios.get(url, opts);
  } catch (e) {

    userRes = await axios.get(url, opts);
  }

  const u = userRes.data?.results?.[0] || {};

  const streetNumber = safeGet(u, "location.street.number", "");
  const streetName = safeGet(u, "location.street.name", "");
  const user = {
    firstName: safeGet(u, "name.first", "") || "—",
    lastName: safeGet(u, "name.last", "") || "—",
    gender: safeGet(u, "gender", "") || "—",
    profilePicture: safeGet(u, "picture.large", ""),
    age: safeGet(u, "dob.age", "") || "—",
    dateOfBirth: safeGet(u, "dob.date", "") || "—",
    city: safeGet(u, "location.city", "") || "—",
    country: safeGet(u, "location.country", "") || "Kazakhstan",
    fullAddress: (`${streetName} ${streetNumber}`).trim() || "—",
  };

  return user;
}


async function fetchCountryInfo(countryName) {


  const url = `https://restcountries.com/v3.1/name/${encodeURIComponent(countryName)}`;
  const countryRes = await axios.get(url, { timeout: 12000 });
  const c = countryRes.data?.[0] || {};

  const name = safeGet(c, "name.common", countryName);
  const capital = (safeGet(c, "capital", []) || [])[0] || null;

  const langsObj = safeGet(c, "languages", {}) || {};
  const languages = Object.values(langsObj);

  const currenciesObj = safeGet(c, "currencies", {}) || {};
  const currencyCode = Object.keys(currenciesObj)[0] || null;
  const currencyName = currencyCode ? safeGet(currenciesObj, `${currencyCode}.name`, null) : null;

  const flagPng = safeGet(c, "flags.png", null);

  return { name, capital, languages, currencyCode, currencyName, flagPng };
}

async function fetchExchangeRates(baseCurrency) {
  const key = process.env.EXCHANGE_API_KEY;
  if (!key) {
    return { base: baseCurrency, usd: "API key missing", kzt: "API key missing" };
  }

  const url = `https://v6.exchangerate-api.com/v6/${encodeURIComponent(key)}/latest/USD`;
  const rateRes = await axios.get(url, { timeout: 15000 });
  const rates = rateRes.data?.conversion_rates || {};

  const usdToKzt = rates["KZT"];
  const usdToBase = rates[baseCurrency];

  if (baseCurrency === "USD") {
    return { base: "USD", usd: "1", kzt: usdToKzt != null ? String(roundRate(usdToKzt)) : "—" };
  }


  if (usdToBase == null || typeof usdToBase !== "number") {
    return { base: baseCurrency, usd: "—", kzt: "—" };
  }


  const baseToUsd = 1 / usdToBase;


  const baseToKzt = (typeof usdToKzt === "number") ? (usdToKzt / usdToBase) : null;

  return {
    base: baseCurrency,
    usd: baseToUsd != null ? String(roundRate(baseToUsd)) : "—",
    kzt: baseToKzt != null ? String(roundRate(baseToKzt)) : "—",
  };
}


async function fetchNews(countryName) {
  const key = process.env.NEWS_API_KEY;
  if (!key) return [];

  const needle = String(countryName || "").toLowerCase().trim();
  if (!needle) return [];

  const headers = { "X-Api-Key": key, "User-Agent": "Mozilla/5.0 (Assignment2 API Dashboard)" };


  let articles = [];
  try {
    const res = await axios.get("https://newsapi.org/v2/top-headlines", {
      params: { q: `"${countryName}"`, language: "en", pageSize: 50 },
      headers,
      timeout: 15000,
    });
    articles = res.data?.articles || [];
  } catch (e) {
    articles = [];
  }


  if (!articles.length) {
    try {
      const res2 = await axios.get("https://newsapi.org/v2/everything", {
        params: {
          q: `"${countryName}"`,
          language: "en",
          pageSize: 50,
          sortBy: "publishedAt",
        },
        headers,
        timeout: 15000,
      });
      articles = res2.data?.articles || [];
    } catch (e) {
      articles = [];
    }
  }

  const filtered = articles
    .filter(a => (a?.title || "").toLowerCase().includes(needle))
    .slice(0, 5)
    .map(a => ({
      title: a.title,
      image: a.urlToImage || null,
      description: a.description || null,
      url: a.url,
    }));

  return filtered;
}


async function getDashboardData() {

  let user;
  try {
    user = await fetchRandomUser();
  } catch (e) {
    console.error("RandomUser error:", e?.response?.status, e?.response?.data || e?.message);

    user = makeFallbackUser();
  }

  let country;
  try {
    country = await fetchCountryInfo(user.country);
  } catch (e) {
    console.error("Country API error:", e?.response?.status, e?.response?.data || e?.message);
    country = { name: user.country, capital: null, languages: [], currencyCode: "USD", currencyName: null, flagPng: null };
  }

  const currency = country.currencyCode || "USD";

  let rates;
  try {
    rates = await fetchExchangeRates(currency);
  } catch (e) {
    console.error("Exchange API error:", e?.response?.status, e?.response?.data || e?.message);
    rates = { base: currency, usd: "—", kzt: "—" };
  }

  let news;
  try {
    news = await fetchNews(country.name || user.country);
  } catch (e) {
    console.error("News API error:", e?.response?.status, e?.response?.data || e?.message);
    news = [];
  }

  return {
    user,
    country,
    rates,
    news,
    newsQuery: `${country.name || user.country} (title contains country name)`,
  };
}

app.get("/api/data", async (req, res) => {
  try {
    const data = await getDashboardData();

    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    res.json(data);
  } catch (e) {

    console.error("/api/data error:", {
      message: e?.message,
      status: e?.response?.status,
      data: e?.response?.data,
    });
    const msg = e?.response ? `Upstream API error (${e.response.status})` : "Server error";
    res.status(500).json({ error: msg });
  }
});


app.get("/api/user", async (req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data.user);
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/country", async (req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data.country);
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/exchange", async (req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data.rates);
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

app.get("/api/news", async (req, res) => {
  try {
    const data = await getDashboardData();
    res.json(data.news);
  } catch (e) {
    res.status(500).json({ error: "Server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
