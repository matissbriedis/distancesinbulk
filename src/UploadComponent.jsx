import React, { useState } from "react";
import * as XLSX from "xlsx";
import Papa from "papaparse";
import { useTranslation } from "react-i18next";
import "./i18n";
import { auth, provider, signInWithPopup, signOut } from "./firebase";
import { PayPalButtons } from "@paypal/react-paypal-js";

const GEOAPIFY_API_KEY = "7da23bd96a564a17b6fc360f35c5177e";

function UploadComponent() {
  const { t, i18n } = useTranslation();
  const [language, setLanguage] = useState("en");
  const [data, setData] = useState([]);
  const [results, setResults] = useState([]);
  const [darkMode, setDarkMode] = useState(false);
  const [user, setUser] = useState(null);
  const [paymentCompleted, setPaymentCompleted] = useState(false);

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setLanguage(lang);
    i18n.changeLanguage(lang);
  };

  const handleLogin = async () => {
    console.log("Attempting to sign in...");
    try {
      const result = await signInWithPopup(auth, provider);
      setUser(result.user);
      console.log("Signed in:", result.user.displayName);
    } catch (error) {
      console.error("Login error:", error.message);
    }
  };

  const handleLogout = () => {
    signOut(auth);
    setUser(null);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileType = file.name.split(".").pop().toLowerCase();

    if (fileType === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          setData(results.data);
        },
      });
    } else {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const bstr = evt.target.result;
        const workbook = XLSX.read(bstr, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(sheet);
        setData(jsonData);
      };
      reader.readAsBinaryString(file);
    }
  };

  const geocode = async (address) => {
    const url = `https://api.geoapify.com/v1/geocode/search?text=${encodeURIComponent(
      address
    )}&apiKey=${GEOAPIFY_API_KEY}`;
    const response = await fetch(url);
    const data = await response.json();
    if (data.features && data.features.length > 0) {
      const coords = data.features[0].geometry.coordinates;
      return { lat: coords[1], lon: coords[0] };
    }
    return null;
  };

  const calculateDistances = async () => {
    const limitedData = user || paymentCompleted ? data : data.slice(0, 10);
    const calculated = [];

    for (const row of limitedData) {
      const from = await geocode(row.From);
      const to = await geocode(row.To);

      if (from && to) {
        const url = `https://api.geoapify.com/v1/routing?waypoints=${from.lat},${from.lon}|${to.lat},${to.lon}&mode=drive&apiKey=${GEOAPIFY_API_KEY}`;
        const response = await fetch(url);
        const result = await response.json();
        if (result.features && result.features.length > 0) {
          const km = (result.features[0].properties.distance / 1000).toFixed(2);
          calculated.push({ ...row, Distance: `${km} km` });
        } else {
          calculated.push({ ...row, Distance: "Error" });
        }
      } else {
        calculated.push({ ...row, Distance: "Geocode failed" });
      }
    }

    setResults(calculated);
  };

  const downloadResults = () => {
    const worksheet = XLSX.utils.json_to_sheet(results);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Results");
    XLSX.writeFile(workbook, "calculated_distances.xlsx");
  };

  const buttonStyle = {
    backgroundColor: "#4285F4",
    color: "#fff",
    padding: "10px 16px",
    borderRadius: "20px",
    border: "none",
    fontWeight: "bold",
    fontSize: "14px",
    cursor: "pointer",
    textDecoration: "none",
  };

  return (
    <div
      style={{
        maxWidth: "700px",
        margin: "40px auto",
        fontFamily: "Segoe UI, sans-serif",
        backgroundColor: darkMode ? "#1e1e1e" : "#f9f9f9",
        color: darkMode ? "#f9f9f9" : "#1e1e1e",
        padding: "30px",
        borderRadius: "10px",
        position: "relative",
      }}
    >
      {/* Top-right corner */}
      <div
        style={{
          position: "absolute",
          top: "20px",
          right: "20px",
          display: "flex",
          gap: "12px",
          alignItems: "center",
        }}
      >
        <button
          onClick={() => setDarkMode((prev) => !prev)}
          style={{
            fontSize: "24px",
            background: "none",
            border: "none",
            cursor: "pointer",
            color: darkMode ? "#f9f9f9" : "#333",
          }}
          title={t("toggle_theme")}
        >
          {darkMode ? "☀️" : "🌙"}
        </button>

        {user ? (
          <button onClick={handleLogout} style={buttonStyle}>
            👤 {user.displayName}
          </button>
        ) : (
          <button onClick={handleLogin} style={buttonStyle}>
            Sign in
          </button>
        )}
      </div>

      <h2>{t("title")}</h2>

      {/* Language dropdown */}
      <label htmlFor="language-select" style={{ marginRight: "10px" }}>
        {t("toggle_language")}:
      </label>
      <select
        id="language-select"
        value={language}
        onChange={handleLanguageChange}
      >
        <option value="en">English</option>
        <option value="lv">Latviešu</option>
        <option value="et">Eesti</option>
        <option value="lt">Lietuvių</option>
        <option value="pl">Polski</option>
        <option value="sv">Svenska</option>
        <option value="no">Norsk</option>
        <option value="da">Dansk</option>
        <option value="fi">Suomi</option>
      </select>

      {/* File upload */}
      <div style={{ marginTop: "20px" }}>
        <input
          type="file"
          accept=".csv,.xls,.xlsx"
          onChange={handleFileUpload}
        />
      </div>

      {/* Buttons */}
      <div
        style={{
          marginTop: "20px",
          display: "flex",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <a
          href="/distance_template.xlsx" // Local file in public folder
          download
          style={buttonStyle}
        >
          {t("download_template")}
        </a>

        {data.length > 0 && (
          <button
            onClick={calculateDistances}
            style={{ ...buttonStyle, backgroundColor: "#34A853" }}
          >
            {t("calculate")}
          </button>
        )}

        {results.length > 0 && (
          <button
            onClick={downloadResults}
            style={{ ...buttonStyle, backgroundColor: "#F4B400" }}
          >
            {t("download_results")}
          </button>
        )}
      </div>

      {/* PayPal payment for anonymous users with >10 rows */}
      {!user && data.length > 10 && !paymentCompleted && (
        <div style={{ marginTop: "20px" }}>
          <p>To calculate more than 10 rows, please complete payment:</p>
          <PayPalButtons
            style={{ layout: "vertical" }}
            createOrder={(data, actions) => {
              return actions.order.create({
                purchase_units: [
                  {
                    amount: { value: (data.length * 0.1).toFixed(2) },
                  },
                ],
              });
            }}
            onApprove={(data, actions) => {
              return actions.order.capture().then(() => {
                setPaymentCompleted(true);
                alert("Payment successful. You can now calculate all rows.");
              });
            }}
          />
        </div>
      )}

      {/* Results table */}
      {results.length > 0 && (
        <table
          style={{
            marginTop: "20px",
            width: "100%",
            borderCollapse: "collapse",
          }}
        >
          <thead>
            <tr>
              <th>{t("from")}</th>
              <th>{t("to")}</th>
              <th>{t("distance")}</th>
            </tr>
          </thead>
          <tbody>
            {results.map((row, index) => (
              <tr key={index}>
                <td>{row.From}</td>
                <td>{row.To}</td>
                <td>{row.Distance}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default UploadComponent;
