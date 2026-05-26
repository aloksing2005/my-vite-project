import { useState, useEffect, useRef } from "react";

const ROLL_NUMBER = "0827CS231034";
const API_URL = "/bfhl";

interface BfhlResponse {
  is_success: boolean;
  user_id: string;
  email: string;
  roll_number: string;
  numbers: string[];
  alphabets: string[];
  highest_lowercase_alphabet: string[];
  is_prime_found: boolean;
  file_valid: boolean;
  file_mime_type?: string;
  file_size_kb?: string;
  message?: string;
}

export default function App() {
  const [jsonInput, setJsonInput] = useState<string>(
    JSON.stringify({ data: ["M", "1", "334", "4", "B", "Z", "a", "7"] }, null, 2)
  );
  const [fileBase64, setFileBase64] = useState<string>("");
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [response, setResponse] = useState<BfhlResponse | null>(null);
  
  // Custom multi-select state
  const [selectedOptions, setSelectedOptions] = useState<string[]>(["Alphabets", "Numbers", "Highest lowercase alphabet"]);
  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Set document title to Roll Number
  useEffect(() => {
    document.title = ROLL_NUMBER;
  }, []);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle File upload and convert to base64
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileBase64("");
      setFileName("");
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFileBase64(reader.result);
      }
    };
    reader.onerror = () => {
      setError("Failed to read the file.");
    };
  };

  const handleClearFile = () => {
    setFileBase64("");
    setFileName("");
    // Reset file input value
    const fileInput = document.getElementById("file-upload") as HTMLInputElement;
    if (fileInput) fileInput.value = "";
  };

  // Submit Handler
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResponse(null);

    // 1. Validate JSON
    let parsedJson: any;
    try {
      parsedJson = JSON.parse(jsonInput);
    } catch (err: any) {
      setError(`Invalid JSON syntax: ${err.message}`);
      return;
    }

    if (!parsedJson || typeof parsedJson !== "object") {
      setError("JSON must represent an object.");
      return;
    }

    if (!parsedJson.data || !Array.isArray(parsedJson.data)) {
      setError("JSON object must contain a 'data' array.");
      return;
    }

    // 2. Prepare payload
    // If a file was uploaded locally, override or add it to the payload
    const payload = {
      ...parsedJson,
      file_b64: fileBase64 || parsedJson.file_b64 || undefined
    };

    // 3. Make API request
    setLoading(true);
    try {
      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || `Server responded with status ${res.status}`);
      }

      setResponse(data);
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
    } finally {
      setLoading(false);
    }
  };

  // Toggle option in custom multi-select dropdown
  const toggleOption = (option: string) => {
    if (selectedOptions.includes(option)) {
      setSelectedOptions(selectedOptions.filter(o => o !== option));
    } else {
      setSelectedOptions([...selectedOptions, option]);
    }
  };

  // Render Filtered Response
  const renderFilteredResponse = () => {
    if (!response) return null;

    const showAlphabets = selectedOptions.includes("Alphabets");
    const showNumbers = selectedOptions.includes("Numbers");
    const showHighestLower = selectedOptions.includes("Highest lowercase alphabet");

    return (
      <div className="results-section">
        <h3 className="results-title">Filtered Response</h3>
        <div className="result-card">
          {showNumbers && (
            <div className="result-row">
              <span className="result-key">Numbers</span>
              <div className="result-pills-container">
                {response.numbers.length > 0 ? (
                  response.numbers.map((num, i) => (
                    <span key={i} className="result-pill" style={{ color: "#38bdf8", borderColor: "rgba(56, 189, 248, 0.2)" }}>
                      {num}
                    </span>
                  ))
                ) : (
                  <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>No numbers found</span>
                )}
              </div>
            </div>
          )}

          {showAlphabets && (
            <div className="result-row">
              <span className="result-key">Alphabets</span>
              <div className="result-pills-container">
                {response.alphabets.length > 0 ? (
                  response.alphabets.map((char, i) => (
                    <span key={i} className="result-pill" style={{ color: "#a78bfa", borderColor: "rgba(167, 139, 250, 0.2)" }}>
                      {char}
                    </span>
                  ))
                ) : (
                  <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>No alphabets found</span>
                )}
              </div>
            </div>
          )}

          {showHighestLower && (
            <div className="result-row">
              <span className="result-key">Highest Lowercase Alphabet</span>
              <div className="result-pills-container">
                {response.highest_lowercase_alphabet.length > 0 ? (
                  response.highest_lowercase_alphabet.map((char, i) => (
                    <span key={i} className="result-pill" style={{ color: "#34d399", borderColor: "rgba(52, 211, 153, 0.2)", fontWeight: 600 }}>
                      {char}
                    </span>
                  ))
                ) : (
                  <span style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>No lowercase alphabets found</span>
                )}
              </div>
            </div>
          )}

          {/* Prime and File details (rendered automatically if valid) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "0.5rem", borderTop: "1px solid rgba(255,255,255,0.05)", paddingTop: "1rem" }}>
            <div className="result-row">
              <span className="result-key">Prime Number Found</span>
              <span className="result-val" style={{ color: response.is_prime_found ? "#34d399" : "#64748b" }}>
                {response.is_prime_found ? "Yes (True)" : "No (False)"}
              </span>
            </div>
            
            <div className="result-row">
              <span className="result-key">File Status</span>
              <span className="result-val" style={{ color: response.file_valid ? "#34d399" : "#64748b" }}>
                {response.file_valid ? "Valid" : "No file or invalid"}
              </span>
            </div>
          </div>

          {response.file_valid && (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginTop: "0.5rem" }}>
              <div className="result-row">
                <span className="result-key">File MIME Type</span>
                <span className="result-val" style={{ fontFamily: "monospace", fontSize: "0.95rem" }}>{response.file_mime_type}</span>
              </div>
              <div className="result-row">
                <span className="result-key">File Size</span>
                <span className="result-val">{response.file_size_kb} KB</span>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="container">
      <header>
        <h1>Bajaj Finserv Health Dev Challenge</h1>
        <p>Roll Number: {ROLL_NUMBER} | Candidate API Endpoint</p>
      </header>

      <main className="card">
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* JSON Input */}
          <div className="form-group">
            <label className="form-label" htmlFor="json-input">
              <span>API Request JSON Input</span>
              <span>Valid JSON Object with "data" array</span>
            </label>
            <div className="textarea-container">
              <textarea
                id="json-input"
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{ "data": ["A", "C", "1", "334"] }'
              />
            </div>
          </div>

          {/* Optional File Input */}
          <div className="form-group" style={{ background: "rgba(255,255,255,0.02)", border: "1px dashed rgba(255,255,255,0.1)", borderRadius: "10px", padding: "1rem" }}>
            <label className="form-label" style={{ marginBottom: "0.25rem" }}>
              <span>Upload Test File (Optional)</span>
              <span>Converts file to Base64 for the API</span>
            </label>
            <div style={{ display: "flex", gap: "1rem", alignItems: "center" }}>
              <input
                id="file-upload"
                type="file"
                onChange={handleFileChange}
                style={{ display: "none" }}
              />
              <button
                type="button"
                onClick={() => document.getElementById("file-upload")?.click()}
                className="submit-btn"
                style={{
                  background: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(255,255,255,0.15)",
                  color: "var(--text-primary)",
                  padding: "0.5rem 1rem",
                  fontSize: "0.9rem",
                  width: "fit-content"
                }}
              >
                Choose File
              </button>
              {fileName ? (
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.9rem", color: "#60a5fa" }}>
                  <span>{fileName}</span>
                  <span
                    onClick={handleClearFile}
                    style={{ cursor: "pointer", color: "var(--danger-color)", fontSize: "1.2rem", fontWeight: "bold" }}
                    title="Clear file"
                  >
                    &times;
                  </span>
                </div>
              ) : (
                <span style={{ fontSize: "0.9rem", color: "var(--text-secondary)" }}>No file selected</span>
              )}
            </div>
          </div>

          {/* Error message */}
          {error && (
            <div className="error-text">
              <span>&#9888;</span> {error}
            </div>
          )}

          {/* Submit button */}
          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? (
              <>
                <span className="loader"></span> Processing...
              </>
            ) : (
              "Submit Request"
            )}
          </button>
        </form>

        {/* API response output if success */}
        {response && (
          <>
            {/* Custom Multi-select Filter */}
            <div className="multiselect-container" ref={dropdownRef}>
              <label className="form-label">Multi-Select Filter</label>
              <div
                className="multiselect-trigger"
                onClick={() => setDropdownOpen(!dropdownOpen)}
              >
                {selectedOptions.length === 0 ? (
                  <span className="multiselect-placeholder">Select fields to display...</span>
                ) : (
                  selectedOptions.map((opt, i) => (
                    <span key={i} className="multiselect-pill" onClick={(e) => { e.stopPropagation(); toggleOption(opt); }}>
                      {opt}
                      <span className="multiselect-pill-close">&times;</span>
                    </span>
                  ))
                )}
                
                {dropdownOpen && (
                  <div className="multiselect-dropdown">
                    {["Alphabets", "Numbers", "Highest lowercase alphabet"].map((opt) => {
                      const isSelected = selectedOptions.includes(opt);
                      return (
                        <div
                          key={opt}
                          className={`multiselect-option ${isSelected ? "selected" : ""}`}
                          onClick={(e) => { e.stopPropagation(); toggleOption(opt); }}
                        >
                          <span>{opt}</span>
                          {isSelected && <span className="multiselect-option-check">&#10003;</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Filtered Response visualizer */}
            {renderFilteredResponse()}
          </>
        )}
      </main>

      <footer className="footer">
        <p>Candidate ID: {response?.user_id || "alok_singh_10082005"} | Email: {response?.email || "aloksingh231022@acropolis.in"}</p>
      </footer>
    </div>
  );
}
