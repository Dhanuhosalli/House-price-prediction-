import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
import pickle
import os

print("Loading data...")
df = pd.read_csv(os.path.join(os.path.dirname(__file__), '../data/Bengaluru_House_Data.csv'))
df = df[['location','size','total_sqft','bath','price']]
df = df.dropna()

print("Preprocessing...")
df['bhk'] = df['size'].apply(lambda x: int(x.split(' ')[0]))
df = df.drop('size', axis=1)

def convert_sqft(x):
    if '-' in str(x):
        tokens = x.split('-')
        return (float(tokens[0]) + float(tokens[1])) / 2
    try:
        return float(x)
    except:
        return None

df['total_sqft'] = df['total_sqft'].apply(convert_sqft)
df = df.dropna()

df['price_per_sqft'] = df['price']*100000 / df['total_sqft']
df['location'] = df['location'].apply(lambda x: x.strip())
location_stats = df['location'].value_counts()
location_less_than_10 = location_stats[location_stats <= 10]
df['location'] = df['location'].apply(lambda x: 'other' if x in location_less_than_10 else x)

df = df[df['total_sqft']/df['bhk'] >= 300]

def remove_pps_outliers(df):
    df_out = pd.DataFrame()
    for key, subdf in df.groupby('location'):
        mean = subdf['price_per_sqft'].mean()
        std = subdf['price_per_sqft'].std()
        reduced_df = subdf[(subdf['price_per_sqft'] > (mean - std)) & (subdf['price_per_sqft'] <= (mean + std))]
        df_out = pd.concat([df_out, reduced_df], ignore_index=True)
    return df_out

df = remove_pps_outliers(df)
df = df[df['bath'] < df['bhk'] + 2]
df = df.drop('price_per_sqft', axis=1)

print("Saving cleaned dataset for similar properties feature...")
df.to_pickle(os.path.join(os.path.dirname(__file__), 'clean_data.pkl'))

print("Preparing features...")
dummies = pd.get_dummies(df.location)
# To avoid the dummy variable trap and reduce dimensionality slightly, we drop 'other'
df = pd.concat([df, dummies.drop('other', axis=1, errors='ignore')], axis=1)
df = df.drop('location', axis=1)

X = df.drop('price', axis=1)
y = df['price']

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

print("Training Random Forest Regressor...")
model = RandomForestRegressor(n_estimators=100, random_state=42, n_jobs=-1)
model.fit(X_train, y_train)

score = model.score(X_test, y_test)
print(f"Model Score (R^2): {score:.4f}")

print("Saving model...")
pickle.dump(model, open(os.path.join(os.path.dirname(__file__), 'model.pkl'),'wb'))
pickle.dump(X.columns, open(os.path.join(os.path.dirname(__file__), 'columns.pkl'),'wb'))

print("Done! Model updated to Random Forest.")
