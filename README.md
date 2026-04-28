# 🏠 Bengaluru House Price Predictor

An AI-powered web application that predicts residential property prices across Bengaluru, India. Built with a **Random Forest Regression** model trained on real Bengaluru housing data, served via a **Flask REST API**, and presented through a sleek, glassmorphic frontend.

---

## ✨ Features

- 🔮 **AI Price Prediction** — Estimates house prices (in Lakhs ₹) based on area, bedrooms, bathrooms, and locality
- 📍 **Interactive Map** — Leaflet.js map that pins the selected location in Bengaluru
- 📈 **5-Year Price Growth Chart** — Projected price growth visualization using Chart.js
- 🏘️ **Similar Properties** — Shows comparable real listings from the dataset
- 🕓 **Recent Searches** — Saves your last few predictions locally
- 📥 **PDF Report Download** — Export your prediction as a PDF report
- 🎯 **Model Accuracy Widget** — Live R² accuracy score displayed in the UI (~73.8%)

---

## 🗂️ Project Structure

```
house-price-project/
│
├── client/                     # Frontend (HTML, CSS, JS)
│   ├── Index.html              # Main UI page
│   ├── style.css               # Glassmorphic styling
│   └── script.js               # Frontend logic & API calls
│
├── server/                     # Backend (Flask API + ML model)
│   ├── app.py                  # Flask server & prediction API
│   ├── train_rf.py             # Model training script
│   ├── model.pkl               # Trained Random Forest model (generated)
│   ├── columns.pkl             # Feature columns (generated)
│   ├── clean_data.pkl          # Cleaned dataset for similar properties (generated)
│   └── metrics.json            # Model accuracy metrics
│
├── data/
│   └── Bengaluru_House_Data.csv  # Raw dataset
│
├── notebook/
│   └── model.ipynb             # EDA & model experimentation notebook
│
└── README.md
```

---

## 🧠 Machine Learning

| Detail | Value |
|---|---|
| **Algorithm** | Random Forest Regressor |
| **Library** | scikit-learn |
| **Estimators** | 100 trees |
| **Train/Test Split** | 80% / 20% |
| **Model Accuracy (R²)** | ~73.8% |
| **Target Variable** | `price` (in Lakhs ₹) |

### Preprocessing Pipeline
1. Drop rows with missing values
2. Parse BHK from the `size` column (e.g. `"2 BHK"` → `2`)
3. Convert range sqft values (e.g. `"1000-1200"`) to their mean
4. Remove locations with ≤ 10 listings (grouped as `"other"`)
5. Filter outliers: minimum 300 sqft/BHK, price-per-sqft within ±1 std per location
6. One-hot encode locations using pandas `get_dummies`

---

## 🚀 Getting Started

### Prerequisites

- Python 3.8+
- pip

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/house-price-project.git
   cd house-price-project
   ```

2. **Install Python dependencies**
   ```bash
   pip install flask flask-cors scikit-learn pandas numpy
   ```

3. **Train the model** *(skip if `model.pkl` already exists)*
   ```bash
   cd server
   python train_rf.py
   ```

4. **Start the Flask server**
   ```bash
   cd server
   python app.py
   ```

5. **Open the app**

   Navigate to `http://localhost:5000` in your browser. The Flask server serves the frontend automatically.

---

## 🔌 API Endpoints

### `GET /locations`
Returns the list of all available locations/localities.

**Response:**
```json
{
  "locations": ["Whitefield", "Koramangala", "HSR Layout", "..."]
}
```

---

### `POST /predict`
Predicts the house price for given inputs.

**Request Body:**
```json
{
  "sqft": 1200,
  "bhk": 2,
  "bath": 2,
  "location": "Whitefield"
}
```

**Response:**
```json
{
  "price": 85.50,
  "similar_properties": [
    { "price": 82.0, "sqft": 1150, "bhk": 2, "bath": 2 },
    { "price": 88.5, "sqft": 1250, "bhk": 2, "bath": 2 }
  ]
}
```

---

### `GET /metrics`
Returns the model's accuracy score.

**Response:**
```json
{ "accuracy": 73.8 }
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, Vanilla CSS, JavaScript |
| **Map** | Leaflet.js |
| **Charts** | Chart.js |
| **PDF Export** | html2pdf.js |
| **Backend** | Python, Flask, Flask-CORS |
| **ML** | scikit-learn, pandas, NumPy |
| **Model** | Random Forest Regressor |

---

## 📊 Dataset

- **Source:** [Bengaluru House Data — Kaggle](https://www.kaggle.com/datasets/amitabhajoy/bengaluru-house-price-data)
- **Records:** ~13,000 property listings
- **Features used:** `location`, `total_sqft`, `bath`, `bhk`, `price`

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
