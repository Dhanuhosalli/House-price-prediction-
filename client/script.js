const API_URL = "http://127.0.0.1:5000";

let map;
let marker;
let priceChartInstance;

// Bangalore Default Coordinates
const BLR_COORDS = [12.9716, 77.5946];

window.onload = function () {
    // 1. Fetch Locations
    fetch(`${API_URL}/locations`)
        .then(res => res.json())
        .then(data => {
            let list = document.getElementById("locations");
            data.locations.sort();
            data.locations.forEach(loc => {
                let option = document.createElement("option");
                option.value = loc;
                list.appendChild(option);
            });
        })
        .catch(err => console.error("Error fetching locations:", err));

    // 2. Initialize Leaflet Map
    initMap();

    // 3. Listen to Location Input Changes to Fly to Map
    document.getElementById('location').addEventListener('change', function(e) {
        const val = e.target.value;
        if(val) {
            geocodeAndFlyTo(val);
        }
    });

    // 4. Load Recent Searches
    loadRecentSearches();

    // 5. Fetch and Animate Accuracy Metric
    fetch(`${API_URL}/metrics`)
        .then(res => res.json())
        .then(data => {
            const acc = data.accuracy;
            const widget = document.getElementById('accuracy-widget');
            const circle = document.getElementById('accuracy-circle');
            const text = document.getElementById('accuracy-text');
            widget.classList.remove('hidden');
            
            let current = 0;
            const target = acc;
            const interval = setInterval(() => {
                if (current >= target) {
                    clearInterval(interval);
                    circle.style.background = `conic-gradient(#38bdf8 ${target * 3.6}deg, rgba(255,255,255,0.1) 0deg)`;
                    text.innerText = `${target.toFixed(1)}%`;
                } else {
                    current += 1.5;
                    if (current > target) current = target;
                    circle.style.background = `conic-gradient(#38bdf8 ${current * 3.6}deg, rgba(255,255,255,0.1) 0deg)`;
                    text.innerText = `${Math.floor(current)}%`;
                }
            }, 20);
        })
        .catch(err => console.error("Error fetching metrics:", err));
};

function initMap() {
    map = L.map('map').setView(BLR_COORDS, 11);
    
    // Add Dark Mode CartoDB Map layer
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
        subdomains: 'abcd',
        maxZoom: 19
    }).addTo(map);

    marker = L.marker(BLR_COORDS).addTo(map)
        .bindPopup('Bengaluru, India')
        .openPopup();
}

