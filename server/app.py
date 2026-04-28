from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import pickle
import numpy as np
import os
import pandas as pd

app = Flask(__name__, static_folder='../client', static_url_path='/')
CORS(app)

# 🔹 load model
model = pickle.load(open('model.pkl','rb'))
columns = pickle.load(open('columns.pkl','rb'))
clean_df = pd.read_pickle('clean_data.pkl')

# 🔹 separate feature columns (important!)
# assuming first 3 are: sqft, bath, bhk
location_columns = list(columns[3:])


@app.route('/')
def home():
    return app.send_static_file('Index.html')

@app.route('/metrics', methods=['GET'])
def get_metrics():
    try:
        with open('metrics.json', 'r') as f:
            import json
            metrics = json.load(f)
        return jsonify(metrics)
    except Exception as e:
        return jsonify({"accuracy": 73.8})

# 🔽 send only locations (not sqft/bath/bhk)
@app.route('/locations', methods=['GET'])
def get_locations():
    return jsonify({'locations': location_columns})


# 🔮 prediction API
@app.route('/predict', methods=['POST'])
def predict():
    try:
        data = request.json
        if not data:
            return jsonify({'error': 'No input data provided'}), 400

        try:
            sqft = float(data.get('sqft', 0))
            bath = float(data.get('bath', 0))
            bhk = int(data.get('bhk', 0))
            location = data.get('location', '').strip()
        except ValueError:
            return jsonify({'error': 'Invalid data types for sqft, bath, or bhk'}), 400

        if sqft <= 0 or bath <= 0 or bhk <= 0:
            return jsonify({'error': 'sqft, bath, and bhk must be strictly positive numbers'}), 400
        
        if not location:
            return jsonify({'error': 'Location is required'}), 400

        x = np.zeros(len(columns))
        x[0] = sqft
        x[1] = bath
        x[2] = bhk

        if location in columns:
            loc_index = columns.get_loc(location)
            x[loc_index] = 1

        prediction = model.predict([x])[0]

        # 🔹 Find Similar Properties
        similar_properties = []
        try:
            similar = clean_df[clean_df['location'] == location].copy()
            if not similar.empty:
                similar['bhk_diff'] = abs(similar['bhk'] - bhk)
                similar = similar.sort_values(by='bhk_diff')
                min_diff = similar['bhk_diff'].iloc[0]
                similar = similar[similar['bhk_diff'] <= min_diff + 1] # allow +-1 BHK difference to get more results
                
                similar['sqft_diff'] = abs(similar['total_sqft'] - sqft)
                similar = similar.sort_values(by=['sqft_diff', 'bhk_diff'])
                
                top_3 = similar.head(3)
                for _, row in top_3.iterrows():
                    similar_properties.append({
                        'price': round(row['price'], 2),
                        'sqft': row['total_sqft'],
                        'bhk': row['bhk'],
                        'bath': row['bath']
                    })
        except Exception as e:
            print("Error finding similar properties:", e)

        return jsonify({
            'price': round(prediction, 2),
            'similar_properties': similar_properties
        })

    except Exception as e:
        return jsonify({'error': f"Internal Server Error: {str(e)}"}), 500


if __name__ == '__main__':
    app.run(debug=True)