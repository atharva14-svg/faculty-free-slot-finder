#!/usr/bin/env bash
set -o errexit

echo "Starting deployment build..."

# 1. Build the React frontend
echo "Building frontend..."
cd frontend
npm install
npm run build
cd ..

# 2. Install backend dependencies and seed database
echo "Installing backend dependencies..."
cd backend
pip install -r requirements.txt
echo "Seeding database from CSV dataset..."
python import_data.py
cd ..

echo "Build complete."