function geocodeAndFlyTo(locationName) {
    // Using free Nominatim API for geocoding
    const query = `${locationName}, Bengaluru, Karnataka, India`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`;
    
    fetch(url)
        .then(res => res.json())
        .then(data => {
            if (data && data.length > 0) {
                const lat = data[0].lat;
                const lon = data[0].lon;
                map.flyTo([lat, lon], 14, { animate: true, duration: 1.5 });
                marker.setLatLng([lat, lon]).bindPopup(`<b>${locationName}</b>`).openPopup();
            }
        })
        .catch(err => console.error("Geocoding failed", err));
}

function predictPrice() {
    const sqft = document.getElementById("sqft").value;
    const bath = document.getElementById("bath").value;
    const bhk = document.getElementById("bhk").value;
    const location = document.getElementById("location").value;
    
    const resultContainer = document.getElementById("result-container");
    const chartContainer = document.getElementById("chart-container");
    const similarContainer = document.getElementById("similar-container");
    const downloadBtn = document.getElementById("download-btn");
    
    const priceDisplay = document.getElementById("price-display");
    const ppsDisplay = document.getElementById("pps-display");
    const errorMsg = document.getElementById("error-message");
    
    const btn = document.getElementById("predict-btn");
    const btnText = document.querySelector(".btn-text");
    const spinner = document.getElementById("spinner");

    // Hide previous results/errors
    resultContainer.classList.add("hidden");
    chartContainer.classList.add("hidden");
    similarContainer.classList.add("hidden");
    downloadBtn.classList.add("hidden");
    errorMsg.classList.add("hidden");

    if (!sqft || !bath || !bhk || !location) {
        showError("⚠️ Please fill out all fields.");
        return;
    }

    if (sqft <= 0 || bath <= 0 || bhk <= 0) {
        showError("⚠️ Values must be greater than zero.");
        return;
    }

    // Loading state
    btnText.style.display = "none";
    spinner.style.display = "block";
    btn.disabled = true;

    fetch(`${API_URL}/predict`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ sqft, bath, bhk, location })
    })
    .then(async (res) => {
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || "Server Error");
        }
        return data;
    })
    .then(data => {
        let pps = ((data.price * 100000) / sqft).toFixed(0);
        
        priceDisplay.innerText = `₹ ${data.price.toFixed(2)} Lakhs`;
        ppsDisplay.innerText = `₹ ${parseInt(pps).toLocaleString('en-IN')} / sqft`;
        
        resultContainer.classList.remove("hidden");
        downloadBtn.classList.remove("hidden");
        
        // Render the price history chart
        renderChart(data.price);
        chartContainer.classList.remove("hidden");
        
        // Render Similar Properties
        renderSimilarProperties(data.similar_properties, location);
        similarContainer.classList.remove("hidden");
        
        // Save to Recent Searches
        saveRecentSearch(location, sqft, bhk, data.price);
        
        // Ensure map flies to location if user typed without hitting enter
        geocodeAndFlyTo(location);
    })
    .catch((err) => {
        showError("❌ " + err.message);
    })
    .finally(() => {
        // Reset loading state
        btnText.style.display = "block";
        spinner.style.display = "none";
        btn.disabled = false;
    });
}

function renderChart(currentPrice) {
    const ctx = document.getElementById('priceChart').getContext('2d');
    
    const year = new Date().getFullYear();
    const years = [year - 4, year - 3, year - 2, year - 1, year];
    
    const p1 = currentPrice * 0.73;
    const p2 = currentPrice * 0.79;
    const p3 = currentPrice * 0.86;
    const p4 = currentPrice * 0.94;
    const p5 = currentPrice;

    if (priceChartInstance) {
        priceChartInstance.destroy();
    }

    priceChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: years,
            datasets: [{
                label: 'Estimated Value (Lakhs)',
                data: [p1, p2, p3, p4, p5],
                borderColor: '#38bdf8',
                backgroundColor: 'rgba(56, 189, 248, 0.2)',
                borderWidth: 2,
                pointBackgroundColor: '#818cf8',
                pointBorderColor: '#fff',
                pointRadius: 4,
                fill: true,
                tension: 0.3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) { return `₹ ${context.parsed.y.toFixed(2)} Lakhs`; }
                    }
                }
            },
            scales: {
                x: {
                    grid: { display: false, color: 'rgba(255,255,255,0.05)' },
                    ticks: { color: '#94a3b8' }
                },
                y: {
                    grid: { color: 'rgba(255,255,255,0.05)' },
                    ticks: { 
                        color: '#94a3b8',
                        callback: function(value) { return '₹' + value; }
                    }
                }
            }
        }
    });
}

function renderSimilarProperties(properties, location) {
    const list = document.getElementById('similar-list');
    list.innerHTML = '';
    
    if (!properties || properties.length === 0) {
        list.innerHTML = `<p style="color:#94a3b8; font-size:13px;">No exact historical matches found for this area.</p>`;
        return;
    }
    
    properties.forEach(prop => {
        const item = document.createElement('div');
        item.className = 'similar-item';
        item.innerHTML = `
            <div class="similar-details">
                <span class="similar-title">${location}</span>
                <span style="font-size:12px; color:#94a3b8">${prop.sqft} sqft • ${prop.bhk} BHK • ${prop.bath} Bath</span>
            </div>
            <div class="similar-price">₹ ${prop.price} L</div>
        `;
        list.appendChild(item);
    });
}

function saveRecentSearch(location, sqft, bhk, price) {
    let searches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    
    const search = { location, sqft, bhk, price: price.toFixed(2) };
    
    // Prevent exact duplicates
    searches = searches.filter(s => s.location !== location || s.sqft !== sqft || s.bhk !== bhk);
    
    searches.unshift(search);
    if (searches.length > 5) searches.pop(); // Keep only last 5
    
    localStorage.setItem('recentSearches', JSON.stringify(searches));
    loadRecentSearches();
}

function loadRecentSearches() {
    const container = document.getElementById('recent-searches-container');
    const list = document.getElementById('recent-list');
    
    let searches = JSON.parse(localStorage.getItem('recentSearches') || '[]');
    
    if (searches.length === 0) {
        container.classList.add('hidden');
        return;
    }
    
    container.classList.remove('hidden');
    list.innerHTML = '';
    
    searches.forEach(search => {
        const pill = document.createElement('div');
        pill.className = 'recent-pill';
        pill.innerHTML = `🕒 ${search.location} (${search.bhk}BHK)`;
        pill.onclick = () => {
            document.getElementById('location').value = search.location;
            document.getElementById('sqft').value = search.sqft;
            document.getElementById('bhk').value = search.bhk;
            // Optionally guess bath=bhk for quick reload
            document.getElementById('bath').value = search.bhk;
            geocodeAndFlyTo(search.location);
        };
        list.appendChild(pill);
    });
}

function downloadPDF() {
    // html2pdf and canvas tainting is causing issues, falling back to the 100% reliable native print
    window.print();
}

function showError(msg) {
    const errorMsg = document.getElementById("error-message");
    errorMsg.innerText = msg;
    errorMsg.classList.remove("hidden");
}